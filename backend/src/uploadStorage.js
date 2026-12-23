const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const multer = require("multer");
const { config } = require("./config");
const { HttpError } = require("./http");
const { Document } = require("./models");
const { hasMatchingFileExtension, matchesDeclaredFileType } = require("./fileValidation");

const STORAGE_CATEGORIES = new Set([
  "profiles",
  "hostels",
  "meetings",
  "documents",
  "content",
]);
const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

function createUploadMiddleware(category, options = {}) {
  if (!STORAGE_CATEGORIES.has(category)) {
    throw new Error(`Unsupported upload category: ${category}`);
  }
  const maxFileSizeMb = options.maxFileSizeMb ?? config.maxUploadMb;
  if (!Number.isInteger(maxFileSizeMb) || maxFileSizeMb < 1) {
    throw new Error("The maximum uploaded file size must be a positive whole number.");
  }
  const allowedMimeTypes = options.allowedMimeTypes ?? ACCEPTED_MIME_TYPES;
  return multer({
    storage: multer.diskStorage({
      destination: (req, file, callback) => {
        const directory = path.join(config.uploadRoot, category);
        fs.mkdir(directory, { recursive: true, mode: 0o700 })
          .then(() => callback(null, directory), callback);
      },
      filename: (req, file, callback) => {
        const originalName = String(file.originalname ?? "").replace(/\\/g, "/");
        callback(null, `${crypto.randomUUID()}${path.posix.extname(originalName).toLowerCase()}`);
      },
    }),
    limits: {
      fileSize: maxFileSizeMb * 1024 * 1024,
      files: options.maxFiles ?? 1,
      ...(options.maxFields !== undefined ? { fields: options.maxFields } : {}),
      ...(options.maxParts !== undefined ? { parts: options.maxParts } : {}),
    },
    fileFilter: (req, file, callback) => {
      const accepted = allowedMimeTypes.includes(file.mimetype) &&
        hasMatchingFileExtension(file);
      callback(
        accepted
          ? null
          : new HttpError(415, "File extension and MIME type must match an accepted PDF or image."),
        accepted
      );
    },
  });
}

function singleUpload(category, options = {}) {
  const middleware = createUploadMiddleware(category, options).single("file");
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (error?.code === "LIMIT_FILE_SIZE") {
        return next(new HttpError(413, options.fileSizeErrorMessage ??
          `Each uploaded file must be ${options.maxFileSizeMb ?? config.maxUploadMb} MB or smaller.`));
      }
      if (error || !req.file) return next(error);
      let persisted = false;
      req.markUploadPersisted = () => {
        persisted = true;
      };
      res.once("finish", () => {
        if (!persisted) {
          removeUploadedFile(req.file).catch((cleanupError) => {
            console.error("Could not clean up an unpersisted upload.", cleanupError);
          });
        }
      });
      next();
    });
  };
}

function multipleUpload(category, fieldName, maxFiles, options = {}) {
  if (!Number.isInteger(maxFiles) || maxFiles < 1) {
    throw new Error("The maximum number of uploaded files must be a positive integer.");
  }
  const middleware = createUploadMiddleware(category, { ...options, maxFiles }).array(fieldName, maxFiles);
  return (req, res, next) => {
    const maxRequestSizeMb = options.maxRequestSizeMb;
    if (maxRequestSizeMb !== undefined) {
      if (!Number.isInteger(maxRequestSizeMb) || maxRequestSizeMb < 1) {
        throw new Error("The maximum upload request size must be a positive whole number.");
      }
      const requestSize = Number(req.headers["content-length"]);
      if (Number.isFinite(requestSize) && requestSize > maxRequestSizeMb * 1024 * 1024) {
        return next(new HttpError(413, options.requestSizeErrorMessage ??
          `The upload request must be ${maxRequestSizeMb} MB or smaller.`));
      }
    }
    middleware(req, res, (error) => {
      if (error?.code === "LIMIT_FILE_SIZE") {
        return next(new HttpError(413, options.fileSizeErrorMessage ??
          `Each uploaded file must be ${options.maxFileSizeMb ?? config.maxUploadMb} MB or smaller.`));
      }
      if (error || !Array.isArray(req.files) || req.files.length === 0) {
        return next(error || new HttpError(400, "At least one file is required."));
      }
      let persisted = false;
      req.markUploadsPersisted = () => {
        persisted = true;
      };
      res.once("finish", () => {
        if (!persisted) {
          Promise.all(req.files.map(removeUploadedFile)).catch((cleanupError) => {
            console.error("Could not clean up unpersisted uploads.", cleanupError);
          });
        }
      });
      next();
    });
  };
}

