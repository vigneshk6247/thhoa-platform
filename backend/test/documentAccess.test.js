const test = require("node:test");
const assert = require("node:assert/strict");
const { canAccessPrivateDocument } = require("../src/documentAccess");

test("private document access preserves member ownership and administrator roles", () => {
  const document = { owner: "member-1" };
  assert.equal(
    canAccessPrivateDocument({ id: "member-1", role: "MEMBER" }, document),
    true
  );
  assert.equal(
    canAccessPrivateDocument({ id: "member-2", role: "MEMBER" }, document),
    false
  );
  assert.equal(
    canAccessPrivateDocument({ id: "admin-1", role: "ADMIN" }, document),
    true
  );
  assert.equal(
    canAccessPrivateDocument({ id: "super-1", role: "SUPER_ADMIN" }, document),
    true
  );
});

test("Area Admin access requires document ownership or an assigned matching area", () => {
  const document = { owner: "owner-1" };
  const areaAdmin = { id: "area-admin-1", role: "AREA_ADMIN", assignedAreas: ["North"] };

  assert.equal(canAccessPrivateDocument(areaAdmin, document), false);
  assert.equal(
    canAccessPrivateDocument(areaAdmin, document, {
      application: { area: "North" },
    }),
    true
  );
  assert.equal(
    canAccessPrivateDocument(areaAdmin, document, {
      hostel: { area: "South" },
    }),
    false
  );
  assert.equal(
    canAccessPrivateDocument(
      { ...areaAdmin, id: "owner-1" },
      document,
      { application: { area: "South" } }
    ),
    true
  );
});
