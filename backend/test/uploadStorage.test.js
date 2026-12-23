const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const express = require("express");
const { config } = require("../src/config");
const { Document, Meeting } = require("../src/models");
const publicRoutes = require("../src/routes/public");
const {
  singleUpload,
  multipleUpload,
  validateAndHashUpload,
  getDocumentFilePath,
  removeUploadedFile,
  removeDocumentRecord,
} = require("../src/uploadStorage");

test("batch uploads accept up to ten image files and persist them together", async (t) => {
  const originalRoot = config.uploadRoot;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "tnhoa-gallery-uploads-"));
  config.uploadRoot = root;
  const app = express();
  app.post("/gallery", multipleUpload("content", "files", 10, {
    allowedMimeTypes: ["image/png"],
    maxFileSizeMb: 15,
    maxRequestSizeMb: 160,
    maxFields: 0,
    maxParts: 10,
    fileSizeErrorMessage: "Each gallery image must be 15 MB or smaller.",
  }), async (req, res, next) => {
    try {
      await Promise.all(req.files.map(validateAndHashUpload));
      req.markUploadsPersisted();
      res.json(req.files.map((file) => file.filename));
    } catch (error) {
      next(error);
    }
  });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_PART_COUNT"
      ? 400
      : error.status ?? 500;
    res.status(status).json({ error: error.message });
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    config.uploadRoot = originalRoot;
    await fs.rm(root, { recursive: true, force: true });
  });

  const form = new FormData();
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const largePng = Buffer.alloc(11 * 1024 * 1024);
  largePng.set(png);
  for (let index = 0; index < 10; index += 1) {
    form.append("files", new Blob([index === 0 ? largePng : png], { type: "image/png" }), `gallery-${index}.png`);
  }
  const response = await fetch(`http://127.0.0.1:${server.address().port}/gallery`, {
    method: "POST",
    body: form,
  });

  assert.equal(response.status, 200);
  const filenames = await response.json();
  assert.equal(filenames.length, 10);
  assert.equal(new Set(filenames).size, 10);
  for (const [index, filename] of filenames.entries()) {
    const storedFile = await fs.readFile(path.join(root, "content", filename));
    assert.equal(storedFile.subarray(0, png.length).equals(png), true);
    assert.equal(storedFile.length, index === 0 ? largePng.length : png.length);
  }

  const oversizedForm = new FormData();
  const oversizedPng = Buffer.alloc(16 * 1024 * 1024);
  oversizedPng.set(png);
  oversizedForm.append("files", new Blob([oversizedPng], { type: "image/png" }), "oversized.png");
  const oversizedResponse = await fetch(`http://127.0.0.1:${server.address().port}/gallery`, {
    method: "POST",
    body: oversizedForm,
  });
  assert.equal(oversizedResponse.status, 413);
  assert.match((await oversizedResponse.json()).error, /15 MB or smaller/);

  const overLimitForm = new FormData();
  for (let index = 0; index < 11; index += 1) {
    overLimitForm.append("files", new Blob([png], { type: "image/png" }), `too-many-${index}.png`);
  }
  const overLimitResponse = await fetch(`http://127.0.0.1:${server.address().port}/gallery`, {
    method: "POST",
    body: overLimitForm,
  });
  assert.equal(overLimitResponse.status, 400);
  assert.equal((await fs.readdir(path.join(root, "content"))).length, 10);
});

test("batch upload middleware rejects requests above its configured total size", async () => {
  const middleware = multipleUpload("content", "files", 10, {
    maxRequestSizeMb: 1,
  });
  const error = await new Promise((resolve) => {
    middleware(
      { headers: { "content-length": String(1024 * 1024 + 1) } },
      {},
      resolve
    );
  });

  assert.equal(error.status, 413);
  assert.match(error.message, /1 MB or smaller/);
});

