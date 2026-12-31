require("dotenv").config();
const mongoose = require("mongoose");
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
const { normalizeAreaName } = require("../areaNames");
const { Area, District } = require("../models");
const { districts } = require("../tamil-nadu-district-area-seed");

const pincodePattern = /^[1-9]\d{5}$/;
const districtNameAliases = new Map([
  ["nilgiris", "the nilgiris"],
  ["the nilgiris", "the nilgiris"],

  ["kanchipuram", "kancheepuram"],
  ["kancheepuram", "kancheepuram"],

  ["kanyakumari", "kanniyakumari"],
  ["kanniyakumari", "kanniyakumari"],

  ["villupuram", "viluppuram"],
  ["viluppuram", "viluppuram"],

  ["sivagangai", "sivaganga"],
  ["sivaganga", "sivaganga"],

  ["chengalpet", "chengalpattu"],
  ["chengalpattu", "chengalpattu"],

  ["tirupattur", "tirupathur"],
  ["tirupathur", "tirupathur"],

  ["tirupur", "tiruppur"],
  ["tiruppur", "tiruppur"],

  ["tiruchirapalli", "tiruchirappalli"],
  ["tiruchirappalli", "tiruchirappalli"],

  ["tuticorin", "thoothukudi"],
  ["thoothukudi", "thoothukudi"],

  ["tiruvallur", "thiruvallur"],
  ["thiruvallur", "thiruvallur"],

  ["tiruvarur", "thiruvarur"],
  ["thiruvarur", "thiruvarur"],
]);
const areaCodeOverrides = new Map([
  ["thoraipakkam", "TPM"],
  ["velacheri", "VLC"],
  ["adyar", "ADY"],
  ["anna nagar", "ANN"],
]);

function normalizeDistrictName(name) {
  const normalized = normalizeAreaName(name);
  return districtNameAliases.get(normalized) ?? normalized;
}

function areaIdentityKey(district, name) {
  return `${normalizeDistrictName(district)}:${normalizeAreaName(name)}`;
}

const postalOfficeNameAliases = new Map([
  // Chennai
  ["adyar s o chennai", "adyar"],
  ["besantnagar s o", "besant nagar"],

  // Coimbatore
  ["gandhipuram so coimbatore", "gandhipuram"],

  // Madurai
  ["anna nagar so madurai", "anna nagar"],

  // Kancheepuram
  ["kunnathur so kanchipuram", "kunnathur"],

  // Krishnagiri
  ["pochampalli s o krishnagiri", "pochampalli"],

  // Theni
  ["cumbum s o theni", "cumbum"],

  // Tiruvannamalai
  ["polur so tiruvannamalai", "polur"],
]);

