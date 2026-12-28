const test = require("node:test");
const assert = require("node:assert/strict");
const {
  canManageHostel,
  isDirectHostelAdmin,
} = require("../src/hostelPermissions");

test("administrators can directly register hostels without membership approval", () => {
  assert.equal(isDirectHostelAdmin("ADMIN"), true);
  assert.equal(isDirectHostelAdmin("SUPER_ADMIN"), true);
  assert.equal(isDirectHostelAdmin("AREA_ADMIN"), false);
  assert.equal(isDirectHostelAdmin("MEMBER"), false);
});

test("admins can manage only their own records while Super Admin retains oversight", () => {
  const hostel = { owner: "owner-1" };

  assert.equal(
    canManageHostel({ _id: "owner-1", role: "ADMIN" }, hostel),
    true
  );
  assert.equal(
    canManageHostel({ _id: "owner-2", role: "ADMIN" }, hostel),
    false
  );
  assert.equal(
    canManageHostel({ _id: "owner-1", role: "AREA_ADMIN" }, hostel),
    true
  );
  assert.equal(
    canManageHostel({ _id: "owner-2", role: "SUPER_ADMIN" }, hostel),
    true
  );
});
