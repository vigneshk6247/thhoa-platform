const OWNED_HOSTEL_ROLES = new Set(["MEMBER", "AREA_ADMIN", "ADMIN"]);
const DIRECT_HOSTEL_ADMIN_ROLES = new Set(["ADMIN", "SUPER_ADMIN"]);

function idOf(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") {
    return String(value._id ?? value.id ?? value);
  }
  return String(value);
}

function canManageHostel(user, hostel) {
  if (!user || !hostel) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (!OWNED_HOSTEL_ROLES.has(user.role)) return false;
  return idOf(hostel.owner) === idOf(user._id ?? user.id);
}

function isDirectHostelAdmin(role) {
  return DIRECT_HOSTEL_ADMIN_ROLES.has(role);
}

module.exports = { canManageHostel, isDirectHostelAdmin };
