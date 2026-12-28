const { Area } = require("./models");

function buildUserProfile(user, statewideAreas = []) {
  const assignedAreas = user.assignedAreas ?? [];
  let scope;

  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") {
    scope = { type: "STATEWIDE", areas: statewideAreas };
  } else if (user.role === "AREA_ADMIN") {
    scope = { type: "AREA", areas: assignedAreas };
  } else {
    scope = { type: "PERSONAL", areas: [] };
  }

  return {
    id: user.id,
    email: user.email,
    ownerName: user.ownerName,
    phone: user.phone,
    role: user.role,
    registeredArea: user.registeredArea,
    designation: user.designation,
    memberIdNumber: user.memberIdNumber,
    createdAt: user.createdAt?.toISOString?.(),
    profilePhotoUrl: user.profilePhotoDocument
      ? `/me/profile-photo?v=${encodeURIComponent(String(user.profilePhotoDocument))}`
      : undefined,
    assignedAreas,
    scope,
  };
}

async function getUserProfile(user) {
  const statewideAreas = ["SUPER_ADMIN", "ADMIN"].includes(user.role)
    ? await Area.find({ active: true }).distinct("name")
    : [];
  statewideAreas.sort((left, right) => left.localeCompare(right));
  return buildUserProfile(user, statewideAreas);
}

module.exports = { buildUserProfile, getUserProfile };
