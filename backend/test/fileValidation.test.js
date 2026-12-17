const test = require("node:test");
const assert = require("node:assert/strict");
const { matchesDeclaredFileType } = require("../src/fileValidation");

test("validates WebP image signatures rather than trusting MIME metadata", () => {
  const file = { mimetype: "image/webp", originalname: "poster.webp" };
  const validWebpHeader = Buffer.concat([
    Buffer.from("RIFF"),
    Buffer.alloc(4),
    Buffer.from("WEBP"),
  ]);
  const invalidHeader = Buffer.from("not-an-image");

  assert.equal(matchesDeclaredFileType(file, validWebpHeader), true);
  assert.equal(matchesDeclaredFileType(file, invalidHeader), false);
});

test("requires extensions to match the declared MIME type", () => {
  const validPdf = {
    mimetype: "application/pdf",
    originalname: "license.PDF",
  };
  const mismatchedPdf = {
    mimetype: "application/pdf",
    originalname: "license.jpg",
  };

  assert.equal(matchesDeclaredFileType(validPdf, Buffer.from("%PDF-1.7")), true);
  assert.equal(matchesDeclaredFileType(mismatchedPdf, Buffer.from("%PDF-1.7")), false);
});
