const { Membership, MembershipApplication } = require("./models");

async function getAuthoritativeMembership(ownerId) {
  return Membership.findOne({ owner: ownerId })
    .sort({ createdAt: -1 });
}

async function hydrateApplicationPlan(application) {
  if (!application?.user) return application;
  const ownerId = typeof application.user === "object"
    ? application.user._id ?? application.user.id
    : application.user;
  if (!ownerId) return application;
  const membership = await getAuthoritativeMembership(ownerId);
  if (!membership) return application;
  application.subscriptionTier = membership.tier;
  application.membershipStatus =
    membership.status === "ACTIVE" ? "ACTIVE" : membership.status;
  application.validityDate = membership.validityDate;
  return application;
}

async function hydrateApplicationsPlan(applications) {
  const ownerIds = [...new Set(applications
    .map((application) => {
      if (!application?.user) return null;
      return String(typeof application.user === "object"
        ? application.user._id ?? application.user.id
        : application.user);
    })
    .filter(Boolean))];
  const memberships = await Membership.find({ owner: { $in: ownerIds } })
    .sort({ createdAt: -1 });
  const byOwner = new Map();
  for (const membership of memberships) {
    const key = String(membership.owner);
    if (!byOwner.has(key)) byOwner.set(key, membership);
  }
  for (const application of applications) {
    if (!application?.user) continue;
    const ownerId = typeof application.user === "object"
      ? application.user._id ?? application.user.id
      : application.user;
    const membership = byOwner.get(String(ownerId));
    if (!membership) continue;
    application.subscriptionTier = membership.tier;
    application.membershipStatus =
      membership.status === "ACTIVE" ? "ACTIVE" : membership.status;
    application.validityDate = membership.validityDate;
  }
  return applications;
}

async function reconcileApplicationPlan(ownerId) {
  const membership = await getAuthoritativeMembership(ownerId);
  if (!membership) return null;
  await MembershipApplication.updateMany(
    { user: ownerId, membershipStatus: { $ne: "REJECTED" } },
    {
      $set: {
        subscriptionTier: membership.tier,
        membershipStatus: membership.status === "ACTIVE" ? "ACTIVE" : membership.status,
        validityDate: membership.validityDate,
      },
    }
  );
  return membership;
}

module.exports = {
  getAuthoritativeMembership,
  hydrateApplicationPlan,
  hydrateApplicationsPlan,
  reconcileApplicationPlan,
};
