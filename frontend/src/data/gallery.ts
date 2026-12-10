import { GalleryCategory, GalleryPhoto } from "@/types";

export const galleryCategories: Array<"All" | GalleryCategory> = [
  "All",
  "Association Meetings",
  "Workshops & Awareness Programs",
  "Hostel & PG Facilities",
  "Member & Community Activities",
];

export const galleryPhotos: GalleryPhoto[] = [
  {
    id: "gal-1",
    title: "Association General & Leadership Gathering",
    caption:
      "TNHOA members and office bearers convening to strengthen collective representation across Tamil Nadu.",
    category: "Association Meetings",
    image: "/images/post4.jpeg",
    aspect: "landscape",
  },
  {
    id: "gal-2",
    title: "Executive & Zonal Committee Meeting",
    caption:
      "Committee deliberations on licensing support, local body coordination, and owner welfare initiatives.",
    category: "Association Meetings",
    image: "/images/post1.jpeg",
    aspect: "portrait",
  },
  {
    id: "gal-3",
    title: "Safety & Awareness Training Program",
    caption:
      "Workshops and awareness programs promoting safety, hygiene, and statutory compliance standards.",
    category: "Workshops & Awareness Programs",
    image: "/images/post2.jpeg",
    aspect: "landscape",
  },
  {
    id: "gal-4",
    title: "Member & Community Coordination Session",
    caption:
      "Building mutual support and unity among hostel and PG owners operating across Chennai and neighboring districts.",
    category: "Member & Community Activities",
    image: "/images/post3.jpeg",
    aspect: "square",
  },
  {
    id: "gal-5",
    title: "Statewide Association Showcase",
    caption:
      "Representing IT hostels and PG accommodations catering to Tamil Nadu's technology and working workforce.",
    category: "Hostel & PG Facilities",
    image: "/images/tn-3.png",
    aspect: "landscape",
  },
  {
    id: "gal-6",
    title: "Executive Leadership Engagement",
    caption:
      "State President A. Seetharaman and leadership guiding association initiatives and member welfare.",
    category: "Association Meetings",
    image: "/images/Seetharaman.png",
    aspect: "portrait",
  },

  {
    id: "gal-7",
    title: "Hostel & PG Standards Highlight",
    caption:
      "Advancing safe, transparent, and well-regulated hostel and PG living environments across IT corridors.",
    category: "Hostel & PG Facilities",
    image: "/images/tem1.png",
    aspect: "landscape",
  },
  {
    id: "gal-8",
    title: "Community Outreach & Member Support",
    caption:
      "Collaborative welfare activities supporting hostel owners and local community engagement.",
    category: "Member & Community Activities",
    image: "/images/donat_image.png",
    aspect: "square",
  },
];
