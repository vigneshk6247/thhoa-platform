const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { User, OtpRegistration } = require("../src/models");
const { config } = require("../src/config");
const authRoutes = require("../src/routes/auth");

test("password recovery uses opaque requests and resets member and administrator accounts", async (t) => {
  const savedConfig = {
    nodeEnv: config.nodeEnv,
    otpDeliveryMode: config.otpDeliveryMode,
    smtpHost: config.smtpHost,
    smtpUser: config.smtpUser,
    smtpPass: config.smtpPass,
  };
  const originalUserFindOne = User.findOne;
  const originalUserFindOneAndUpdate = User.findOneAndUpdate;
  const originalOtpFindOne = OtpRegistration.findOne;
  const originalOtpFindOneAndDelete = OtpRegistration.findOneAndDelete;
  const originalOtpSave = OtpRegistration.prototype.save;
  const originalConsoleInfo = console.info;
  const accounts = new Map();
  const pendingOtps = new Map();
  const deliveredCodes = new Map();

  config.nodeEnv = "development";
  config.otpDeliveryMode = "console";
  config.smtpHost = "";
  config.smtpUser = "";
  config.smtpPass = "";

  User.findOne = (query) => ({
    select: async () => accounts.get(query.email) ?? null,
  });
  User.findOneAndUpdate = async (query, update) => {
    const account = [...accounts.values()].find(
      (candidate) => String(candidate._id) === String(query._id),
    );
    if (!account || account.email !== query.email || account.status !== query.status) {
      return null;
    }
    account.passwordHash = update.$set.passwordHash;
    account.tokenVersion += update.$inc.tokenVersion;
    return account;
  };
  OtpRegistration.findOne = (query) => ({
    select: async () => pendingOtps.get(query.email) ?? null,
  });
  OtpRegistration.findOneAndDelete = async (query) => {
    const record = pendingOtps.get(query.email);
    if (
      !record ||
      String(record._id) !== String(query._id) ||
      record.purpose !== query.purpose ||
      record.otpHash !== query.otpHash
    ) {
      return null;
    }
    pendingOtps.delete(query.email);
    return record;
  };
  OtpRegistration.prototype.save = async function saveOtp() {
    const record = {
      _id: this._id,
      email: this.email,
      purpose: this.purpose,
      user: this.user,
      otpHash: this.otpHash,
      expiresAt: this.expiresAt,
      lastSentAt: this.lastSentAt,
      attempts: this.attempts,
      save: async () => {},
      deleteOne: async () => pendingOtps.delete(this.email),
    };
    pendingOtps.set(this.email, record);
    return this;
  };
  console.info = (message) => {
    const match = /recipient=([^ ]+) code=(\d{6})/.exec(message);
    if (match) deliveredCodes.set(match[1], match[2]);
  };

  const app = express();
  app.use(express.json());
  app.use("/api/v1/auth", authRoutes);
  app.use((error, req, res, next) => {
    res.status(error.status || 500).json({ message: error.message });
  });
  const server = app.listen(0);

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    config.nodeEnv = savedConfig.nodeEnv;
    config.otpDeliveryMode = savedConfig.otpDeliveryMode;
    config.smtpHost = savedConfig.smtpHost;
    config.smtpUser = savedConfig.smtpUser;
    config.smtpPass = savedConfig.smtpPass;
    User.findOne = originalUserFindOne;
    User.findOneAndUpdate = originalUserFindOneAndUpdate;
    OtpRegistration.findOne = originalOtpFindOne;
    OtpRegistration.findOneAndDelete = originalOtpFindOneAndDelete;
    OtpRegistration.prototype.save = originalOtpSave;
    console.info = originalConsoleInfo;
  });

  const origin = `http://127.0.0.1:${server.address().port}/api/v1/auth`;
  const unknownStart = await fetch(`${origin}/forgot-password`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "unknown@tnhoa.test" }),
  });
  const unknownBody = await unknownStart.json();
  assert.equal(unknownStart.status, 202);
  assert.match(unknownBody.message, /If an active account exists/);

  for (const role of ["MEMBER", "AREA_ADMIN", "ADMIN", "SUPER_ADMIN"]) {
    const email = `${role.toLowerCase()}@tnhoa.test`;
    const account = {
      _id: new mongoose.Types.ObjectId(),
      email,
      status: "ACTIVE",
      role,
      tokenVersion: 4,
      passwordHash: "old-password-hash",
    };
    accounts.set(email, account);

    const startResponse = await fetch(`${origin}/forgot-password`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const startBody = await startResponse.json();
    assert.equal(startResponse.status, unknownStart.status);
    assert.equal(startBody.message, unknownBody.message);
    const otp = deliveredCodes.get(email);
    assert.match(otp ?? "", /^\d{6}$/);
    const wrongOtp = otp === "000000" ? "000001" : "000000";

    const invalidCodeResponse = await fetch(`${origin}/reset-password`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email,
        otp: wrongOtp,
        password: "new-secure-password",
      }),
    });
    assert.equal(invalidCodeResponse.status, 400);
    assert.equal(pendingOtps.get(email).attempts, 1);

    const resetResponse = await fetch(`${origin}/reset-password`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email,
        otp,
        password: "new-secure-password",
      }),
    });
    assert.equal(resetResponse.status, 200);
    assert.match(resetResponse.headers.get("set-cookie") ?? "", /tnhoa_access/);
    assert.match(resetResponse.headers.get("set-cookie") ?? "", /tnhoa_refresh/);
    assert.equal(account.tokenVersion, 5);
    assert.equal(await bcrypt.compare("new-secure-password", account.passwordHash), true);
    assert.equal(pendingOtps.has(email), false);

    const reusedCodeResponse = await fetch(`${origin}/reset-password`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email,
        otp,
        password: "another-new-password",
      }),
    });
    assert.equal(reusedCodeResponse.status, 400);
  }
});
