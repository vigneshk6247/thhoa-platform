require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User } = require("../models");

async function main() {
  const { MONGODB_URI, BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD, BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_PHONE } = process.env;
  if (!MONGODB_URI || !BOOTSTRAP_ADMIN_EMAIL || !BOOTSTRAP_ADMIN_PASSWORD || !BOOTSTRAP_ADMIN_NAME || !BOOTSTRAP_ADMIN_PHONE) {
    throw new Error("Set MONGODB_URI and BOOTSTRAP_ADMIN_EMAIL/PASSWORD/NAME/PHONE in backend/.env before running this command.");
  }
  if (BOOTSTRAP_ADMIN_PASSWORD.length < 12) throw new Error("Bootstrap admin password must be at least 12 characters.");
  await mongoose.connect(MONGODB_URI);
  const email = BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) throw new Error("An account already exists for the configured bootstrap email.");
  await User.create({
    email,
    passwordHash: await bcrypt.hash(BOOTSTRAP_ADMIN_PASSWORD, 12),
    ownerName: BOOTSTRAP_ADMIN_NAME,
    phone: BOOTSTRAP_ADMIN_PHONE,
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    emailVerifiedAt: new Date(),
  });
  console.log("Super Admin account created.");
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => mongoose.disconnect());