function normalizePostalOfficeName(name) {
  let normalized = normalizeAreaName(name)
    .replace(/[().,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Apply only explicitly reviewed postal-office aliases.
  if (postalOfficeNameAliases.has(normalized)) {
    return postalOfficeNameAliases.get(normalized);
  }

  // Remove postal office type suffixes.
  normalized = normalized
    .replace(/\s+(?:b\s*o|s\s*o|h\s*o)$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  return normalized;
}

function pincodeVerificationKey(district, name, pincode) {
  return `${areaIdentityKey(district, name)}:${String(pincode ?? "").trim()}`;
}

function generateAreaCode(name) {
  const normalizedName = normalizeAreaName(name);
  const override = areaCodeOverrides.get(normalizedName);
  if (override) return override;

  const words = normalizedName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
  const compactName = words.join("");
  if (compactName.length < 2) {
    throw new Error(`Area name cannot produce a valid area code: "${name}".`);
  }

  const initials = words.map((word) => word[0]).join("");
  let code;
  if (words.length > 1) {
    const remaining = words.join("").slice(words.length);
    code = `${initials}${remaining.replace(/[aeiou]/g, "").slice(0, Math.max(0, 3 - initials.length))}`;
  } else {
    const consonants = compactName.slice(1).replace(/[aeiou]/g, "");
    code = `${compactName[0]}${consonants.slice(0, 2)}`;
  }
  if (code.length < 2) code = compactName.slice(0, 2);
  return code.toUpperCase();
}

function* areaCodeCandidates(name) {
  const compactName = normalizeAreaName(name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .toUpperCase();
  const seen = new Set();
  const preferred = generateAreaCode(name);
  seen.add(preferred);
  yield preferred;
  for (
    let length = 3;
    length <= Math.min(20, compactName.length);
    length += 1
  ) {
    const candidate = compactName.slice(0, length);
    if (!seen.has(candidate)) {
      seen.add(candidate);
      yield candidate;
    }
  }
  for (let suffix = 1; suffix <= 10000; suffix += 1) {
    const candidate = `${preferred.slice(0, 20 - String(suffix).length)}${suffix}`;
    if (!seen.has(candidate)) yield candidate;
  }
}

function resolveAreaCode(name, usedCodes) {
  const normalizedCodes = new Set(
    [...usedCodes].map((code) => String(code).trim().toUpperCase()),
  );
  for (const candidate of areaCodeCandidates(name)) {
    if (!normalizedCodes.has(candidate)) return candidate;
  }
  throw new Error(`Unable to generate a unique area code for "${name}".`);
}

function validateSeedData(seedDistricts = districts) {
  const errors = [];

  // Validate district count
  if (!Array.isArray(seedDistricts) || seedDistricts.length !== 38) {
    errors.push(`Expected 38 districts; found ${seedDistricts?.length ?? 0}.`);
    return errors;
  }

  const districtNames = new Set();
  const areaNames = new Set();

  for (const district of seedDistricts) {
    // Validate district name
    if (
      !district ||
      typeof district.name !== "string" ||
      !district.name.trim()
    ) {
      errors.push("Missing or invalid district name.");
      continue;
    }

    const districtKey = normalizeDistrictName(district.name);

    if (districtNames.has(districtKey)) {
      errors.push(`Duplicate district name: "${district.name}".`);
    }

    districtNames.add(districtKey);

    // Validate areas array
    if (!Array.isArray(district.areas)) {
      errors.push(`Missing area list for district "${district.name}".`);
      continue;
    }

    for (const area of district.areas) {
      if (
        !Array.isArray(area) ||
        typeof area[0] !== "string" ||
        !area[0].trim()
      ) {
        errors.push(
          `Missing or invalid area name in district "${district.name}".`,
        );
        continue;
      }

      const name = area[0].trim();
      const areaKey = areaIdentityKey(district.name, name);

      // Check duplicate area names within the same district
      if (areaNames.has(areaKey)) {
        errors.push(`Duplicate area name in ${district.name}: "${name}".`);
      }

      // Check redundant district prefixes.
      // Exact district-name matches are allowed.
      const normalizedName = normalizeAreaName(name);
      const normalizedDistrict = normalizeAreaName(district.name);

      const hasRedundantDistrictPrefix =
        normalizedName !== normalizedDistrict &&
        [" ", "-", "–", "—"].some((separator) =>
          normalizedName.startsWith(`${normalizedDistrict}${separator}`),
        );

      if (hasRedundantDistrictPrefix) {
        errors.push(
          `Area name includes its district prefix: "${district.name} - ${name}".`,
        );
      }

      // Validate area code generation
      try {
        generateAreaCode(name);
      } catch (error) {
        errors.push(
          `Invalid area code for "${name}" in ${district.name}: ${error.message}`,
        );
      }

      areaNames.add(areaKey);
    }
  }

  return errors;
}

function parseArgs(args) {
  let mode = "dry-run";
  for (const arg of args) {
    if (arg === "--apply") {
      if (mode === "dry-run-explicit")
        throw new Error("Choose either --dry-run or --apply, not both.");
      mode = "apply";
    } else if (arg === "--dry-run") {
      if (mode === "apply")
        throw new Error("Choose either --dry-run or --apply, not both.");
      mode = "dry-run-explicit";
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return mode === "dry-run-explicit" ? "dry-run" : mode;
}

function getPostalOfficeRows(document) {
  for (const field of [
    "PostOffice",
    "postOffices",
    "post_offices",
    "offices",
  ]) {
    const entries = document?.[field];
    if (Array.isArray(entries)) return entries;
    if (entries && typeof entries === "object") return [entries];
  }
  return document ? [document] : [];
}

function getPostalField(record, fields) {
  for (const field of fields) {
    if (record?.[field] !== undefined && record[field] !== null)
      return record[field];
  }
  return undefined;
}

function postalRecordMatchesArea(record, area) {
  const pincode = getPostalField(record, [
    "Pincode",
    "pincode",
    "pinCode",
    "pin_code",
  ]);
  const locality = getPostalField(record, [
    "Name",
    "name",
    "OfficeName",
    "officename",
    "officeName",
    "postOfficeName",
    "locality",
    "area",
  ]);
  const district = getPostalField(record, [
    "District",
    "district",
    "districtName",
  ]);
  const state = getPostalField(record, ["State", "state", "stateName"]);
  return (
    String(pincode ?? "").trim() === String(area.pincode ?? "").trim() &&
    normalizePostalOfficeName(locality) ===
      normalizePostalOfficeName(area.name) &&
    normalizeDistrictName(district) === normalizeDistrictName(area.district) &&
    normalizeAreaName(state) === normalizeAreaName("Tamil Nadu")
  );
}

function postalPincodeQuery(pincodes) {
  const values = [...new Set(pincodes)];
  return {
    $or: [
      { Pincode: { $in: values } },
      { pincode: { $in: values } },
      { pinCode: { $in: values } },
      { pin_code: { $in: values } },
      { "PostOffice.Pincode": { $in: values } },
      { "postOffices.pincode": { $in: values } },
      { "post_offices.pincode": { $in: values } },
      { "offices.pincode": { $in: values } },
    ],
  };
}

async function findPostalPincodeCollection(database) {
  const collections = await database
    .listCollections({}, { nameOnly: true })
    .toArray();
  const matches = collections.filter(({ name }) =>
    /^postal[-_]?pincodes?$/i.test(name),
  );
  if (matches.length !== 1) {
    return {
      collection: null,
      message: matches.length
        ? `Unavailable: found ${matches.length} ambiguous PostalPincode collections.`
        : "Unavailable: no PostalPincode collection exists; no seed PIN can be verified.",
    };
  }
  return {
    collection: database.collection(matches[0].name),
    message: `Using PostalPincode collection "${matches[0].name}".`,
  };
}

async function verifySeedPincodes(seedDistricts, postalCollection) {
  const candidates = seedDistricts.flatMap((district) =>
    district.areas.map(([name, pincode]) => ({
      district: district.name,
      name,
      pincode,
    })),
  );
  if (
    !postalCollection ||
    !candidates.some(({ pincode }) =>
      pincodePattern.test(String(pincode ?? "")),
    )
  ) {
    return {
      verifiedPincodeKeys: new Set(),
      sourceAvailable: false,
      postalRows: [],
    };
  }

  const pincodes = candidates
    .map(({ pincode }) => String(pincode ?? "").trim())
    .filter((pincode) => pincodePattern.test(pincode));
  const documents = await postalCollection
    .find({
      $or: [
        { State: /^Tamil Nadu$/i },
        { state: /^Tamil Nadu$/i },
        { stateName: /^Tamil Nadu$/i },
      ],
    })
    .toArray();
  const postalRows = documents.flatMap(getPostalOfficeRows);
  const verifiedPincodeKeys = new Set();
  for (const area of candidates) {
    if (!pincodePattern.test(String(area.pincode ?? ""))) continue;
    if (postalRows.some((record) => postalRecordMatchesArea(record, area))) {
      verifiedPincodeKeys.add(
        pincodeVerificationKey(area.district, area.name, area.pincode),
      );
    }
  }
  return {
    verifiedPincodeKeys,
    sourceAvailable: true,
    postalRows,
  };
}

function buildPincodeDiagnostics(unverifiedAreas, postalRows) {
  return unverifiedAreas
    .filter(({ pincode }) => pincodePattern.test(String(pincode ?? "")))
    .map((area) => {
      const matchingPinRows = postalRows.filter((record) => {
        const recordPincode = getPostalField(record, [
          "Pincode",
          "pincode",
          "pinCode",
          "pin_code",
        ]);

        const state = getPostalField(record, ["State", "state", "stateName"]);

        return (
          String(recordPincode ?? "").trim() === String(area.pincode).trim() &&
          normalizeAreaName(state) === normalizeAreaName("Tamil Nadu")
        );
      });

      const offices = matchingPinRows.map((record) => ({
        office:
          getPostalField(record, [
            "Name",
            "name",
            "OfficeName",
            "officename",
            "officeName",
            "postOfficeName",
          ]) ?? "Unknown",
        district:
          getPostalField(record, ["District", "district", "districtName"]) ??
          "Unknown",
      }));

      const uniqueOffices = [
        ...new Map(
          offices.map((office) => [
            `${office.office}|${office.district}`,
            office,
          ]),
        ).values(),
      ];

      return {
        seedDistrict: area.district,
        seedArea: area.name,
        suppliedPincode: area.pincode,
        officialPostOffices: uniqueOffices,
      };
    });
}

function buildMissingPincodeDiagnostics(missingAreas, postalRows) {
  return missingAreas.map((area) => {
    const seedAreaName = normalizePostalOfficeName(area.name);
    const seedDistrictName = normalizeDistrictName(area.district);

    const matches = postalRows
      .filter((record) => {
        const locality = getPostalField(record, [
          "Name",
          "name",
          "OfficeName",
          "officename",
          "officeName",
          "postOfficeName",
        ]);

        const district = getPostalField(record, [
          "District",
          "district",
          "districtName",
        ]);

        const state = getPostalField(record, ["State", "state", "stateName"]);

        const pincode = getPostalField(record, [
          "Pincode",
          "pincode",
          "pinCode",
          "pin_code",
        ]);

        return (
          pincodePattern.test(String(pincode ?? "").trim()) &&
          normalizeAreaName(state) === normalizeAreaName("Tamil Nadu") &&
          normalizeDistrictName(district) === seedDistrictName &&
          normalizePostalOfficeName(locality) === seedAreaName
        );
      })
      .map((record) => ({
        officialOffice: getPostalField(record, [
          "Name",
          "name",
          "OfficeName",
          "officename",
          "officeName",
          "postOfficeName",
        ]),
        officialDistrict: getPostalField(record, [
          "District",
          "district",
          "districtName",
        ]),
        suggestedPincode: String(
          getPostalField(record, ["Pincode", "pincode", "pinCode", "pin_code"]),
        ).trim(),
      }));

    return {
      seedDistrict: area.district,
      seedArea: area.name,
      status: matches.length ? "POSSIBLE MATCH - REVIEW REQUIRED" : "NO MATCH",
      officialMatches: matches,
    };
  });
}

function addToMapList(map, key, value) {
  const values = map.get(key) ?? [];
  values.push(value);
  map.set(key, values);
}

function buildSeedPlan(
  existingDistricts,
  existingAreas,
  seedDistricts = districts,
  verifiedPincodeKeys = new Set(),
) {
  const districtByName = new Map();
  for (const district of existingDistricts) {
    addToMapList(
      districtByName,
      normalizeDistrictName(district.name),
      district,
    );
  }

  const areaByIdentity = new Map();
  const areaCodesByDistrict = new Map();
  const areaCodeCountsByDistrict = new Map();
  for (const area of existingAreas) {
    addToMapList(
      areaByIdentity,
      areaIdentityKey(area.district, area.name),
      area,
    );
    const districtKey = normalizeDistrictName(area.district);
    const code = String(area.code ?? "")
      .trim()
      .toUpperCase();
    const codes = areaCodesByDistrict.get(districtKey) ?? new Set();
    if (code) {
      codes.add(code);
      addToMapList(areaCodeCountsByDistrict, `${districtKey}:${code}`, area);
    }
    areaCodesByDistrict.set(districtKey, codes);
  }

  const plan = {
    districtsToInsert: [],
    existingDistricts: [],
    areasToInsert: [],
    existingAreas: [],
    duplicateRecords: [],
    missingPincodes: [],
    invalidPincodes: [],
    verifiedPincodes: [],
    unverifiedPincodes: [],
    relationshipErrors: [],
    invalidSeedAreas: [],
    areaCodes: new Map(),
    areaCounts: seedDistricts.map((district) => ({
      district: district.name,
      count: district.areas.length,
    })),
  };
  for (const [identity, records] of areaCodeCountsByDistrict) {
    if (records.length > 1) {
      plan.duplicateRecords.push({
        type: "area code",
        code: identity.slice(identity.lastIndexOf(":") + 1),
        count: records.length,
      });
    }
  }

  const resolvedDistricts = new Map();
  for (const district of seedDistricts) {
    const key = normalizeDistrictName(district.name);
    const matches = districtByName.get(key) ?? [];
    if (matches.length) {
      const active =
        matches.find((record) => record.active === true) ?? matches[0];
      resolvedDistricts.set(key, active);
      plan.existingDistricts.push(active);
      if (matches.length > 1) {
        plan.duplicateRecords.push({
          type: "district",
          name: district.name,
          count: matches.length,
        });
      }
      if (active.active !== true) {
        plan.relationshipErrors.push(
          `${district.name} exists but is inactive.`,
        );
      }
      if (normalizeAreaName(active.state) !== normalizeAreaName("Tamil Nadu")) {
        plan.relationshipErrors.push(
          `${district.name} exists in state "${active.state ?? "missing"}", not Tamil Nadu.`,
        );
      }
    } else {
      plan.districtsToInsert.push({ name: district.name, state: "Tamil Nadu" });
      resolvedDistricts.set(key, null);
    }
  }

  const plannedAreaNames = new Set();
  for (const district of seedDistricts) {
    const districtKey = normalizeDistrictName(district.name);
    const usedCodes = new Set(areaCodesByDistrict.get(districtKey) ?? []);
    for (const area of existingAreas) {
      if (normalizeDistrictName(area.district) === districtKey) {
        const code = String(area.code ?? "")
          .trim()
          .toUpperCase();
        if (code) usedCodes.add(code);
      }
    }
    for (const [name, pincode] of district.areas) {
      const identity = areaIdentityKey(district.name, name);
      const normalizedPincode = String(pincode ?? "").trim();
      const verificationKey = pincodeVerificationKey(
        district.name,
        name,
        pincode,
      );
      const existing = areaByIdentity.get(identity) ?? [];
      const validPincode = pincodePattern.test(normalizedPincode);
      const verified = validPincode && verifiedPincodeKeys.has(verificationKey);
      let code;

      if (existing.length) {
        code = String(existing[0].code ?? "")
          .trim()
          .toUpperCase();
        plan.existingAreas.push(...existing);
        if (existing.length > 1) {
          plan.duplicateRecords.push({
            type: "area",
            district: district.name,
            name,
            count: existing.length,
          });
        }
      } else {
        code = resolveAreaCode(name, usedCodes);
      }
      plan.areaCodes.set(identity, code);

      if (plannedAreaNames.has(identity)) {
        plan.duplicateRecords.push({
          type: "seed area",
          district: district.name,
          name,
        });
        plan.invalidSeedAreas.push(
          `${district.name} / ${name}: duplicate seed area.`,
        );
        continue;
      }
      plannedAreaNames.add(identity);

      if (
        pincode === undefined ||
        pincode === null ||
        normalizedPincode === ""
      ) {
        plan.missingPincodes.push(`${district.name} / ${name}`);
      } else if (!validPincode) {
        plan.invalidPincodes.push(`${district.name} / ${name}: ${pincode}`);
      }

      if (verified) {
        plan.verifiedPincodes.push({
          district: district.name,
          name,
          pincode: normalizedPincode,
        });
      } else {
        plan.unverifiedPincodes.push({
          district: district.name,
          name,
          pincode: normalizedPincode || null,
        });
      }

      if (existing.length) continue;

      if (usedCodes.has(code)) {
        plan.duplicateRecords.push({
          type: "area code",
          code,
          district: district.name,
          name,
        });
        continue;
      }
      usedCodes.add(code);

      const linkedDistrict = resolvedDistricts.get(districtKey);
      if (linkedDistrict && linkedDistrict.active !== true) {
        plan.relationshipErrors.push(
          `${district.name} is inactive; cannot add ${name}.`,
        );
        continue;
      }
      if (
        linkedDistrict &&
        normalizeAreaName(linkedDistrict.state) !==
          normalizeAreaName("Tamil Nadu")
      ) {
        plan.relationshipErrors.push(
          `${district.name} is in state "${linkedDistrict.state ?? "missing"}"; cannot add ${name}.`,
        );
        continue;
      }
      if (!validPincode || !verified) continue;

      plan.areasToInsert.push({
        district: linkedDistrict?.name ?? district.name,
        districtKey: normalizeAreaName(linkedDistrict?.name ?? district.name),
        name,
        code,
        pincode: normalizedPincode,
        active: true,
      });
    }
  }

  return plan;
}

function printPlan(plan, mode, pincodeSourceMessage) {
  const insertedDistrictKeys = new Set(
    plan.districtsToInsert.map(({ name }) => normalizeDistrictName(name)),
  );
  const existingAreasByIdentity = new Map();
  for (const area of plan.existingAreas) {
    addToMapList(
      existingAreasByIdentity,
      areaIdentityKey(area.district, area.name),
      area,
    );
  }
  const insertedAreaKeys = new Set(
    plan.areasToInsert.map((area) => areaIdentityKey(area.district, area.name)),
  );
  const unverifiedAreaKeys = new Set(
    plan.unverifiedPincodes.map(({ district, name }) =>
      areaIdentityKey(district, name),
    ),
  );

  console.info(`Mode: ${mode === "apply" ? "APPLY" : "DRY RUN"}`);
  console.info(`PIN verification: ${pincodeSourceMessage}`);
  console.info(
    `Districts: ${plan.areaCounts.length} planned; ${plan.districtsToInsert.length} to insert; ${plan.existingDistricts.length} existing.`,
  );
  console.info(
    `Areas: ${plan.areaCounts.reduce((total, item) => total + item.count, 0)} planned; ${plan.areasToInsert.length} verified and insertable; ${plan.existingAreas.length} existing matches.`,
  );
  console.info(
    `PIN report: ${plan.verifiedPincodes.length} verified; ${plan.unverifiedPincodes.length} unverified; ${plan.missingPincodes.length} missing; ${plan.invalidPincodes.length} invalid.`,
  );
  console.info(
    `Other findings: ${plan.duplicateRecords.length} duplicate record(s); ${plan.relationshipErrors.length} relationship error(s); ${plan.invalidSeedAreas.length} invalid seed area(s).`,
  );
  for (const district of plan.areaCounts) {
    console.info(`  ${district.district}: ${district.count} areas`);
  }
  console.info("District records:");
  for (const district of districts) {
    const record = plan.existingDistricts.find(
      (item) =>
        normalizeDistrictName(item.name) ===
        normalizeDistrictName(district.name),
    );
    const status = insertedDistrictKeys.has(
      normalizeDistrictName(district.name),
    )
      ? "INSERT"
      : `EXISTS (active=${record?.active === true}, state=${record?.state ?? "missing"}${record?.name !== district.name ? `, storedName=${record?.name}` : ""})`;
    console.info(`  ${status} ${district.name}`);
  }
  console.info("Area records:");
  for (const district of districts) {
    for (const [name, pincode] of district.areas) {
      const identity = areaIdentityKey(district.name, name);
      const status = insertedAreaKeys.has(identity)
        ? "INSERT"
        : existingAreasByIdentity.has(identity)
          ? "EXISTS / SKIP"
          : unverifiedAreaKeys.has(identity)
            ? "BLOCKED / PIN UNVERIFIED"
            : "SKIP / REVIEW";
      const existing = existingAreasByIdentity.get(identity) ?? [];
      const existingDetails = existing.length
        ? `; existing=${existing
            .map(
              (item) =>
                `${item.district}/${item.name}/${item.code}/PIN:${item.pincode ?? "MISSING"}/active:${item.active === true}`,
            )
            .join(",")}`
        : "";
      console.info(
        `  ${status} ${district.name} / ${name} / ${plan.areaCodes.get(identity) ?? generateAreaCode(name)} / ${pincode ?? "MISSING PIN"}${existingDetails}`,
      );
    }
  }
  if (plan.unverifiedPincodes.length) {
    console.info(
      "Areas pending PIN verification:",
      JSON.stringify(plan.unverifiedPincodes, null, 2),
    );
  }
  if (plan.duplicateRecords.length)
    console.info(
      "Duplicate records:",
      JSON.stringify(plan.duplicateRecords, null, 2),
    );
  if (plan.missingPincodes.length)
    console.info(
      "Missing PIN codes:",
      JSON.stringify(plan.missingPincodes, null, 2),
    );
  if (plan.invalidPincodes.length)
    console.info(
      "Invalid PIN codes:",
      JSON.stringify(plan.invalidPincodes, null, 2),
    );
  if (plan.relationshipErrors.length)
    console.info(
      "Relationship errors:",
      JSON.stringify(plan.relationshipErrors, null, 2),
    );
  if (plan.invalidSeedAreas.length)
    console.info(
      "Areas skipped for invalid seed data:",
      JSON.stringify(plan.invalidSeedAreas, null, 2),
    );
}

async function applySeedPlan(
  plan,
  { DistrictModel = District, AreaModel = Area, logger = console } = {},
) {
  let insertedDistricts = 0;
  let insertedAreas = 0;
  let districtFailures = 0;
  let areaFailures = 0;
  const insertedDistrictNames = [];
  const insertedAreaNames = [];

  for (const district of plan.districtsToInsert) {
    try {
      await DistrictModel.create(district);
      insertedDistricts += 1;
      insertedDistrictNames.push(district.name);
    } catch (error) {
      districtFailures += 1;
      logger.error(
        `Failed to insert district "${district.name}":`,
        error.message,
      );
    }
  }

  const activeDistricts = await DistrictModel.find({ active: true })
    .select("name")
    .lean();
  const activeDistrictNames = new Set(
    activeDistricts.map(({ name }) => normalizeDistrictName(name)),
  );
  const verifiedKeys = new Set(
    plan.verifiedPincodes.map(({ district, name, pincode }) =>
      pincodeVerificationKey(district, name, pincode),
    ),
  );
  for (const area of plan.areasToInsert) {
    if (
      !verifiedKeys.has(
        pincodeVerificationKey(area.district, area.name, area.pincode),
      )
    ) {
      areaFailures += 1;
      logger.error(
        `Failed to insert area "${area.district} / ${area.name}": PIN code is not verified.`,
      );
      continue;
    }
    if (!activeDistrictNames.has(normalizeDistrictName(area.district))) {
      areaFailures += 1;
      logger.error(
        `Failed to insert area "${area.name}": active district "${area.district}" is unavailable.`,
      );
      continue;
    }
    try {
      await AreaModel.create(area);
      insertedAreas += 1;
      insertedAreaNames.push(`${area.district} / ${area.name}`);
    } catch (error) {
      areaFailures += 1;
      logger.error(
        `Failed to insert area "${area.district} / ${area.name}":`,
        error.message,
      );
    }
  }

  return {
    insertedDistricts,
    insertedAreas,
    districtFailures,
    areaFailures,
    insertedDistrictNames,
    insertedAreaNames,
  };
}

async function main(args = process.argv.slice(2)) {
  const mode = parseArgs(args);
  const validationErrors = validateSeedData();
  if (validationErrors.length) {
    throw new Error(
      `Tamil Nadu seed data validation failed:\n${validationErrors.join("\n")}`,
    );
  }
  const { MONGODB_URI } = process.env;
  if (!MONGODB_URI) {
    throw new Error(
      "Set MONGODB_URI in backend/.env before running this command.",
    );
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.info(`Connected to MongoDB database "${mongoose.connection.name}".`);

  const [existingDistricts, existingAreas, postalSource] = await Promise.all([
    District.find({}).lean(),
    Area.find({}).select("+nameKey +districtKey").lean(),
    findPostalPincodeCollection(mongoose.connection.db),
  ]);
  const verification = await verifySeedPincodes(
    districts,
    postalSource.collection,
  );
  const plan = buildSeedPlan(
    existingDistricts,
    existingAreas,
    districts,
    verification.verifiedPincodeKeys,
  );
  printPlan(plan, mode, postalSource.message);
  const diagnostics = buildPincodeDiagnostics(
    plan.unverifiedPincodes,
    verification.postalRows,
  );

  console.info("\n========== PIN CODE DIAGNOSTIC REPORT ==========");
  console.info(JSON.stringify(diagnostics, null, 2));
  console.info("========== END DIAGNOSTIC REPORT ==========\n");

  const missingPincodeDiagnostics = buildMissingPincodeDiagnostics(
    plan.missingPincodes.map((item) => {
      const [district, ...nameParts] = item.split(" / ");
      return {
        district,
        name: nameParts.join(" / "),
      };
    }),
    verification.postalRows,
  );

  console.info("\n========== MISSING PIN CODE DIAGNOSTIC ==========");
  console.info(JSON.stringify(missingPincodeDiagnostics, null, 2));
  console.info("========== END MISSING PIN DIAGNOSTIC ==========\n");

  if (mode === "dry-run") return;

  const result = await applySeedPlan(plan);

  const seedAreaCount = plan.areaCounts.reduce(
    (total, item) => total + item.count,
    0,
  );
  console.info("Final report:");
  console.info(
    `  Districts: ${result.insertedDistricts} inserted, ${plan.existingDistricts.length} existing, ${plan.districtsToInsert.length - result.insertedDistricts} skipped/failed.`,
  );
  console.info(
    `  Areas: ${result.insertedAreas} inserted, ${plan.areasToInsert.length - result.insertedAreas} skipped/failed, ${seedAreaCount - plan.areasToInsert.length} existing/review/blocked.`,
  );
  console.info(
    `  PINs: ${plan.verifiedPincodes.length} verified, ${plan.unverifiedPincodes.length} unverified, ${plan.missingPincodes.length} missing, ${plan.invalidPincodes.length} invalid.`,
  );
  console.info(
    `  Duplicates: ${plan.duplicateRecords.length}; relationship errors: ${plan.relationshipErrors.length}.`,
  );
  console.info(
    `  Insertion failures: ${result.districtFailures + result.areaFailures} (${result.districtFailures} districts, ${result.areaFailures} areas).`,
  );
  console.info(
    "  Inserted districts:",
    JSON.stringify(result.insertedDistrictNames),
  );
  console.info("  Inserted areas:", JSON.stringify(result.insertedAreaNames));
  if (result.districtFailures || result.areaFailures) process.exitCode = 1;
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error("Tamil Nadu district and area seed failed:", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}

module.exports = {
  areaIdentityKey,
  applySeedPlan,
  buildSeedPlan,
  buildPincodeDiagnostics,
  buildMissingPincodeDiagnostics,
  findPostalPincodeCollection,
  generateAreaCode,
  normalizeDistrictName,
  parseArgs,
  pincodeVerificationKey,
  postalPincodeQuery,
  postalRecordMatchesArea,
  resolveAreaCode,
  validateSeedData,
  verifySeedPincodes,
};
