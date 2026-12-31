const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeAreaName } = require("../src/areaNames");
const { Area, District } = require("../src/models");
const { districts } = require("../src/tamil-nadu-district-area-seed");
const {
  areaIdentityKey,
  applySeedPlan,
  buildSeedPlan,
  findPostalPincodeCollection,
  generateAreaCode,
  normalizeDistrictName,
  parseArgs,
  pincodeVerificationKey,
  postalRecordMatchesArea,
  validateSeedData,
  verifySeedPincodes,
} = require("../src/scripts/seed-tn-districts-areas");

test("seed contains all 38 districts and leaves unsupported PIN values pending", () => {
  assert.deepEqual(validateSeedData(), []);
  assert.deepEqual(districts.map(({ name }) => name), [
    "Ariyalur",
    "Chengalpattu",
    "Chennai",
    "Coimbatore",
    "Cuddalore",
    "Dharmapuri",
    "Dindigul",
    "Erode",
    "Kallakurichi",
    "Kancheepuram",
    "Kanniyakumari",
    "Karur",
    "Krishnagiri",
    "Madurai",
    "Mayiladuthurai",
    "Nagapattinam",
    "Namakkal",
    "The Nilgiris",
    "Perambalur",
    "Pudukkottai",
    "Ramanathapuram",
    "Ranipet",
    "Salem",
    "Sivaganga",
    "Tenkasi",
    "Thanjavur",
    "Theni",
    "Thoothukudi",
    "Tiruchirappalli",
    "Tirunelveli",
    "Tirupathur",
    "Tiruppur",
    "Tiruvallur",
    "Tiruvannamalai",
    "Tiruvarur",
    "Vellore",
    "Viluppuram",
    "Virudhunagar",
  ]);
  assert.equal(districts.reduce((count, district) => count + district.areas.length, 0), 165);
  assert.deepEqual(
    districts.find(({ name }) => name === "Tiruchirappalli").areas
      .find(([name]) => name === "Woraiyur"),
    ["Woraiyur", "620003"],
  );

  const areaNames = districts.flatMap(({ areas }) => areas.map(([name]) => normalizeAreaName(name)));
  assert.equal(areaNames.length, 165);
  for (const { name: districtName, areas } of districts) {
    assert.ok(areas.length >= 3 && areas.length <= 5);
    for (const [name, pincode] of areas) {
      assert.doesNotMatch(name.toLowerCase(), new RegExp(`^${districtName.toLowerCase()}(?:\\s|-)`));
      assert.notEqual(normalizeAreaName(name), normalizeAreaName(districtName));
      if (pincode !== null) assert.match(pincode, /^[1-9]\d{5}$/);
    }
  }

  const plan = buildSeedPlan([], []);
  assert.equal(plan.verifiedPincodes.length, 0);
  assert.equal(plan.unverifiedPincodes.length, 165);
  assert.equal(plan.missingPincodes.length, 1);
  assert.equal(plan.areasToInsert.length, 0);
});

test("area codes are short, name-only, and match required examples", () => {
  assert.equal(generateAreaCode("Thoraipakkam"), "TPM");
  assert.equal(generateAreaCode("Velacheri"), "VLC");
  assert.equal(generateAreaCode("Adyar"), "ADY");
  assert.equal(generateAreaCode("Anna Nagar"), "ANN");
  assert.ok(generateAreaCode("R.S. Puram").length <= 3);
  assert.notEqual(generateAreaCode("Thoraipakkam"), "CHN-TPM");
});

test("seed records satisfy existing Mongoose models and defaults", async () => {
  assert.equal(District.schema.options.timestamps, true);
  assert.equal(Area.schema.options.timestamps, true);
  for (const districtData of districts) {
    const district = new District({ name: districtData.name });
    await district.validate();
    assert.equal(district.state, "Tamil Nadu");
    assert.equal(district.active, true);

    for (const [name, pincode] of districtData.areas) {
      const area = new Area({
        district: district.name,
        name,
        code: generateAreaCode(name),
        ...(pincode ? { pincode } : {}),
        active: true,
      });
      await area.validate();
      assert.equal(area.districtKey, normalizeAreaName(district.name));
      assert.equal(area.nameKey, normalizeAreaName(name));
      assert.equal(area.active, true);
    }
  }
});

