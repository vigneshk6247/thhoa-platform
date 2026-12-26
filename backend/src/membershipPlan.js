const { Membership, MembershipApplication } = require("./models");

const INDIA_UTC_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

function getIndiaCalendarYear(date) {
  return new Date(date.getTime() + INDIA_UTC_OFFSET_MS).getUTCFullYear();
}

function getAnnualMembershipValidityDate(paymentDate) {
  const paidAt = new Date(paymentDate);
  if (!Number.isFinite(paidAt.getTime())) {
    throw new TypeError("A valid payment date is required for annual membership validity.");
  }

  const indiaPaidAt = new Date(paidAt.getTime() + INDIA_UTC_OFFSET_MS);
  const paidYear = indiaPaidAt.getUTCFullYear();
  const expiryYear = paidYear + (indiaPaidAt.getUTCMonth() >= 10 ? 1 : 0);
  return new Date(Date.UTC(expiryYear, 11, 1));
}

function getAnnualRenewalValidityDate(currentValidityDate, paymentDate) {
  const paidAt = new Date(paymentDate);
  if (!Number.isFinite(paidAt.getTime())) {
    throw new TypeError("A valid payment date is required for annual membership renewal.");
  }

  const currentExpiry = currentValidityDate
    ? new Date(currentValidityDate)
    : null;
  if (currentExpiry && !Number.isFinite(currentExpiry.getTime())) {
    throw new TypeError("The current membership expiry date is invalid.");
  }
  const renewalAnchor = currentExpiry && currentExpiry > paidAt
    ? currentExpiry
    : paidAt;
  return currentExpiry && currentExpiry > paidAt
    ? new Date(Date.UTC(getIndiaCalendarYear(renewalAnchor) + 1, 11, 1))
    : getAnnualMembershipValidityDate(paidAt);
}

function getMembershipValidityDate(tier, paymentDate) {
  if (tier === "ELITE_LIFETIME") return undefined;
  if (tier !== "ORDINARY_ANNUAL") {
    throw new TypeError("A supported membership tier is required.");
  }
  return getAnnualMembershipValidityDate(paymentDate);
}

function getMembershipRenewalValidityDate(tier, currentValidityDate, paymentDate) {
  if (tier === "ELITE_LIFETIME") return undefined;
  if (tier !== "ORDINARY_ANNUAL") {
    throw new TypeError("Only Ordinary Annual memberships can be renewed.");
  }
  return getAnnualRenewalValidityDate(currentValidityDate, paymentDate);
}

function getAnnualMembershipValidityFromPayments(payments) {
  const successfulPayments = payments
    .filter((payment) =>
      payment.status === "SUCCESS" &&
      ["APPLICATION", "RENEWAL"].includes(payment.purpose)
    )
    .map((payment) => ({
      ...payment,
      paymentDate: payment.paidAt,
    }));

  if (successfulPayments.some((payment) =>
    !payment.paymentDate || !Number.isFinite(new Date(payment.paymentDate).getTime())
  )) {
    throw new TypeError("Membership payment history contains an invalid payment date.");
  }
  successfulPayments.sort((left, right) =>
    new Date(left.paymentDate).getTime() - new Date(right.paymentDate).getTime()
  );

  if (!successfulPayments.length || successfulPayments[0].purpose !== "APPLICATION") {
    throw new Error("A successful initial membership payment is required.");
  }
  if (successfulPayments.filter((payment) => payment.purpose === "APPLICATION").length !== 1) {
    throw new Error("Membership history contains multiple successful initial payments.");
  }

  return successfulPayments.reduce((validityDate, payment) => {
    if (!payment.paymentDate || !Number.isFinite(new Date(payment.paymentDate).getTime())) {
      throw new TypeError("Membership payment history contains an invalid payment date.");
    }
    return validityDate
      ? getAnnualRenewalValidityDate(validityDate, payment.paymentDate)
      : getAnnualMembershipValidityDate(payment.paymentDate);
  }, null);
}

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
  getAnnualMembershipValidityDate,
  getAnnualRenewalValidityDate,
  getMembershipValidityDate,
  getMembershipRenewalValidityDate,
  getAnnualMembershipValidityFromPayments,
  getAuthoritativeMembership,
  hydrateApplicationPlan,
  hydrateApplicationsPlan,
  reconcileApplicationPlan,
};
