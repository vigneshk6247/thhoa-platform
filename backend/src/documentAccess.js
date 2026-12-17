function sameId(left, right) {
  if (!left || !right) return false;
  return String(left._id ?? left.id ?? left) === String(right._id ?? right.id ?? right);
}

function canAccessPrivateDocument(user, document, context = {}) {
  if (!user || !document) return false;
  if (["SUPER_ADMIN", "ADMIN"].includes(user.role)) return true;
  if (sameId(user._id ?? user.id, document.owner)) return true;
  if (user.role !== "AREA_ADMIN") return false;

  const assignedAreas = new Set((user.assignedAreas ?? []).map(String));
  const scopes = [
    context.application?.area,
    context.hostel?.area,
    context.areaDocument?.area,
  ].filter(Boolean);
  return scopes.some((area) => assignedAreas.has(String(area)));
}

module.exports = { canAccessPrivateDocument };
