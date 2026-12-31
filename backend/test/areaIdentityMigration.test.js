const test = require("node:test");
const assert = require("node:assert/strict");
const {
  buildMigrationPlan,
  buildRollbackPlan,
  parseArgs,
} = require("../src/scripts/migrate-area-identity-indexes");

test("area identity migration replaces global indexes with district-scoped indexes", () => {
  const plan = buildMigrationPlan(
    [
      { _id: "one", district: " North District ", name: " Shared ", code: "SHR" },
      { _id: "two", district: "South District", name: "Shared", code: "SHR" },
    ],
    [
      { name: "nameKey_1", key: { nameKey: 1 }, unique: true },
      { name: "_id_", key: { _id: 1 }, unique: true },
    ],
  );

  assert.deepEqual(plan.errors, []);
  assert.equal(plan.toBackfill.length, 2);
  assert.deepEqual(plan.toBackfill[0], {
    _id: "one",
    districtKey: "north district",
    nameKey: "shared",
  });
  assert.deepEqual(plan.indexesToCreate.map(({ name }) => name), ["districtKey_1_nameKey_1"]);
  assert.deepEqual(plan.indexesToDrop, ["nameKey_1"]);
});

test("area identity migration reports duplicate normalized district/name pairs", () => {
  const plan = buildMigrationPlan(
    [
      { _id: "one", district: "North District", name: "Shared", code: "SHR" },
      { _id: "two", district: " north  district ", name: " shared ", code: "shr" },
    ],
    [],
  );
  assert.equal(plan.errors.length, 1);
  assert.ok(plan.errors.some((error) => error.includes("district/name pair")));
});

test("area identity migration is dry-run by default and requires explicit apply", () => {
  assert.deepEqual(parseArgs([]), { operation: "migrate", mode: "dry-run" });
  assert.deepEqual(parseArgs(["--dry-run"]), { operation: "migrate", mode: "dry-run" });
  assert.deepEqual(parseArgs(["--apply"]), { operation: "migrate", mode: "apply" });
  assert.throws(() => parseArgs(["--apply", "--dry-run"]), /Choose either/);
  assert.throws(() => parseArgs(["--unexpected"]), /Usage:/);
});

test("rollback recreates the legacy index before removing the district-scoped index", () => {
  const plan = buildRollbackPlan(
    [
      { _id: "one", name: "Shared" },
      { _id: "two", name: "Different" },
    ],
    [
      { name: "districtKey_1_nameKey_1", key: { districtKey: 1, nameKey: 1 }, unique: true, sparse: true },
    ],
  );

  assert.deepEqual(plan.errors, []);
  assert.deepEqual(plan.indexesToCreate, [
    { name: "nameKey_1", keys: { nameKey: 1 }, unique: true, sparse: true },
  ]);
  assert.deepEqual(plan.indexesToDrop, ["districtKey_1_nameKey_1"]);
});

test("rollback refuses to restore the global index when names collide across districts", () => {
  const plan = buildRollbackPlan(
    [
      { _id: "north", district: "North District", name: "Shared" },
      { _id: "south", district: "South District", name: " shared " },
    ],
    [
      { name: "districtKey_1_nameKey_1", key: { districtKey: 1, nameKey: 1 }, unique: true, sparse: true },
    ],
  );

  assert.equal(plan.errors.length, 1);
  assert.match(plan.errors[0], /cannot be restored/);
  assert.deepEqual(plan.indexesToDrop, ["districtKey_1_nameKey_1"]);
});

test("rollback refuses to replace an incompatible nameKey index", () => {
  const plan = buildRollbackPlan(
    [{ _id: "one", name: "Unique" }],
    [
      { name: "nameKey_1", key: { nameKey: 1 }, unique: false, sparse: true },
      { name: "districtKey_1_nameKey_1", key: { districtKey: 1, nameKey: 1 }, unique: true, sparse: true },
    ],
  );

  assert.equal(plan.errors.length, 1);
  assert.match(plan.errors[0], /incompatible/);
  assert.deepEqual(plan.indexesToDrop, ["districtKey_1_nameKey_1"]);
});

test("rollback is read-only unless explicitly requested and cannot mix modes", () => {
  assert.deepEqual(parseArgs(["--rollback"]), { operation: "rollback", mode: "dry-run" });
  assert.deepEqual(parseArgs(["--rollback", "--apply"]), { operation: "rollback", mode: "apply" });
  assert.deepEqual(parseArgs(["--rollback", "--dry-run"]), { operation: "rollback", mode: "dry-run" });
  assert.throws(() => parseArgs(["--rollback", "--apply", "--dry-run"]), /Choose either/);
});
