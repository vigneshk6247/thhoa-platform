require("dotenv").config();
const readline = require("node:readline");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User } = require("../models");

const adminRoles = new Set(["ADMIN", "SUPER_ADMIN", "AREA_ADMIN"]);

function validateNewPassword(password, confirmation) {
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    throw new Error("The new password must be between 12 and 128 characters.");
  }
  if (password !== confirmation) {
    throw new Error("The passwords do not match.");
  }
}

function readHiddenInput(prompt) {
  const input = process.stdin;
  const output = process.stdout;
  if (!input.isTTY || !output.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Run this command in an interactive terminal so the password can be entered without echo.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    let finished = false;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      output.write("\n");
    };

    const onData = (buffer) => {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Password reset cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (character === "\u0008" || character === "\u007f") {
          value = Array.from(value).slice(0, -1).join("");
        } else if (character >= " ") {
          value += character;
        }
      }
    };

    output.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

async function promptForAdministrator() {
  const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return (await terminal.question("Administrator email: ")).trim().toLowerCase();
  } finally {
    terminal.close();
  }
}

async function main() {
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) {
    throw new Error("Set MONGODB_URI in backend/.env before running this command.");
  }

  const email = await promptForAdministrator();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid administrator email address.");
  }
  const password = await readHiddenInput("New password (input hidden): ");
  const confirmation = await readHiddenInput("Confirm new password (input hidden): ");
  validateNewPassword(password, confirmation);

  await mongoose.connect(MONGODB_URI);
  const user = await User.findOne({ email }).select("_id role status");
  if (!user || !adminRoles.has(user.role) || user.status !== "ACTIVE") {
    throw new Error("No active administrator account was found for that email.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await User.updateOne(
    { _id: user._id, role: { $in: [...adminRoles] }, status: "ACTIVE" },
    { $set: { passwordHash }, $inc: { tokenVersion: 1 } },
  );
  if (result.matchedCount !== 1) {
    throw new Error("The administrator account changed before the password could be updated. Retry the command.");
  }
  console.info("Administrator password updated. Existing sessions have been revoked.");
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error("Administrator password reset failed:", error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}

module.exports = { validateNewPassword };