test("same normalized area name is valid in different districts but duplicate within one district is rejected", () => {
  const acrossDistricts = districts.map((district) => ({
    ...district,
    areas: [...district.areas],
  }));
  acrossDistricts[0].areas[0] = ["Shared Locality", "600001"];
  acrossDistricts[1].areas[0] = [" shared   locality ", "600002"];
  assert.deepEqual(validateSeedData(acrossDistricts), []);
  assert.equal(
    areaIdentityKey(acrossDistricts[0].name, "Shared Locality") ===
      areaIdentityKey(acrossDistricts[1].name, "Shared Locality"),
    false,
  );

  const withinDistrict = districts.map((district) => ({
    ...district,
    areas: [...district.areas],
  }));
  withinDistrict[0].areas[1] = [" andimadam ", "621801"];
  assert.ok(validateSeedData(withinDistrict).some((error) => error.includes("duplicate area name")));
});

test("area code collisions are resolved against seed and existing manual codes", () => {
  const collidingNames = districts.map((district) => ({
    ...district,
    areas: [...district.areas],
  }));
  collidingNames[0].areas[0] = ["Alpha Beta", "600001"];
  collidingNames[0].areas[1] = ["Alpha Bravo", "600002"];
  const plan = buildSeedPlan([], [], collidingNames);
  const firstCode = plan.areaCodes.get(areaIdentityKey("Ariyalur", "Alpha Beta"));
  const secondCode = plan.areaCodes.get(areaIdentityKey("Ariyalur", "Alpha Bravo"));
  assert.equal(firstCode, "ABP");
  assert.notEqual(secondCode, firstCode);

  const name = "Thoraipakkam";
  const pincode = "600097";
  const key = pincodeVerificationKey("Ariyalur", name, pincode);
  const manualCodePlan = buildSeedPlan(
    [],
    [{ district: "Ariyalur", name: "Manually Created Area", code: "TPM" }],
    districts.map((district, index) => index === 0
      ? { ...district, areas: [[name, pincode], ...district.areas.slice(1)] }
      : district),
    new Set([key]),
  );
  assert.notEqual(manualCodePlan.areaCodes.get(areaIdentityKey("Ariyalur", name)), "TPM");
  assert.ok(manualCodePlan.areasToInsert.some((area) => area.code !== "TPM" && area.name === name));
});

test("PostalPincode lookup verifies locality, PIN, district, and state together", async () => {
  const seed = [{ name: "Chennai", areas: [["Adyar", "600020"]] }];
  const validRecord = {
    PostOffice: [{
      Name: "Adyar",
      Pincode: "600020",
      District: "Chennai",
      State: "Tamil Nadu",
    }],
  };
  const matchingArea = { district: "Chennai", name: "Adyar", pincode: "600020" };
  assert.equal(postalRecordMatchesArea(validRecord.PostOffice[0], matchingArea), true);

  const lookup = {
    find: (query) => ({
      toArray: async () => {
        assert.ok(query.$or.some((clause) => clause["PostOffice.Pincode"]));
        return [validRecord];
      },
    }),
  };
  const verified = await verifySeedPincodes(seed, lookup);
  assert.equal(verified.sourceAvailable, true);
  assert.ok(verified.verifiedPincodeKeys.has(pincodeVerificationKey("Chennai", "Adyar", "600020")));

  const invalidRecords = [
    { Name: "Mylapore", Pincode: "600020", District: "Chennai", State: "Tamil Nadu" },
    { Name: "Adyar", Pincode: "600020", District: "Madurai", State: "Tamil Nadu" },
    { Name: "Adyar", Pincode: "600021", District: "Chennai", State: "Tamil Nadu" },
    { Name: "Adyar", Pincode: "600020", District: "Chennai", State: "Kerala" },
  ];
  const invalidLookup = {
    find: () => ({ toArray: async () => invalidRecords }),
  };
  const invalid = await verifySeedPincodes(seed, invalidLookup);
  assert.equal(invalid.verifiedPincodeKeys.size, 0);
});

test("missing PostalPincode collection fails closed without creating a collection", async () => {
  let requestedCollection;
  const database = {
    listCollections: () => ({
      toArray: async () => [{ name: "areas" }, { name: "districts" }],
    }),
    collection: (name) => {
      requestedCollection = name;
      return {};
    },
  };
  const source = await findPostalPincodeCollection(database);
  assert.equal(source.collection, null);
  assert.match(source.message, /no PostalPincode collection exists/);
  assert.equal(requestedCollection, undefined);

  const availableDatabase = {
    ...database,
    listCollections: () => ({
      toArray: async () => [{ name: "PostalPincode" }],
    }),
  };
  const availableSource = await findPostalPincodeCollection(availableDatabase);
  assert.deepEqual(availableSource.collection, {});
  assert.equal(requestedCollection, "PostalPincode");
});

