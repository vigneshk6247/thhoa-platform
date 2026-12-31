
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const CSV_PATH = path.join(
  __dirname,
  "..",
  "..",
  "data",
  "india-post-pincodes.csv"
);

const COLLECTION_NAME = "postalPincodes";
const BATCH_SIZE = 1000;

function normalize(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

// CSV parser supporting quoted fields, commas and escaped quotes.
function parseCSV(content) {
  const rows = [];
  let row = [];
  let field = "";
  let insideQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const next = content[i + 1];

    if (insideQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      insideQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  if (insideQuotes) {
    throw new Error("Invalid CSV: unclosed quoted field.");
  }

  return rows;
}

function convertRowsToRecords(rows) {
  if (!rows.length) {
    throw new Error("CSV file is empty.");
  }

  const headers = rows[0].map((header) =>
    String(header).replace(/^\uFEFF/, "").trim().toLowerCase()
  );

  const requiredHeaders = [
    "officename",
    "pincode",
    "district",
    "statename",
  ];

  for (const header of requiredHeaders) {
    if (!headers.includes(header)) {
      throw new Error(`Missing required CSV column: ${header}`);
    }
  }

  const records = [];
  let tamilNaduRows = 0;
  let invalidRows = 0;

  for (const values of rows.slice(1)) {
    if (values.every((value) => !String(value ?? "").trim())) {
      continue;
    }

    const record = {};

    headers.forEach((header, index) => {
      record[header] = String(values[index] ?? "").trim();
    });

    if (normalize(record.statename) !== "tamil nadu") {
      continue;
    }

    tamilNaduRows++;

    const officeName = record.officename;
    const pincode = record.pincode;
    const district = record.district;
    const state = record.statename;

    if (
      !officeName ||
      !district ||
      !/^[1-9]\d{5}$/.test(pincode)
    ) {
      invalidRows++;
      continue;
    }

    records.push({
      // Canonical fields used by the existing seed runner.
      Name: officeName,
      Pincode: pincode,
      District: district,
      State: state,

      // Original official CSV fields.
      OfficeName: officeName,
      OfficeType: record.officetype || "",
      Delivery: record.delivery || "",
      CircleName: record.circlename || "",
      RegionName: record.regionname || "",
      DivisionName: record.divisionname || "",
      Latitude: record.latitude || "",
      Longitude: record.longitude || "",

      // Internal identity fields for idempotent imports.
      _officeKey: normalize(officeName),
      _pincode: pincode,
      _districtKey: normalize(district),
      _stateKey: normalize(state),

      source: "India Post official CSV",
      importedAt: new Date(),
    });
  }

  return {
    records,
    tamilNaduRows,
    invalidRows,
  };
}

async function main() {
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`CSV file not found: ${CSV_PATH}`);
  }

  const mongoUri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGO_URL ||
    process.env.DATABASE_URL;

  if (!mongoUri) {
    throw new Error(
      "MongoDB connection string not found. Check your backend .env file."
    );
  }

  console.log("Reading official India Post CSV...");

  const content = fs.readFileSync(CSV_PATH, "utf8");
  const rows = parseCSV(content);

  const {
    records,
    tamilNaduRows,
    invalidRows,
  } = convertRowsToRecords(rows);

  console.log(`CSV rows: ${rows.length - 1}`);
  console.log(`Tamil Nadu rows: ${tamilNaduRows}`);
  console.log(`Valid Tamil Nadu records: ${records.length}`);
  console.log(`Invalid Tamil Nadu records: ${invalidRows}`);

  if (!records.length) {
    throw new Error("No valid Tamil Nadu records found. Import stopped.");
  }

  await mongoose.connect(mongoUri);

  console.log(`Connected to database: ${mongoose.connection.name}`);

  const collection = mongoose.connection.collection(COLLECTION_NAME);

  // Unique identity prevents duplicate records across repeated imports.
  await collection.createIndex(
    {
      _officeKey: 1,
      _pincode: 1,
      _districtKey: 1,
      _stateKey: 1,
    },
    {
      unique: true,
      name: "unique_india_post_office_identity",
    }
  );

  let inserted = 0;
  let existing = 0;

  for (let start = 0; start < records.length; start += BATCH_SIZE) {
    const batch = records.slice(start, start + BATCH_SIZE);

    const operations = batch.map((record) => ({
      updateOne: {
        filter: {
          _officeKey: record._officeKey,
          _pincode: record._pincode,
          _districtKey: record._districtKey,
          _stateKey: record._stateKey,
        },
        update: {
          $setOnInsert: record,
        },
        upsert: true,
      },
    }));

    const result = await collection.bulkWrite(operations, {
      ordered: false,
    });

    inserted += result.upsertedCount || 0;
    existing += result.matchedCount || 0;

    console.log(
      `Processed ${Math.min(start + batch.length, records.length)} / ${records.length}`
    );
  }

  console.log("\n========== IMPORT REPORT ==========");
  console.log(`Collection: ${COLLECTION_NAME}`);
  console.log(`Tamil Nadu records: ${tamilNaduRows}`);
  console.log(`Valid records: ${records.length}`);
  console.log(`New records inserted: ${inserted}`);
  console.log(`Existing records skipped: ${existing}`);
  console.log(`Invalid records skipped: ${invalidRows}`);
  console.log("===================================");

  console.log("\nImport completed successfully.");
}

main()
  .catch((error) => {
    console.error("\nIMPORT FAILED:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
