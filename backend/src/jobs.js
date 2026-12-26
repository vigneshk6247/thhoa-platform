const cron = require("node-cron");
const { License, Hostel, User, MembershipApplication } = require("./models");
const { dispatchNotifications } = require("./notificationDispatch");

function getReminderStage(expiryDate, now = new Date()) {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const expiryUtc = Date.UTC(expiryDate.getUTCFullYear(), expiryDate.getUTCMonth(), expiryDate.getUTCDate());
  const daysRemaining = Math.ceil((expiryUtc - todayUtc) / 86_400_000);
  if (daysRemaining <= 0) return { stage: "EXPIRED", daysRemaining };
  if (daysRemaining <= 1) return { stage: "1_DAY", daysRemaining };
  if (daysRemaining <= 7) return { stage: "7_DAY", daysRemaining };
  if (daysRemaining <= 30) return { stage: "30_DAY", daysRemaining };
  return null;
}

function buildLicenseReminderNotification(
  license,
  hostel,
  owner,
  areaAdmins,
  statewideAdmins,
  application,
  reminder
) {
  const expiryDate = license.expiryDate.toISOString().slice(0, 10);
  const memberDetails = owner
    ? `${owner.ownerName}${owner.memberIdNumber ? ` (${owner.memberIdNumber})` : ""}`
    : "Member";
  const status = reminder.stage === "EXPIRED" ? "EXPIRED" : license.status;
  return {
    recipients: [owner, ...areaAdmins, ...statewideAdmins].filter(Boolean),
    eventKey: `license-expiry:${license.id ?? license._id}:${expiryDate}:${reminder.stage}`,
    title: reminder.stage === "EXPIRED" ? "License expired" : "License expiry reminder",
    message: reminder.stage === "EXPIRED"
      ? `${license.type} license ${license.licenseNumber} for ${memberDetails} at ${hostel.name} (${hostel.area}) expired on ${expiryDate}. Submit a renewal.`
      : `${license.type} license ${license.licenseNumber} for ${memberDetails} at ${hostel.name} (${hostel.area}) expires on ${expiryDate} in ${reminder.daysRemaining} day(s).`,
    category: "LICENSE_EXPIRY",
    data: {
      licenseId: String(license._id ?? license.id),
      hostelId: String(license.hostel),
      hostelCategory: application?.hostelCategory,
      area: hostel.area,
      district: application?.district,
      applicationId: application ? String(application._id ?? application.id) : undefined,
      licenseType: license.type,
      licenseNumber: license.licenseNumber,
      issueDate: license.issueDate?.toISOString?.(),
      expiryDate: license.expiryDate.toISOString(),
      reminderStage: reminder.stage,
      daysRemaining: reminder.daysRemaining,
      status,
      memberId: owner ? String(owner._id ?? owner.id) : undefined,
      memberName: owner?.ownerName,
      memberIdNumber: owner?.memberIdNumber,
      memberPhone: owner?.phone,
      memberEmail: owner?.email,
      membershipId: application?.membershipNumber ?? application?.applicationRef,
      membershipStatus: application?.membershipStatus,
      hostelName: application?.hostelName ?? hostel.name,
      registrationDate: owner?.createdAt?.toISOString?.(),
    },
  };
}

async function runLicenseExpiryReminders() {
  const licenses = await License.find().select("owner hostel type issueDate expiryDate licenseNumber status");
  const statewideAdmins = await User.find({
    role: { $in: ["ADMIN", "SUPER_ADMIN"] },
    status: "ACTIVE",
  }).select("_id role");
  for (const license of licenses) {
    const reminder = getReminderStage(license.expiryDate);
    if (!reminder) continue;
    const hostel = await Hostel.findById(license.hostel).select("name area");
    if (!hostel) continue;
    const [owner, areaAdmins, application] = await Promise.all([
      User.findById(license.owner).select("_id role ownerName email phone memberIdNumber createdAt"),
      User.find({
        role: "AREA_ADMIN",
        status: "ACTIVE",
        assignedAreas: hostel.area,
      }).select("_id role"),
      MembershipApplication.findOne({ user: license.owner })
        .sort({ createdAt: -1 })
        .select("applicationRef membershipNumber membershipStatus hostelName hostelCategory district area createdAt"),
    ]);
    await dispatchNotifications(
      buildLicenseReminderNotification(
        license,
        hostel,
        owner,
        areaAdmins,
        statewideAdmins,
        application,
        reminder
      )
    );
  }
}

function startScheduledJobs() {
  runLicenseExpiryReminders().catch((error) => console.error("Initial license reminder run failed:", error));
  cron.schedule("5 8 * * *", () => {
    runLicenseExpiryReminders().catch((error) => console.error("Scheduled license reminder run failed:", error));
  }, { timezone: "Asia/Kolkata" });
}

module.exports = {
  buildLicenseReminderNotification,
  getReminderStage,
  runLicenseExpiryReminders,
  startScheduledJobs,
};
