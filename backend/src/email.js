const nodemailer = require("nodemailer");
const { config } = require("./config");

let transporter;

function getTransporter() {
  if (!config.smtpHost || !config.smtpUser || !config.smtpPass) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: { user: config.smtpUser, pass: config.smtpPass },
    });
  }
  return transporter;
}

async function sendRegistrationOtp(email, otp) {
  const mailer = getTransporter();
  if (mailer) {
    await mailer.sendMail({
      from: config.mailFrom,
      to: email,
      subject: "Your TNHOA email verification code",
      text: `Your TNHOA verification code is ${otp}. It expires in ${config.otpTtlMinutes} minutes. Do not share this code.`,
    });
    return;
  }

  if (config.nodeEnv !== "production" && config.otpDeliveryMode === "console") {
    console.info(`[development OTP] recipient=${email} code=${otp}`);
    return;
  }
  throw new Error("Email delivery is not configured. Configure SMTP before sending OTPs.");
}

async function sendPasswordResetOtp(email, otp) {
  const mailer = getTransporter();
  if (mailer) {
    await mailer.sendMail({
      from: config.mailFrom,
      to: email,
      subject: "Reset your TNHOA password",
      text: `Your TNHOA password reset code is ${otp}. It expires in ${config.otpTtlMinutes} minutes. Do not share this code. If you did not request a password reset, you can ignore this email.`,
    });
    return;
  }

  if (config.nodeEnv !== "production" && config.otpDeliveryMode === "console") {
    console.info(`[development password reset OTP] recipient=${email} code=${otp}`);
    return;
  }
  throw new Error("Email delivery is not configured. Configure SMTP before sending OTPs.");
}

module.exports = { sendRegistrationOtp, sendPasswordResetOtp };
