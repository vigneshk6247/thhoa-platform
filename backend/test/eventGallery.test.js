const test = require("node:test");
const assert = require("node:assert/strict");
const {
  eventGalleryFields,
  publicGalleryPopulateOptions,
} = require("../src/eventGallery");

test("public event gallery references only populate published, available gallery content", () => {
  const now = new Date("2026-06-12T12:00:00.000Z");
  const options = publicGalleryPopulateOptions(now);

  assert.equal(options.path, "gallery");
  assert.equal(options.select, "_id title slug");
  assert.deepEqual(options.match, {
    type: "GALLERY",
    status: "PUBLISHED",
    $or: [
      { publishAt: { $exists: false } },
      { publishAt: null },
      { publishAt: { $lte: now } },
    ],
  });
});

test("event gallery response fields omit unavailable references and expose populated galleries", () => {
  assert.deepEqual(eventGalleryFields({ gallery: null }), {});
  assert.deepEqual(eventGalleryFields({}), {});
  assert.deepEqual(eventGalleryFields({
    gallery: { _id: "gallery-id", title: "Annual Meeting", slug: "annual-meeting" },
  }), {
    galleryId: "gallery-id",
    galleryTitle: "Annual Meeting",
    gallerySlug: "annual-meeting",
  });
});
