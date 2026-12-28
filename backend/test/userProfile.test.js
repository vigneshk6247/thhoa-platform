const test = require("node:test");
const assert = require("node:assert/strict");
const { buildUserProfile } = require("../src/userProfile");

test("Super Admin profile exposes statewide scope and every active area", () => {
  const profile = buildUserProfile({
    id: "super-admin-id",
    email: "admin@example.com",
    ownerName: "Association Admin",
    phone: "1234567890",
    role: "SUPER_ADMIN",
    registeredArea: "Chennai",
    assignedAreas: [],
  }, ["Chennai", "Madurai"]);

  assert.deepEqual(profile.scope, { type: "STATEWIDE", areas: ["Chennai", "Madurai"] });
  assert.deepEqual(profile.assignedAreas, []);
  assert.equal(profile.registeredArea, "Chennai");
});

test("Area Admin profile exposes only its assigned scope", () => {
  const profile = buildUserProfile({
    id: "area-admin-id",
    email: "area@example.com",
    ownerName: "Area Admin",
    phone: "1234567890",
    role: "AREA_ADMIN",
    assignedAreas: ["Adyar"],
  });

  assert.deepEqual(profile.scope, { type: "AREA", areas: ["Adyar"] });
});

test("Member profile exposes its sequential TNHOA ID", () => {
  const createdAt = new Date("2026-03-15T12:30:00.000Z");
  const profile = buildUserProfile({
    id: "member-id",
    email: "member@example.com",
    ownerName: "Member",
    phone: "1234567890",
    role: "MEMBER",
    memberIdNumber: "TNHOA-001",
    createdAt,
  });

  assert.equal(profile.memberIdNumber, "TNHOA-001");
  assert.equal(profile.createdAt, createdAt.toISOString());
});

test("Admin Registered Area, designation, and profile image URL are included in profile data", () => {
  const profile = buildUserProfile({
    id: "state-admin-id",
    email: "president@example.com",
    ownerName: "State President",
    phone: "1234567890",
    role: "ADMIN",
    registeredArea: "Perungudi",
    designation: "STATE_PRESIDENT",
    profilePhotoDocument: "profile-photo-document-id",
  });

  assert.equal(profile.registeredArea, "Perungudi");
  assert.equal(profile.designation, "STATE_PRESIDENT");
  assert.equal(profile.profilePhotoUrl, "/me/profile-photo?v=profile-photo-document-id");
  assert.deepEqual(profile.scope, { type: "STATEWIDE", areas: [] });
});
