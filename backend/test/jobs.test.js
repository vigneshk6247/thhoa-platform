const test = require("node:test");
const assert = require("node:assert/strict");
const { getReminderStage } = require("../src/jobs");

test("expired licenses enter the expired reminder stage", () => {
  const now = new Date("2026-03-10T12:00:00.000Z");
  const reminder = getReminderStage(new Date("2026-03-09T00:00:00.000Z"), now);
  assert.deepEqual(reminder, { stage: "EXPIRED", daysRemaining: -1 });
});
