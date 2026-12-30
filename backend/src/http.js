const { z } = require("zod");
const { AuditLog } = require("./models");

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, "Validation failed.", result.error.flatten());
  }
  return result.data;
}

function audit(req, action, targetType, targetId, details) {
  return AuditLog.create({
    actor: req.user?._id,
    action,
    targetType,
    targetId: targetId ? String(targetId) : undefined,
    details,
    ip: req.ip,
  });
}

function pagination(query) {
  const requestedPage = Number.parseInt(query.page || "1", 10);
  const requestedLimit = Number.parseInt(query.limit || "20", 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? requestedPage
    : 1;
  const limit = Number.isSafeInteger(requestedLimit)
    ? Math.min(100, Math.max(1, requestedLimit))
    : 20;
  return { page, limit, skip: (page - 1) * limit };
}

function pageResult(items, total, page, limit) {
  return { items, page, limit, total, pages: Math.ceil(total / limit) };
}

module.exports = { HttpError, asyncHandler, parse, audit, pagination, pageResult };