test("invalid PIN formats are reported and never verified", () => {
  const customSeed = districts.map((district, index) => index === 0
    ? { ...district, areas: [["Invalid PIN Locality", "12345"], ...district.areas.slice(1)] }
    : district);
  const plan = buildSeedPlan([], [], customSeed);
  assert.ok(plan.invalidPincodes.some((entry) => entry.includes("Invalid PIN Locality")));
  assert.ok(plan.unverifiedPincodes.some((entry) => entry.name === "Invalid PIN Locality"));
  assert.ok(!plan.areasToInsert.some((area) => area.name === "Invalid PIN Locality"));
});

test("inactive districts cannot receive seeded areas", () => {
  const chennai = districts.find(({ name }) => name === "Chennai");
  const verified = new Set(chennai.areas.map(([name, pincode]) =>
    pincodeVerificationKey(chennai.name, name, pincode)
  ));
  const plan = buildSeedPlan(
    [{ name: "Chennai", state: "Tamil Nadu", active: false }],
    [],
    districts,
    verified,
  );
  assert.ok(plan.relationshipErrors.some((error) => error.includes("Chennai exists but is inactive")));
  assert.equal(plan.areasToInsert.some((area) => area.district === "Chennai"), false);
});

test("seed defaults to dry-run and rejects conflicting modes", () => {
  assert.equal(parseArgs([]), "dry-run");
  assert.equal(parseArgs(["--dry-run"]), "dry-run");
  assert.equal(parseArgs(["--apply"]), "apply");
  assert.throws(() => parseArgs(["--dry-run", "--apply"]), /Choose either/);
  assert.throws(() => parseArgs(["--unknown"]), /Unknown option/);
});

test("seed skips existing district/locality matches without overwriting and allows cross-district same names", () => {
  const plan = buildSeedPlan(
    [{ name: "Chennai", state: "Tamil Nadu", active: true }],
    [
      { name: "Adyar", district: "Chennai", code: "ADY", pincode: "600020", active: false },
      { name: "Mylapore", district: "Madurai", code: "MYL", pincode: "600004" },
    ],
    districts,
    new Set([pincodeVerificationKey("Chennai", "Mylapore", "600004")]),
  );

  assert.equal(plan.districtsToInsert.length, 37);
  assert.ok(plan.existingAreas.some((area) => area.name === "Adyar"));
  assert.ok(!plan.areasToInsert.some((area) => area.name === "Adyar"));
  assert.ok(!plan.duplicateRecords.some((entry) => entry.type === "area" && entry.name === "Adyar"));
  assert.ok(plan.areasToInsert.some((area) => area.name === "Mylapore" && area.district === "Chennai"));
  assert.ok(!plan.relationshipErrors.some((error) => error.includes("Mylapore")));
});

test("apply inserts no areas unless a PIN is verified", async () => {
  const insertedDistricts = [];
  const insertedAreas = [];
  const logger = { error() {} };
  const DistrictModel = {
    create: async (district) => insertedDistricts.push({ ...district, active: true }),
    find: () => ({
      select: () => ({ lean: async () => insertedDistricts }),
    }),
  };
  const AreaModel = {
    create: async (area) => insertedAreas.push(area),
  };

  const unverifiedPlan = buildSeedPlan([], []);
  const unverifiedResult = await applySeedPlan(unverifiedPlan, {
    DistrictModel,
    AreaModel,
    logger,
  });
  assert.equal(unverifiedResult.insertedDistricts, 38);
  assert.equal(unverifiedResult.insertedAreas, 0);
  assert.equal(insertedAreas.length, 0);

  const name = "Adyar";
  const pincode = "600020";
  const verifiedPlan = buildSeedPlan(
    [],
    [],
    districts,
    new Set([pincodeVerificationKey("Chennai", name, pincode)]),
  );
  const verifiedResult = await applySeedPlan(verifiedPlan, {
    DistrictModel,
    AreaModel,
    logger,
  });
  assert.equal(verifiedResult.insertedAreas, 1);
  assert.equal(insertedAreas[0].name, name);
});

test("seed resolves district aliases while retaining existing record names", () => {
  assert.equal(normalizeDistrictName("Nilgiris"), normalizeDistrictName("The Nilgiris"));
  assert.equal(normalizeDistrictName("Tuticorin"), normalizeDistrictName("Thoothukudi"));

  const plan = buildSeedPlan(
    [{ name: "Nilgiris", state: "Tamil Nadu", active: true }],
    [],
  );
  assert.equal(plan.districtsToInsert.length, 37);
  assert.ok(plan.areasToInsert.length === 0);
});
