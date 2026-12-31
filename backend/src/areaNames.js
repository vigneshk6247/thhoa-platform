function normalizeAreaName(name) {
  return String(name ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function hasAreaNameConflict(name, district, existingAreas, excludedAreaId) {
  const nameKey = normalizeAreaName(name);
  const districtKey = normalizeAreaName(district);
  return existingAreas.some((area) =>
    String(area._id ?? area.id ?? "") !== String(excludedAreaId ?? "") &&
    normalizeAreaName(area.district) === districtKey &&
    normalizeAreaName(area.name) === nameKey
  );
}

module.exports = {
  hasAreaNameConflict,
  normalizeAreaName,
};
