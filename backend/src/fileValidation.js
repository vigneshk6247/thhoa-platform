const path = require("node:path");

const MIME_EXTENSIONS = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/jpg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

function hasMatchingFileExtension(file) {
  const allowedExtensions = MIME_EXTENSIONS[file.mimetype];
  if (!allowedExtensions) return false;
  const originalName = String(file.originalname ?? "").replace(/\\/g, "/");
  const extension = path.posix.extname(originalName).toLowerCase();
  return allowedExtensions.includes(extension);
}

function matchesDeclaredFileType(file, buffer) {
  if (!hasMatchingFileExtension(file)) return false;
  if (file.mimetype === "application/pdf") {
    return buffer.subarray(0, 5).toString() === "%PDF-";
  }
  if (file.mimetype === "image/jpeg" || file.mimetype === "image/jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8;
  }
  if (file.mimetype === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (file.mimetype === "image/webp") {
    return buffer.subarray(0, 4).toString() === "RIFF" &&
      buffer.subarray(8, 12).toString() === "WEBP";
  }
  return false;
}

module.exports = { hasMatchingFileExtension, matchesDeclaredFileType };
