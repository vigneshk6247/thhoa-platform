require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { Sequence, User, formatMemberIdNumber } = require("../models");

const officeOrder = [
  "STATE_PRESIDENT",
  "STATE_SECRETARY",
  "TREASURER",
  "STATE_VICE_PRESIDENT",
  "STATE_JOINT_SECRETARY",
];
const validOffices = new Set(officeOrder);
const requiredOfficeCounts = {
  STATE_PRESIDENT: 1,
  STATE_SECRETARY: 1,
  TREASURER: 1,
};
const configFields = new Set(["office", "email", "password", "ownerName", "phone"]);

function parseArgs(args) {
  let confirmClearUsers = false;
  let configPath = path.resolve(process.cwd(), "admin-seed.local.json");

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--confirm-clear-users") {
      confirmClearUsers = true;
    } else if (arg === "--config") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("--config requires a JSON file path.");
      }
      configPath = path.resolve(process.cwd(), value);
      index += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!confirmClearUsers) {
    throw new Error("Refusing to clear users. Re-run with --confirm-clear-users after verifying the target database.");
  }

  return { configPath };
}

function prepareSeedUsers(accounts) {
  if (!Array.isArray(accounts)) {
    throw new Error("The seed config must contain a JSON array of administrator accounts.");
  }

  const seenEmails = new Set();
  const seenPasswords = new Set();
  const normalized = accounts.map((account, index) => {
    if (!account || typeof account !== "object" || Array.isArray(account)) {
      throw new Error(`Account ${index + 1} must be a JSON object.`);
    }
    const unknownFields = Object.keys(account).filter((key) => !configFields.has(key));
    if (unknownFields.length > 0) {
      throw new Error(`Account ${index + 1} has unsupported field(s): ${unknownFields.join(", ")}.`);
    }

    const office = typeof account.office === "string" ? account.office.trim() : "";
    if (!validOffices.has(office)) {
      throw new Error(`Account ${index + 1} has an unsupported office.`);
    }

    const email = typeof account.email === "string" ? account.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.startsWith("replace_")) {
      throw new Error(`Account ${index + 1} must have a real email address.`);
    }
    if (seenEmails.has(email)) {
      throw new Error(`Duplicate seed email address: ${email}.`);
    }
    seenEmails.add(email);

    const password = typeof account.password === "string" ? account.password : "";
    if (password.length < 12 || password.startsWith("REPLACE_")) {
      throw new Error(`Account ${index + 1} must have a non-placeholder password of at least 12 characters.`);
    }
    if (seenPasswords.has(password)) {
      throw new Error("Each seeded administrator must have a unique password.");
    }
    seenPasswords.add(password);

    const ownerName = typeof account.ownerName === "string" ? account.ownerName.trim() : "";
    const phone = typeof account.phone === "string" ? account.phone.trim() : "";
    if (!ownerName || ownerName.startsWith("REPLACE_") || !phone || phone.startsWith("REPLACE_")) {
      throw new Error(`Account ${index + 1} must have a name and phone number.`);
    }

    return { office, email, password, ownerName, phone, inputOrder: index };
  });

  const counts = normalized.reduce((result, account) => {
    result[account.office] = (result[account.office] || 0) + 1;
    return result;
  }, {});
  for (const [office, requiredCount] of Object.entries(requiredOfficeCounts)) {
    if (counts[office] !== requiredCount) {
      throw new Error(`Seed config must contain exactly one ${office} account.`);
    }
  }
  for (const office of ["STATE_VICE_PRESIDENT", "STATE_JOINT_SECRETARY"]) {
    if (!counts[office]) {
      throw new Error(`Seed config must contain at least one ${office} account.`);
    }
  }

  normalized.sort((left, right) => (
    officeOrder.indexOf(left.office) - officeOrder.indexOf(right.office)
    || left.inputOrder - right.inputOrder
  ));

  return normalized.map((account, index) => ({
    email: account.email,
    password: account.password,
    ownerName: account.ownerName,
    phone: account.phone,
    role: account.office === "TREASURER" ? "SUPER_ADMIN" : "ADMIN",
    ...(account.office === "TREASURER" ? {} : { designation: account.office }),
    memberIdNumber: formatMemberIdNumber(index + 1),
  }));
}

async function main(args = process.argv.slice(2)) {
  const { configPath } = parseArgs(args);
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) {
    throw new Error("Set MONGODB_URI in backend/.env before running this command.");
  }

  let config;
  try {
    config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`Seed config not found: ${configPath}. Copy admin-seed.example.json to admin-seed.local.json and fill in the account details.`);
    }
    if (error instanceof SyntaxError) {
      throw new Error(`Seed config is not valid JSON: ${error.message}`);
    }
    throw error;
  }

  const accounts = prepareSeedUsers(config);
  const usersToInsert = await Promise.all(accounts.map(async (account) => {
    const { password, ...user } = account;
    return {
      ...user,
      passwordHash: await bcrypt.hash(password, 12),
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    };
  }));

  await mongoose.connect(MONGODB_URI);
  console.info(`Connected to MongoDB database "${mongoose.connection.name}".`);

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await User.deleteMany({}).session(session);
      await Sequence.findOneAndUpdate(
        { _id: "memberIdNumber" },
        { $set: { sequence: usersToInsert.length } },
        { upsert: true, returnDocument: "after", session },
      );
      await User.insertMany(usersToInsert, { session });
    });
  } finally {
    await session.endSession();
  }

  console.info(`Cleared existing users and created ${usersToInsert.length} administrator accounts.`);
  for (const user of usersToInsert) {
    console.info(`${user.memberIdNumber} ${user.designation || user.role}`);
  }
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error("Administrator seed failed:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}

module.exports = { prepareSeedUsers };
