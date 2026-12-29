function publicGalleryPopulateOptions(now = new Date()) {
  return {
    path: "gallery",
    select: "_id title slug",
    match: {
      type: "GALLERY",
      status: "PUBLISHED",
      $or: [
        { publishAt: { $exists: false } },
        { publishAt: null },
        { publishAt: { $lte: now } },
      ],
    },
  };
}

function eventGalleryFields(event) {
  if (!event.gallery) return {};
  const gallery = event.gallery;
  return {
    galleryId: String(gallery._id ?? gallery),
    ...(typeof gallery.title === "string" ? { galleryTitle: gallery.title } : {}),
    ...(typeof gallery.slug === "string" ? { gallerySlug: gallery.slug } : {}),
  };
}

module.exports = { eventGalleryFields, publicGalleryPopulateOptions };
