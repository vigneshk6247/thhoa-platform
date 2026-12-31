const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { once } = require("node:events");
const { Area, District } = require("../src/models");
const publicRouter = require("../src/routes/public");

test("public location APIs expose optional district and area PIN codes", async () => {
  const originalAreaFind = Area.find;
  const originalDistrictFind = District.find;
  const areaItems = [{
    id: "area-id",
    district: "Chennai",
    name: "Adyar",
    code: "ADY",
    pincode: "600020",
  }];
  const districtItems = [{
    id: "district-id",
    name: "Chennai",
    state: "Tamil Nadu",
    pincode: "600001",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  }];

  Area.find = (filter) => {
    assert.deepEqual(filter, { active: true });
    return {
      select(fields) {
        assert.equal(fields, "district name code pincode");
        return this;
      },
      sort: async (sort) => {
        assert.deepEqual(sort, { district: 1, name: 1 });
        return areaItems;
      },
    };
  };
  District.find = (filter) => {
    assert.deepEqual(filter, { active: true });
    return {
      sort: async (sort) => {
        assert.deepEqual(sort, { name: 1 });
        return districtItems;
      },
    };
  };

  const app = express();
  app.use("/api/v1/public", publicRouter);
  const server = app.listen(0);
  await once(server, "listening");

  try {
    const origin = `http://127.0.0.1:${server.address().port}/api/v1/public`;
    const [areasResponse, districtsResponse] = await Promise.all([
      fetch(`${origin}/areas`),
      fetch(`${origin}/districts`),
    ]);

    assert.equal(areasResponse.status, 200);
    assert.equal(districtsResponse.status, 200);
    assert.equal((await areasResponse.json()).items[0].pincode, "600020");
    assert.equal((await districtsResponse.json()).items[0].pincode, "600001");
  } finally {
    Area.find = originalAreaFind;
    District.find = originalDistrictFind;
    server.close();
    await once(server, "close");
  }
});
