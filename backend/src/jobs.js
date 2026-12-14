const cron = require("node-cron");
const { License, Hostel, Notification } = require("./models");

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

async function runLicenseExpiryReminders() {
  const licenses = await License.find().select("owner hostel type expiryDate licenseNumber");
  for (const license of licenses) {
    const reminder = getReminderStage(license.expiryDate);
    if (!reminder) continue;
    const hostel = await Hostel.findById(license.hostel).select("name area");
    const ownerId = license.owner;
    const dedupeKey = `license:${license.id}:${reminder.stage}:${ownerId}`;
    try {
      await Notification.updateOne(
        { dedupeKey },
        {
          $setOnInsert: {
            recipient: ownerId,
            title: reminder.stage === "EXPIRED" ? "License expired" : "License expiry reminder",
            message: reminder.stage === "EXPIRED"
              ? `${license.type} license ${license.licenseNumber} has expired. Submit a renewal.`
              : `${license.type} license ${license.licenseNumber} expires in ${reminder.daysRemaining} day(s).`,
            category: "LICENSE_EXPIRY",
            data: {
              licenseId: String(license._id),
              hostelId: String(license.hostel),
              hostelName: hostel?.name,
              area: hostel?.area,
              reminderStage: reminder.stage,
              daysRemaining: reminder.daysRemaining,
            },
            dedupeKey,
          },
        },
        { upsert: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
}

function startScheduledJobs() {
  runLicenseExpiryReminders().catch((error) => console.error("Initial license reminder run failed:", error));
  cron.schedule("5 8 * * *", () => {
    runLicenseExpiryReminders().catch((error) => console.error("Scheduled license reminder run failed:", error));
  }, { timezone: "Asia/Kolkata" });
}

module.exports = { getReminderStage, runLicenseExpiryReminders, startScheduledJobs };
