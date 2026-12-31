require("dotenv").config();
const mongoose = require("mongoose");
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
const { normalizeAreaName } = require("../areaNames");
const { Area } = require("../models");

function parseArgs(args) {
  const allowedArgs = new Set(["--apply", "--dry-run", "--rollback"]);
  if (args.some((arg) => !allowedArgs.has(arg)) || new Set(args).size !== args.length) {
    throw new Error("Usage: node src/scripts/migrate-area-identity-indexes.js [--dry-run | --apply | --rollback [--apply]]");
  }
  if (args.includes("--apply") && args.includes("--dry-run")) {
    throw new Error("Choose either --dry-run or --apply, not both.");
  }
  if (args.includes("--rollback") && args.includes("--dry-run") && args.includes("--apply")) {
    throw new Error("Choose either --dry-run or --apply, not both.");
  }
  if (args.includes("--rollback")) {
    return {
      operation: "rollback",
      mode: args.includes("--apply") ? "apply" : "dry-run",
    };
  }
  return {
    operation: "migrate",
    mode: args.includes("--apply") ? "apply" : "dry-run",
  };
}

function hasIndexKeys(index, keys) {
  return Object.entries(index.key ?? {}).length === Object.entries(keys).length &&
    Object.entries(keys).every(([field, direction]) => index.key[field] === direction);
}

function buildRollbackPlan(areas, indexes) {
  const names = new Map();
  const errors = [];

  for (const area of areas) {
    const nameKey = normalizeAreaName(area.name);
    if (!nameKey) {
      errors.push(`Area ${area._id} is missing a valid name.`);
      continue;
    }
    const matchingAreas = names.get(nameKey) ?? [];
    matchingAreas.push(area._id);
    names.set(nameKey, matchingAreas);
  }

  for (const [nameKey, ids] of names) {
    if (ids.length > 1) {
      errors.push(`Legacy global name index cannot be restored: normalized area name "${nameKey}" occurs in records ${ids.join(", ")}.`);
    }
  }

  const legacyKeyIndexes = indexes.filter((index) =>
    hasIndexKeys(index, { nameKey: 1 }),
  );
  const legacyIndex = legacyKeyIndexes.find((index) =>
    index.unique && index.sparse,
  );
  if (!legacyIndex && legacyKeyIndexes.length) {
    errors.push("A nameKey index exists with options incompatible with the legacy sparse unique index.");
  }
  const indexesToCreate = legacyIndex ? [] : [
    { name: "nameKey_1", keys: { nameKey: 1 }, unique: true, sparse: true },
  ];
  const indexesToDrop = indexes
    .filter((index) =>
      index.unique && hasIndexKeys(index, { districtKey: 1, nameKey: 1 }),
    )
    .map(({ name }) => name);

  return { errors, indexesToCreate, indexesToDrop };
}

function buildMigrationPlan(areas, indexes) {
  const toBackfill = [];
  const areaNames = new Map();
  const errors = [];

  for (const area of areas) {
    const districtKey = normalizeAreaName(area.district);
    const nameKey = normalizeAreaName(area.name);
    const code = String(area.code ?? "").trim().toUpperCase();
    if (!districtKey || !nameKey || !code) {
      errors.push(`Area ${area._id} is missing district, name, or code.`);
      continue;
    }
    if (area.districtKey !== districtKey || area.nameKey !== nameKey) {
      toBackfill.push({
        _id: area._id,
        districtKey,
        nameKey,
      });
    }

    const nameIdentity = `${districtKey}:${nameKey}`;
    areaNames.set(nameIdentity, (areaNames.get(nameIdentity) ?? 0) + 1);
  }

  for (const [identity, count] of areaNames) {
    if (count > 1) errors.push(`Duplicate normalized district/name pair "${identity}" (${count} records).`);
  }
  const indexesToDrop = indexes
    .filter((index) => index.unique && hasIndexKeys(index, { nameKey: 1 }))
    .map(({ name }) => name);
  return {
    toBackfill,
    errors,
    indexesToCreate: [
      { name: "districtKey_1_nameKey_1", keys: { districtKey: 1, nameKey: 1 } },
    ],
    indexesToDrop,
  };
}

async function main(args = process.argv.slice(2)) {
  const { operation, mode } = parseArgs(args);
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) {
    throw new Error("Set MONGODB_URI in backend/.env before running this command.");
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const collection = Area.collection.collection;
  const [areas, indexes] = await Promise.all([
    collection.find({}).toArray(),
    collection.indexes(),
  ]);
  if (operation === "rollback") {
    const plan = buildRollbackPlan(areas, indexes);
    console.info(`Operation: ROLLBACK (${mode === "apply" ? "APPLY" : "DRY RUN"})`);
    console.info(`Legacy indexes to create first: ${JSON.stringify(plan.indexesToCreate.map(({ name }) => name))}`);
    console.info(`District-scoped indexes to drop after legacy index creation: ${JSON.stringify(plan.indexesToDrop)}`);
    if (plan.errors.length) {
      console.error("Rollback blocked by data conflicts:", JSON.stringify(plan.errors, null, 2));
      process.exitCode = 1;
      return;
    }
    if (mode === "dry-run") return;

    for (const index of plan.indexesToCreate) {
      await collection.createIndex(index.keys, {
        name: index.name,
        unique: index.unique,
        sparse: index.sparse,
      });
    }
    for (const name of plan.indexesToDrop) {
      await collection.dropIndex(name);
    }
    console.info("Area identity index rollback completed without modifying area records.");
    return;
  }

  const plan = buildMigrationPlan(areas, indexes);
  console.info(`Operation: MIGRATE (${mode === "apply" ? "APPLY" : "DRY RUN"})`);
  console.info(`Area identity migration: ${plan.toBackfill.length} record(s) need normalized keys.`);
  console.info(`Indexes to create: ${JSON.stringify(plan.indexesToCreate.map(({ name }) => name))}`);
  console.info(`Legacy indexes to drop after replacement: ${JSON.stringify(plan.indexesToDrop)}`);
  if (plan.errors.length) {
    console.error("Migration blocked by data conflicts:", JSON.stringify(plan.errors, null, 2));
    process.exitCode = 1;
    return;
  }
  if (mode === "dry-run") return;

  if (plan.toBackfill.length) {
    await collection.bulkWrite(plan.toBackfill.map((area) => ({
      updateOne: {
        filter: { _id: area._id },
        update: { $set: { districtKey: area.districtKey, nameKey: area.nameKey } },
      },
    })), { ordered: true });
  }
  for (const index of plan.indexesToCreate) {
    await collection.createIndex(index.keys, {
      name: index.name,
      unique: true,
      ...(index.name === "districtKey_1_nameKey_1" ? { sparse: true } : {}),
    });
  }
  for (const name of plan.indexesToDrop) {
    await collection.dropIndex(name);
  }
  console.info("Area identity indexes migrated successfully.");
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error("Area identity migration failed:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}

module.exports = { buildMigrationPlan, buildRollbackPlan, hasIndexKeys, parseArgs };
