const test = require("node:test");
const assert = require("node:assert/strict");
const { prepareSeedUsers } = require("../src/scripts/seed-admins");

function account(office, email) {
  return {
    office,
    email,
    password: `A-${email}-unique-123`,
    ownerName: `${office} account`,
    phone: "555-0100",
  };
}

test("seed accounts get ordered IDs and the requested roles", () => {
  const users = prepareSeedUsers([
    account("STATE_JOINT_SECRETARY", "joint@example.com"),
    account("STATE_VICE_PRESIDENT", "vice@example.com"),
    account("TREASURER", "treasurer@example.com"),
    account("STATE_SECRETARY", "secretary@example.com"),
    account("STATE_PRESIDENT", "president@example.com"),
  ]);

  assert.deepEqual(users.map(({ memberIdNumber }) => memberIdNumber), [
    "TNHOA-001",
    "TNHOA-002",
    "TNHOA-003",
    "TNHOA-004",
    "TNHOA-005",
  ]);
  assert.deepEqual(users.map(({ designation, role }) => designation || role), [
    "STATE_PRESIDENT",
    "STATE_SECRETARY",
    "SUPER_ADMIN",
    "STATE_VICE_PRESIDENT",
    "STATE_JOINT_SECRETARY",
  ]);
});

test("seed config requires unique accounts and one account for each required seat", () => {
  assert.throws(
    () => prepareSeedUsers([
      account("STATE_PRESIDENT", "duplicate@example.com"),
      account("STATE_SECRETARY", "duplicate@example.com"),
      account("TREASURER", "treasurer@example.com"),
      account("STATE_VICE_PRESIDENT", "vice@example.com"),
      account("STATE_JOINT_SECRETARY", "joint@example.com"),
    ]),
    /Duplicate seed email/,
  );

  assert.throws(
    () => prepareSeedUsers([
      account("STATE_SECRETARY", "secretary@example.com"),
      account("TREASURER", "treasurer@example.com"),
      account("STATE_VICE_PRESIDENT", "vice@example.com"),
      account("STATE_JOINT_SECRETARY", "joint@example.com"),
    ]),
    /exactly one STATE_PRESIDENT/,
  );
});