test("disk uploads validate PDF and image signatures and retain unique category paths", async (t) => {
  const originalRoot = config.uploadRoot;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "tnhoa-uploads-"));
  config.uploadRoot = root;
  const app = express();
  for (const [route, category] of [["/profile", "profiles"], ["/document", "documents"]]) {
    app.post(route, singleUpload(category), async (req, res, next) => {
      try {
        const { sha256 } = await validateAndHashUpload(req.file);
        req.markUploadPersisted();
        res.json({
          path: path.relative(root, req.file.path).split(path.sep).join("/"),
          filename: req.file.filename,
          sha256,
        });
      } catch (error) {
        next(error);
      }
    });
  }
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    res.status(error.status ?? 500).json({ error: error.message });
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    config.uploadRoot = originalRoot;
    await fs.rm(root, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const upload = async (route, bytes, mimeType, fileName) => {
    const form = new FormData();
    form.append("file", new Blob([bytes], { type: mimeType }), fileName);
    return fetch(`${baseUrl}${route}`, { method: "POST", body: form });
  };
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const first = await upload("/profile", png, "image/png", "same.png");
  const second = await upload("/profile", png, "image/png", "same.png");
  const pdf = await upload("/document", Buffer.from("%PDF-1.7\n"), "application/pdf", "license.pdf");
  const mismatch = await upload("/document", Buffer.from("%PDF-1.7\n"), "application/pdf", "license.png");

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(pdf.status, 200);
  assert.equal(mismatch.status, 415);
  const firstUpload = await first.json();
  const secondUpload = await second.json();
  const pdfUpload = await pdf.json();
  assert.equal(firstUpload.path.split("/")[0], "profiles");
  assert.match(firstUpload.path.split("/")[1], /^[^/]+\.png$/);
  assert.equal(pdfUpload.path.split("/")[0], "documents");
  assert.match(pdfUpload.path.split("/")[1], /^[^/]+\.pdf$/);
  assert.notEqual(firstUpload.filename, secondUpload.filename);
  assert.equal(firstUpload.sha256, secondUpload.sha256);
  assert.equal(await fs.readFile(path.join(root, ...firstUpload.path.split("/"))).then((value) => value.equals(png)), true);

  const originalCreate = Document.create;
  try {
    Document.create = async (fields) => fields;
    const filePath = path.join(root, ...firstUpload.path.split("/"));
    const file = {
      path: filePath,
      filename: firstUpload.filename,
      originalname: "same.png",
      mimetype: "image/png",
      size: png.length,
    };
    const metadata = await require("../src/uploadStorage").createDocumentRecord(file, {
      owner: "member-id",
      kind: "profilePhoto",
    });
    assert.equal(metadata.storagePath, firstUpload.path);
    assert.equal(metadata.originalName, "same.png");
    assert.equal(metadata.mimeType, "image/png");
    assert.equal(metadata.size, png.length);
    assert.equal(typeof metadata.sha256, "string");
    assert.equal(Object.prototype.hasOwnProperty.call(metadata, "buffer"), false);
    let recordDeleted = false;
    await removeDocumentRecord({
      ...metadata,
      deleteOne: async () => {
        recordDeleted = true;
      },
    });
    assert.equal(recordDeleted, true);
    await assert.rejects(fs.access(filePath), { code: "ENOENT" });
  } finally {
    Document.create = originalCreate;
  }
});

test("public meeting poster retrieval streams only a referenced image", async (t) => {
  const originalRoot = config.uploadRoot;
  const originalFindMeeting = Meeting.findById;
  const originalFindDocument = Document.findOne;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "tnhoa-public-image-"));
  config.uploadRoot = root;
  const imagePath = path.join(root, "meetings", "poster.png");
  await fs.mkdir(path.dirname(imagePath), { recursive: true });
  const image = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  await fs.writeFile(imagePath, image);

  let referenced = true;
  Meeting.findById = () => ({
    select: async () => referenced ? { imageDocument: "document-id" } : null,
  });
  Document.findOne = () => ({
    select: async () => ({
      storagePath: "meetings/poster.png",
      storedName: "poster.png",
      mimeType: "image/png",
    }),
  });

  const app = express();
  app.use("/api/v1/public", publicRoutes);
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    res.status(error.status ?? 500).json({ error: error.message });
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    Meeting.findById = originalFindMeeting;
    Document.findOne = originalFindDocument;
    config.uploadRoot = originalRoot;
    await fs.rm(root, { recursive: true, force: true });
  });

  const url = `http://127.0.0.1:${server.address().port}/api/v1/public/meetings/meeting-id/poster`;
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), image);

  referenced = false;
  const unreferenced = await fetch(url);
  assert.equal(unreferenced.status, 404);
});

test("document paths support legacy storage while rejecting path traversal", () => {
  const originalRoot = config.uploadRoot;
  const originalLegacyRoot = config.legacyUploadDir;
  config.uploadRoot = path.resolve("test-uploads");
  config.legacyUploadDir = path.resolve("legacy-private");
  try {
    assert.equal(
      getDocumentFilePath({ storagePath: "documents/file.pdf", storedName: "file.pdf" }),
      path.join(config.uploadRoot, "documents", "file.pdf")
    );
    assert.equal(
      getDocumentFilePath({ storedName: "old-file.pdf" }),
      path.join(config.legacyUploadDir, "old-file.pdf")
    );
    assert.throws(() => getDocumentFilePath({ storagePath: "../secret.pdf" }));
    assert.throws(() => getDocumentFilePath({ storedName: "..\\secret.pdf" }));
  } finally {
    config.uploadRoot = originalRoot;
    config.legacyUploadDir = originalLegacyRoot;
  }
});

test("uploaded files can be removed without touching other storage", async () => {
  const originalRoot = config.uploadRoot;
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "tnhoa-cleanup-"));
  config.uploadRoot = root;
  try {
    const filePath = path.join(root, "documents", "temporary.pdf");
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, "%PDF-");
    await removeUploadedFile({ path: filePath });
    await assert.rejects(fs.access(filePath), { code: "ENOENT" });
  } finally {
    config.uploadRoot = originalRoot;
    await fs.rm(root, { recursive: true, force: true });
  }
});
