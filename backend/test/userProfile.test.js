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
    assignedAreas: [],
  }, ["Chennai", "Madurai"]);

  assert.deepEqual(profile.scope, { type: "STATEWIDE", areas: ["Chennai", "Madurai"] });
  assert.deepEqual(profile.assignedAreas, []);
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