async function validateAndHashUpload(file) {
  const buffer = await fs.readFile(file.path);
  if (!matchesDeclaredFileType(file, buffer)) {
    throw new HttpError(415, "File content does not match its declared type or extension.");
  }
  return {
    buffer,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
  };
}

function relativeStoragePath(filePath) {
  const relative = path.relative(config.uploadRoot, filePath);
  if (!relative || relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
    throw new Error("Uploaded file is outside the configured upload root.");
  }
  return relative.split(path.sep).join("/");
}

async function createDocumentRecord(file, fields) {
  const { sha256 } = await validateAndHashUpload(file);
  const originalName = String(file.originalname ?? "")
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();
  if (!originalName || originalName.length > 255) {
    throw new HttpError(400, "The original filename must be 1 to 255 characters.");
  }
  const mimeType = file.mimetype === "image/jpg" ? "image/jpeg" : file.mimetype;
  return Document.create({
    ...fields,
    originalName,
    storedName: file.filename,
    storagePath: relativeStoragePath(file.path),
    mimeType,
    size: file.size,
    sha256,
  });
}

async function relocateUploadedFile(file, category) {
  if (!STORAGE_CATEGORIES.has(category)) {
    throw new Error(`Unsupported upload category: ${category}`);
  }
  const destination = path.join(config.uploadRoot, category);
  await fs.mkdir(destination, { recursive: true, mode: 0o700 });
  const target = path.join(destination, file.filename);
  if (path.resolve(file.path) !== path.resolve(target)) {
    await fs.rename(file.path, target);
    file.path = target;
    file.destination = destination;
  }
  return file;
}

function getDocumentFilePath(document) {
  const usesUploadRoot = Boolean(document.storagePath);
  const root = usesUploadRoot ? config.uploadRoot : config.legacyUploadDir;
  const relative = usesUploadRoot ? document.storagePath : document.storedName;
  if (!relative || path.isAbsolute(relative)) {
    throw new HttpError(500, "Stored document path is invalid.");
  }
  if (
    usesUploadRoot &&
    (!STORAGE_CATEGORIES.has(relative.split("/")[0]) ||
      relative.split("/").length !== 2 ||
      path.posix.normalize(relative) !== relative)
  ) {
    throw new HttpError(500, "Stored document path is invalid.");
  }
  if (!usesUploadRoot && path.basename(relative) !== relative) {
    throw new HttpError(500, "Stored document path is invalid.");
  }
  const filePath = path.resolve(root, relative);
  const fromRoot = path.relative(root, filePath);
  if (!fromRoot || fromRoot === ".." || fromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(fromRoot)) {
    throw new HttpError(500, "Stored document path is invalid.");
  }
  return filePath;
}

async function removeUploadedFile(file) {
  if (file?.path) await fs.rm(file.path, { force: true });
}

async function removeDocumentFile(document) {
  if (!document) return;
  await fs.rm(getDocumentFilePath(document), { force: true });
}

async function removeDocumentRecord(document) {
  if (!document) return;
  await removeDocumentFile(document);
  await document.deleteOne();
}

module.exports = {
  createUploadMiddleware,
  singleUpload,
  multipleUpload,
  validateAndHashUpload,
  createDocumentRecord,
  relocateUploadedFile,
  getDocumentFilePath,
  removeUploadedFile,
  removeDocumentFile,
  removeDocumentRecord,
};
