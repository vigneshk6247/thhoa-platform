const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { once } = require("node:events");
const { Content, Event } = require("../src/models");
const publicRouter = require("../src/routes/public");

test("public category options come only from currently published content of the requested type", async () => {
  const originalEventDistinct = Event.distinct;
  const originalContentDistinct = Content.distinct;
  const app = express();
  app.use("/api/v1/public", publicRouter);
  const server = app.listen(0);
  await once(server, "listening");

  Event.distinct = async (path, filter) => {
    assert.equal(path, "category");
    assert.equal(filter.publicationStatus, "PUBLISHED");
    assert.ok(filter.$or.some((condition) => condition.publishAt?.$lte instanceof Date));
    return ["Safety & Hygiene", "Safety & Hygiene"];
  };
  Content.distinct = async (path, filter) => {
    assert.equal(path, "data.category");
    assert.equal(filter.status, "PUBLISHED");
    assert.ok(filter.$or.some((condition) => condition.publishAt?.$lte instanceof Date));
    return filter.type === "NEWS"
      ? ["Circulars"]
      : ["Association Meetings"];
  };

  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const [type, expectedName] of [
      ["EVENT", "Safety & Hygiene"],
      ["NEWS", "Circulars"],
      ["GALLERY", "Association Meetings"],
    ]) {
      const response = await fetch(`${origin}/api/v1/public/categories?type=${type}`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        items: [{ name: expectedName, type }],
      });
    }
  } finally {
    Event.distinct = originalEventDistinct;
    Content.distinct = originalContentDistinct;
    server.close();
    await once(server, "close");
  }
});
