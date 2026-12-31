const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const { config } = require("../src/config");
const { Area, AuditLog, District, User } = require("../src/models");
const portalRouter = require("../src/routes/portal");

test("Super Admin can create districts and areas with or without optional PINs, then edit and deactivate areas", async () => {
  const originals = {
    userFindById: User.findById,
    districtExists: District.exists,
    districtCreate: District.create,
    areaFind: Area.find,
    areaFindById: Area.findById,
    areaCreate: Area.create,
    areaFindByIdAndUpdate: Area.findByIdAndUpdate,
    auditCreate: AuditLog.create,
  };
  const createdAreas = [];
  const areaUpdates = [];

  User.findById = async () => ({
    _id: "super-admin-id",
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    tokenVersion: 1,
  });
  District.exists = async (filter) => filter.active === true;
  District.create = async (input) => ({
    id: "district-id",
    ...input,
    active: true,
    createdAt: new Date().toISOString(),
  });
  Area.find = () => ({
    select: () => ({ lean: async () => createdAreas }),
  });
  Area.findById = (id) => ({
    select: () => ({
      lean: async () => createdAreas.find((area) => area.id === id) ?? null,
    }),
  });
  Area.create = async (input) => {
    const area = { id: `area-${createdAreas.length + 1}`, ...input };
    createdAreas.push(area);
    return area;
  };
  Area.findByIdAndUpdate = async (id, update, options) => {
    areaUpdates.push({ id, update, options });
    return { id, ...update.$set };
  };
  AuditLog.create = async () => ({});

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/v1", portalRouter);
  app.use((error, _req, res, _next) => {
    res.status(error.status ?? 500).json({ message: error.message });
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const token = jwt.sign(
    { sub: "super-admin-id", ver: 1, role: "SUPER_ADMIN", tokenUse: "access" },
    config.jwtSecret,
  );
  const request = (path, method, body) => fetch(
    `http://127.0.0.1:${server.address().port}/api/v1${path}`,
    {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );

  try {
    const districtResponse = await request("/admin/districts", "POST", {
      name: "Test District",
      state: "Tamil Nadu",
    });
    assert.equal(districtResponse.status, 201);

    const legacyAreaResponse = await request("/admin/areas", "POST", {
      district: "Test District",
      name: "Legacy Area",
      code: "LEGACY",
    });
    assert.equal(legacyAreaResponse.status, 201);
    assert.equal(createdAreas[0].pincode, undefined);

    const sameNameOtherDistrictResponse = await request("/admin/areas", "POST", {
      district: "Other District",
      name: "Legacy Area",
      code: "LEGACY",
    });
    assert.equal(sameNameOtherDistrictResponse.status, 201);

    const sameDistrictDuplicateResponse = await request("/admin/areas", "POST", {
      district: "Test District",
      name: " legacy   area ",
      code: "LEGACY2",
    });
    assert.equal(sameDistrictDuplicateResponse.status, 409);

    const pincodeAreaResponse = await request("/admin/areas", "POST", {
      district: "Test District",
      name: "New Area",
      code: "NEWAREA",
      pincode: "600001",
    });
    assert.equal(pincodeAreaResponse.status, 201);
    assert.equal(createdAreas[2].pincode, "600001");

    const invalidPincodeResponse = await request("/admin/areas", "POST", {
      district: "Test District",
      name: "Invalid PIN Area",
      code: "INVALIDPIN",
      pincode: "12345",
    });
    assert.equal(invalidPincodeResponse.status, 400);
    assert.equal(createdAreas.length, 3);

    const editResponse = await request("/admin/areas/area-1", "PATCH", {
      name: "Renamed Area",
      code: "RENAMED",
      description: "Updated through the existing edit route",
    });
    assert.equal(editResponse.status, 200);
    assert.equal(areaUpdates[0].options.runValidators, true);
    assert.equal(areaUpdates[0].update.$set.name, "Renamed Area");

    const deactivateResponse = await request("/admin/areas/area-1", "PATCH", {
      active: false,
    });
    assert.equal(deactivateResponse.status, 200);
    assert.equal(areaUpdates[1].update.$set.active, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    User.findById = originals.userFindById;
    District.exists = originals.districtExists;
    District.create = originals.districtCreate;
    Area.find = originals.areaFind;
    Area.findById = originals.areaFindById;
    Area.create = originals.areaCreate;
    Area.findByIdAndUpdate = originals.areaFindByIdAndUpdate;
    AuditLog.create = originals.auditCreate;
  }
});
