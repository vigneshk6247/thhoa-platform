const test = require("node:test");
const assert = require("node:assert/strict");
const { pagination, pageResult } = require("../src/http");

test("pagination clamps record limits and safely defaults invalid page values", () => {
  assert.deepEqual(pagination({ page: "0", limit: "500" }), {
    page: 1,
    limit: 100,
    skip: 0,
  });
  assert.deepEqual(pagination({ page: "invalid", limit: "invalid" }), {
    page: 1,
    limit: 20,
    skip: 0,
  });
  assert.deepEqual(pagination({ page: "3", limit: "25" }), {
    page: 3,
    limit: 25,
    skip: 50,
  });
});

test("page results include consistent record and page metadata", () => {
  assert.deepEqual(pageResult(["a", "b"], 26, 2, 25), {
    items: ["a", "b"],
    page: 2,
    limit: 25,
    total: 26,
    pages: 2,
  });
});
