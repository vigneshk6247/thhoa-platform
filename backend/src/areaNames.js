function normalizeAreaName(name) {
  return String(name ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function hasAreaNameConflict(name, existingAreas, excludedAreaId) {
  const nameKey = normalizeAreaName(name);
  return existingAreas.some((area) =>
    String(area._id ?? area.id ?? "") !== String(excludedAreaId ?? "") &&
    normalizeAreaName(area.name) === nameKey
  );
}

module.exports = { hasAreaNameConflict, normalizeAreaName };
