"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, ChevronUp, Eye, ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { usePortal } from "@/components/providers/PortalProvider";
import { apiDownload, apiRequest } from "@/services/api-client";
import { AdminShell } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { PaginationControls } from "@/components/shared/PaginationControls";

type ContentType = "NEWS" | "EVENT" | "GALLERY";
type ContentStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

interface ContentItem {
  id: string;
  _id?: string;
  slug?: string;
  title: string;
  type: ContentType;
  status: ContentStatus;
  publishAt?: string;
  data: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  showOnHomepage?: boolean;
}

interface GalleryImage {
  key: string;
  documentId?: string;
  file?: File;
  previewUrl?: string;
}

interface GalleryOption {
  id: string;
  title: string;
  status: ContentStatus;
}

const MAX_GALLERY_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_GALLERY_IMAGE_DIMENSION = 2560;

async function optimizeGalleryImage(file: File): Promise<File> {
  if (file.size < 2 * 1024 * 1024 || typeof createImageBitmap !== "function") return file;

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_GALLERY_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.type === "image/webp") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const optimized = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", 0.94);
    });
    if (!optimized || optimized.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([optimized], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}

const TYPE_LABELS: Record<ContentType, string> = {
  NEWS: "News",
  EVENT: "Events",
  GALLERY: "Gallery",
};

const EMPTY_DATA: Record<ContentType, Record<string, unknown>> = {
  NEWS: {
    slug: "",
    excerpt: "",
    category: "Policy & Licensing",
    publishedLabel: "",
    publishedISO: "",
    readingTime: "3 min read",
    featured: false,
    isSampleContent: false,
    author: "TNHOA Executive Committee",
    content: "",
    keyTakeaways: "",
  },
  EVENT: {
    slug: "",
    category: "Workshop & Compliance",
    eventStatus: "DATES_TBA",
    eventDate: "",
    dateLabel: "",
    startTime: "",
    endTime: "",
    timeLabel: "",
    location: "",
    description: "",
    agenda: "",
    coverDocumentId: "",
    galleryId: "",
  },
  GALLERY: {
    caption: "",
    category: "Association Meetings",
    aspect: "landscape",
  },
};

function cloneData(type: ContentType, data: Record<string, unknown> = {}) {
  const merged = { ...EMPTY_DATA[type], ...data };
  if (type === "NEWS") {
    merged.content = Array.isArray(data.content) ? data.content.join("\n") : (data.content ?? "");
    merged.keyTakeaways = Array.isArray(data.keyTakeaways) ? data.keyTakeaways.join("\n") : (data.keyTakeaways ?? "");
  }
  return merged;
}

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 180);
}

function formatTime(value: string) {
  if (!value) return "";
  const [hoursText, minutes = "00"] = value.split(":");
  const hours = Number(hoursText);
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? "PM" : "AM"}`;
}

function documentId(data: Record<string, unknown>, type: ContentType) {
  if (type === "GALLERY") {
    if (Array.isArray(data.imageDocumentIds)) {
      if (typeof data.primaryImageDocumentId === "string" &&
        data.imageDocumentIds.includes(data.primaryImageDocumentId)) {
        return data.primaryImageDocumentId;
      }
      const index = typeof data.primaryImageIndex === "number" ? data.primaryImageIndex : 0;
      if (typeof data.imageDocumentIds[index] === "string") return data.imageDocumentIds[index];
    }
    return typeof data.imageDocumentId === "string" ? data.imageDocumentId : "";
  }
  if (typeof data.coverDocumentId === "string") return data.coverDocumentId;
  return typeof data.coverImageDocumentId === "string" ? data.coverImageDocumentId : "";
}

function galleryImageDocumentIds(data: Record<string, unknown> = {}) {
  if (Array.isArray(data.imageDocumentIds)) {
    return data.imageDocumentIds.filter((id): id is string => typeof id === "string");
  }
  return typeof data.imageDocumentId === "string" ? [data.imageDocumentId] : [];
}

function AdminContentImage({ path, alt, className }: { path: string; alt: string; className: string }) {
  const [image, setImage] = useState<{ path: string; url: string; error?: string }>({ path: "", url: "" });

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    void apiDownload(path).then((blob) => {
      const nextUrl = URL.createObjectURL(blob);
      if (active) {
        objectUrl = nextUrl;
        setImage({ path, url: nextUrl });
      } else {
        URL.revokeObjectURL(nextUrl);
      }
    }).catch((error: unknown) => {
      if (active) {
        setImage({
          path,
          url: "",
          error: error instanceof Error ? error.message : "Image could not be loaded.",
        });
      }
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  const imageUrl = image.path === path ? image.url : "";
  const loadError = image.path === path ? image.error : "";
  if (loadError || !imageUrl) {
    return (
      <div role="img" aria-label={alt} className={`flex items-center justify-center bg-[#F4F2ED] p-3 text-center text-xs text-[#687586] ${className}`}>
        {loadError ? "Image unavailable" : "Loading image..."}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={imageUrl} alt={alt} className={className} />;
}

export function ContentManagementWorkspace() {
  const { activeAdmin } = usePortal();
  const canManage = activeAdmin?.role === "SUPER_ADMIN" || activeAdmin?.role === "ADMIN";
  const [activeType, setActiveType] = useState<ContentType>("NEWS");
  const [items, setItems] = useState<ContentItem[]>([]);
  const [galleryOptions, setGalleryOptions] = useState<GalleryOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [viewItem, setViewItem] = useState<ContentItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ContentItem | null>(null);
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState<ContentStatus>("DRAFT");
  const [publishAt, setPublishAt] = useState("");
  const [data, setData] = useState<Record<string, unknown>>(cloneData("NEWS"));
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const galleryPreviewUrlsRef = useRef(new Set<string>());
  const [previewUrl, setPreviewUrl] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ContentStatus>("ALL");
  const [sort, setSort] = useState("updated");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ total: 0, published: 0, draft: 0, archived: 0 });
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryDraft, setCategoryDraft] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [primaryImageKey, setPrimaryImageKey] = useState("");
  const [gallerySearch, setGallerySearch] = useState("");
  const [showOnHomepage, setShowOnHomepage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [galleryProcessing, setGalleryProcessing] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
        sort,
      });
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (activeType === "EVENT") {
        const response = await apiRequest<{
          items: Array<{
            id: string;
            slug: string;
            title: string;
            category: string;
            publicationStatus: ContentStatus;
            eventStatus: string;
            eventDate?: string;
            dateLabel?: string;
            startTime?: string;
            endTime?: string;
            timeLabel?: string;
            location?: string;
            description?: string;
            agenda?: string[];
            coverDocumentId?: string;
            galleryId?: string;
            galleryTitle?: string;
            publishAt?: string;
            showOnHomepage?: boolean;
          }>;
          total: number;
          counts: { total: number; published: number; draft: number; archived: number };
        }>(`/events/admin?${params.toString()}`);
        setItems(response.items.map((item, index) => ({
          id: String(item.id || `event-${index}`),
          slug: item.slug,
          title: item.title,
          type: "EVENT",
          status: item.publicationStatus || "DRAFT",
          publishAt: item.publishAt,
          data: {
            category: item.category,
            eventStatus: item.eventStatus,
            eventDate: typeof item.eventDate === "string" ? item.eventDate.slice(0, 10) : "",
            dateLabel: item.dateLabel,
            startTime: item.startTime,
            endTime: item.endTime,
            timeLabel: item.timeLabel,
            location: item.location,
            description: item.description,
            agenda: Array.isArray(item.agenda) ? (item.agenda as string[]).join("\n") : "",
            coverDocumentId: item.coverDocumentId,
            galleryId: item.galleryId ?? "",
            galleryTitle: item.galleryTitle ?? "",
            showOnHomepage: Boolean(item.showOnHomepage),
          },
          showOnHomepage: Boolean(item.showOnHomepage),
        })));
        setTotal(response.total);
        setCounts(response.counts);
      } else {
        setGalleryOptions([]);
        const response = await apiRequest<{
          items: ContentItem[];
          total: number;
          counts: { total: number; published: number; draft: number; archived: number };
        }>(`/admin/content/type/${activeType}?${params.toString()}`);
        setItems(
          response.items.map((item, index) => ({
            ...item,
            id: String(
              item.id ||
              item._id ||
              `content-${item.type}-${item.slug || item.title}-${index}`
            ),
          }))
        );
        setTotal(response.total);
        setCounts(response.counts);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load content.");
    } finally {
      setLoading(false);
    }
  }, [activeType, page, pageSize, debouncedSearch, statusFilter, sort]);

  useEffect(() => {
    if (!canManage) return;
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [canManage, refresh]);

  useEffect(() => {
    if (!canManage) return;
    void apiRequest<{ items: Array<{ name: string }> }>(`/admin/categories?type=${activeType}`)
      .then((response) => setCategories(response.items.map((item) => item.name)))
      .catch((error: unknown) => {
        setCategories([]);
        toast.error(error instanceof Error ? error.message : "Could not load content categories.");
      });
  }, [canManage, activeType]);

  useEffect(() => {
    if (!canManage || activeType !== "EVENT") return;
    let active = true;
    void apiRequest<{ items: GalleryOption[] }>("/admin/content/type/GALLERY")
      .then((response) => {
        if (active) {
          setGalleryOptions(response.items.map((item) => ({
            id: String(item.id),
            title: item.title,
            status: item.status,
          })));
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setGalleryOptions([]);
          toast.error(error instanceof Error ? error.message : "Could not load gallery entries.");
        }
      });
    return () => {
      active = false;
    };
  }, [canManage, activeType]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => () => {
    galleryPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    galleryPreviewUrlsRef.current.clear();
  }, []);

  const releaseGalleryPreviewUrl = (url: string) => {
    if (galleryPreviewUrlsRef.current.delete(url)) URL.revokeObjectURL(url);
  };

  const clearGalleryPreviews = () => {
    galleryPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    galleryPreviewUrlsRef.current.clear();
  };

  const makeGalleryImage = (file: File): GalleryImage => {
    const previewUrl = URL.createObjectURL(file);
    galleryPreviewUrlsRef.current.add(previewUrl);
    return { key: previewUrl, file, previewUrl };
  };

  const openCreate = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    clearGalleryPreviews();
    setEditing(null);
    setTitle("");
    setSlug("");
    setStatus("DRAFT");
    setPublishAt("");
    setData(cloneData(activeType));
    setGallerySearch("");
    setSelectedFile(null);
    setGalleryImages([]);
    setPrimaryImageKey("");
    setFieldErrors({});
    setCategoryDraft("");
    setCategoryError("");
    setShowOnHomepage(false);
    setPreviewUrl("");
    setEditorOpen(true);
  };

  const openEdit = (item: ContentItem) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    clearGalleryPreviews();
    setEditing(item);
    setTitle(item.title);
    setSlug(item.slug ?? "");
    setStatus(item.status);
    setPublishAt(item.publishAt ? item.publishAt.slice(0, 16) : "");
    setData(cloneData(item.type, item.data));
    setGallerySearch("");
    setSelectedFile(null);
    const imageIds = item.type === "GALLERY" ? galleryImageDocumentIds(item.data) : [];
    const images = imageIds.map((documentId, index) => ({
      key: `${documentId}-${index}`,
      documentId,
    }));
    setGalleryImages(images);
    const selectedPrimaryId = typeof item.data.primaryImageDocumentId === "string" &&
      imageIds.includes(item.data.primaryImageDocumentId)
      ? item.data.primaryImageDocumentId
      : imageIds[typeof item.data.primaryImageIndex === "number" ? item.data.primaryImageIndex : 0];
    setPrimaryImageKey(images.find((image) => image.documentId === selectedPrimaryId)?.key ?? images[0]?.key ?? "");
    setFieldErrors({});
    setCategoryDraft("");
    setCategoryError("");
    setShowOnHomepage(Boolean(item.showOnHomepage));
    setPreviewUrl("");
    setEditorOpen(true);
  };

  const closeEditor = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    clearGalleryPreviews();
    setPreviewUrl("");
    setGalleryImages([]);
    setSelectedFile(null);
    setEditorOpen(false);
  };

  const addGalleryImages = async (files: File[]) => {
    if (files.length === 0) return;
    if (galleryImages.length + files.length > 10) {
      const message = "A gallery post can contain up to 10 images.";
      setFieldErrors((previous) => ({ ...previous, images: message }));
      toast.error(message);
      return;
    }
    const oversizedFiles = files.filter((file) => file.size > MAX_GALLERY_IMAGE_BYTES);
    if (oversizedFiles.length) {
      const names = oversizedFiles.map((file) => file.name).join(", ");
      const message = `${names} ${oversizedFiles.length === 1 ? "exceeds" : "exceed"} the 15 MB per-image limit.`;
      setFieldErrors((previous) => ({ ...previous, images: message }));
      toast.error(message);
      return;
    }

    setGalleryProcessing(true);
    try {
      const optimizedFiles = await Promise.all(files.map(optimizeGalleryImage));
      const newImages = optimizedFiles.map(makeGalleryImage);
      setGalleryImages((previous) => [...previous, ...newImages]);
      setPrimaryImageKey((current) => current || newImages[0]?.key || "");
      setFieldErrors((previous) => ({ ...previous, images: "" }));
    } catch (error) {
      const message = error instanceof Error ? `Could not read a selected image: ${error.message}` : "Could not read a selected image.";
      setFieldErrors((previous) => ({ ...previous, images: message }));
      toast.error(message);
    } finally {
      setGalleryProcessing(false);
    }
  };

  const removeGalleryImage = (index: number) => {
    const removed = galleryImages[index];
    if (removed?.previewUrl) releaseGalleryPreviewUrl(removed.previewUrl);
    const remaining = galleryImages.filter((_, currentIndex) => currentIndex !== index);
    setGalleryImages(remaining);
    setPrimaryImageKey((current) => current === removed?.key ? remaining[0]?.key ?? "" : current);
  };

  const replaceGalleryImage = async (index: number, file: File | undefined) => {
    if (!file) return;
    const previous = galleryImages[index];
    if (!previous) return;
    if (file.size > MAX_GALLERY_IMAGE_BYTES) {
      const message = `${file.name} exceeds the 15 MB per-image limit.`;
      setFieldErrors((current) => ({ ...current, images: message }));
      toast.error(message);
      return;
    }
    setGalleryProcessing(true);
    try {
      const replacement = makeGalleryImage(await optimizeGalleryImage(file));
      if (previous.previewUrl) releaseGalleryPreviewUrl(previous.previewUrl);
      setGalleryImages((current) => current.map((image, imageIndex) => imageIndex === index ? replacement : image));
      setPrimaryImageKey((current) => current === previous.key ? replacement.key : current);
      setFieldErrors((current) => ({ ...current, images: "" }));
    } catch (error) {
      const message = error instanceof Error ? `Could not read ${file.name}: ${error.message}` : `Could not read ${file.name}.`;
      setFieldErrors((current) => ({ ...current, images: message }));
      toast.error(message);
    } finally {
      setGalleryProcessing(false);
    }
  };

  const moveGalleryImage = (index: number, offset: -1 | 1) => {
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= galleryImages.length) return;
    setGalleryImages((previous) => {
      const next = [...previous];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const setField = (key: string, value: unknown) => {
    setData((previous) => ({ ...previous, [key]: value }));
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const lines = (key: string) =>
    typeof data[key] === "string" ? (data[key] as string) : "";

  const categoryOptions = Array.from(new Set([...categories, String(data.category ?? "")].filter(Boolean)));

  const fieldClass = (key: string, className = "") =>
    `${className} ${fieldErrors[key] ? "border-red-500 focus-visible:ring-red-500" : ""}`.trim();

  const fieldError = (key: string) => fieldErrors[key]
    ? <span className="mt-1 block text-xs font-medium text-red-600" role="alert">{fieldErrors[key]}</span>
    : null;

  const addCategory = async () => {
    const name = categoryDraft.trim();
    if (!name) {
      setCategoryError("Enter a category name.");
      return;
    }
    try {
      const response = await apiRequest<{ item: { name: string } }>("/admin/categories", {
        method: "POST",
        body: JSON.stringify({ name, type: activeType }),
      });
      setCategories((previous) => Array.from(new Set([...previous, response.item.name])).sort());
      setField("category", response.item.name);
      setCategoryDraft("");
      setCategoryError("");
      toast.success(`${TYPE_LABELS[activeType]} category added.`);
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : "Could not add category.");
    }
  };

  const save = async () => {
    const errors: Record<string, string> = {};
    if (!title.trim()) errors.title = "Title is required.";
    if (!slug.trim()) errors.slug = "URL slug is required.";
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) errors.slug = "Use lowercase letters, numbers, and hyphens only.";
    if (!publishAt || Number.isNaN(new Date(publishAt).getTime())) errors.publishAt = "A valid publish date and time are required.";
    if (!String(data.category ?? "").trim()) errors.category = "Choose a category.";
    const hasImage = activeType === "GALLERY"
      ? galleryImages.length > 0
      : Boolean(selectedFile || documentId(editing?.data ?? {}, activeType));
    if (!hasImage) errors.images = activeType === "GALLERY" ? "Select at least one gallery image." : "Choose a cover image.";
    if (activeType === "NEWS") {
      if (!lines("excerpt").trim()) errors.excerpt = "Excerpt is required.";
      if (!lines("readingTime").trim()) errors.readingTime = "Reading time is required.";
      if (!lines("publishedLabel").trim()) errors.publishedLabel = "Published label is required.";
      if (!lines("publishedISO").trim()) errors.publishedISO = "Published date is required.";
      if (!lines("author").trim()) errors.author = "Author is required.";
      if (!lines("content").trim()) errors.content = "Add at least one article paragraph.";
    }
    if (activeType === "EVENT") {
      const datesTBA = String(data.eventStatus) === "DATES_TBA";
      if (!datesTBA && !lines("eventDate")) errors.eventDate = "Event date is required.";
      if (!datesTBA && !lines("startTime")) errors.startTime = "Start time is required.";
      if (!datesTBA && !lines("endTime")) errors.endTime = "End time is required.";
      if (!lines("location").trim()) errors.location = "Location is required.";
      if (!lines("description").trim()) errors.description = "Description is required.";
      if (!lines("agenda").trim()) errors.agenda = "Add at least one agenda item.";
    }
    if (activeType === "GALLERY") {
      if (!lines("caption").trim()) errors.caption = "Caption is required.";
      if (galleryImages.length > 10) errors.images = "A gallery post can contain up to 10 images.";
      if (galleryImages.some((image) => image.file && image.file.size > MAX_GALLERY_IMAGE_BYTES)) {
        errors.images = "Each gallery image must be 15 MB or smaller.";
      }
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error(Object.values(errors)[0]);
      return;
    }
    const uploadedGalleryDocumentIds: string[] = [];
    let orderedGalleryDocumentIds: string[] = [];
    let contentSaved = false;
    setSaving(true);
    try {
      let nextData: Record<string, unknown> = {
        ...data,
        slug: slug.trim() || undefined,
      };
      if (selectedFile && activeType !== "GALLERY") {
        const form = new FormData();
        form.append("file", selectedFile);
        const upload = await apiRequest<{ documentId: string }>(activeType === "EVENT" ? "/events/upload" : "/admin/content/upload", {
          method: "POST",
          body: form,
        });
        if (activeType === "EVENT") nextData = { ...nextData, coverDocumentId: upload.documentId };
        else nextData = { ...nextData, coverImageDocumentId: upload.documentId };
      }
      if (activeType === "GALLERY") {
        const newGalleryImages = galleryImages.filter(
          (image): image is GalleryImage & { file: File } => Boolean(image.file)
        );
        if (newGalleryImages.length > 0) {
          const form = new FormData();
          newGalleryImages.forEach((image) => form.append("files", image.file, image.file.name));
          const upload = await apiRequest<{ documentIds: string[] }>("/admin/content/uploads", {
            method: "POST",
            body: form,
          });
          uploadedGalleryDocumentIds.push(...upload.documentIds);
        }
        let nextUploadedIndex = 0;
        orderedGalleryDocumentIds = galleryImages.map((image) => {
          if (image.documentId) return image.documentId;
          const documentId = uploadedGalleryDocumentIds[nextUploadedIndex];
          nextUploadedIndex += 1;
          if (!documentId) throw new Error("A selected gallery image was not uploaded.");
          return documentId;
        });
        if (nextUploadedIndex !== uploadedGalleryDocumentIds.length) {
          throw new Error("The uploaded gallery images could not be matched to the selection.");
        }
        nextData = { ...nextData, imageDocumentIds: orderedGalleryDocumentIds };
      }

      if (activeType === "NEWS") {
        nextData = {
          ...nextData,
          content: lines("content").split("\n").map((line) => line.trim()).filter(Boolean),
          keyTakeaways: lines("keyTakeaways").split("\n").map((line) => line.trim()).filter(Boolean),
        };
      }
      if (activeType === "GALLERY") {
        const selectedPrimaryIndex = galleryImages.findIndex((image) => image.key === primaryImageKey);
        const primaryIndex = Math.max(0, selectedPrimaryIndex);
        nextData = {
          ...nextData,
          imageDocumentIds: orderedGalleryDocumentIds,
          primaryImageIndex: primaryIndex,
          primaryImageDocumentId: orderedGalleryDocumentIds[primaryIndex],
        };
        delete nextData.galleryDate;
        delete nextData.galleryStartTime;
        delete nextData.galleryEndTime;
        delete nextData.dateLabel;
        delete nextData.timeLabel;
      }
      if (activeType === "EVENT") {
        const eventPayload = {
          title: title.trim(),
          slug: slug.trim(),
          category: String(data.category),
          publicationStatus: status,
          eventStatus: String(data.eventStatus),
          eventDate: String(data.eventStatus) === "DATES_TBA" ? null : (lines("eventDate") ? new Date(lines("eventDate")).toISOString() : null),
          dateLabel: undefined,
          startTime: String(data.eventStatus) === "DATES_TBA" ? undefined : (lines("startTime") || undefined),
          endTime: String(data.eventStatus) === "DATES_TBA" ? undefined : (lines("endTime") || undefined),
          timeLabel: String(data.eventStatus) === "DATES_TBA" ? "Schedule TBA" : `${formatTime(lines("startTime"))} – ${formatTime(lines("endTime"))}`,
          location: lines("location") || undefined,
          description: lines("description") || undefined,
          agenda: lines("agenda").split("\n").map((line) => line.trim()).filter(Boolean),
          coverDocumentId: typeof nextData.coverDocumentId === "string" ? nextData.coverDocumentId : undefined,
          galleryId: String(data.galleryId ?? "") || null,
          publishAt: publishAt ? new Date(publishAt).toISOString() : null,
          showOnHomepage,
        };
        if (editing) {
          await apiRequest(`/events/${editing.id}`, { method: "PATCH", body: JSON.stringify(eventPayload) });
        } else {
          await apiRequest("/events", { method: "POST", body: JSON.stringify(eventPayload) });
        }
        contentSaved = true;
        toast.success(`${TYPE_LABELS[activeType]} ${editing ? "updated" : "created"}.`);
        closeEditor();
        await refresh();
        return;
      }

      const payload = {
        type: activeType,
        slug: slug.trim() || undefined,
        title: title.trim(),
        status,
        publishAt: publishAt ? new Date(publishAt).toISOString() : undefined,
        showOnHomepage,
        data: nextData,
      };
      if (editing) {
        await apiRequest(`/admin/content/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        contentSaved = true;
        toast.success(`${TYPE_LABELS[activeType]} updated.`);
      } else {
        await apiRequest("/admin/content", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        contentSaved = true;
        toast.success(`${TYPE_LABELS[activeType]} created.`);
      }
      closeEditor();
      await refresh();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Could not save content.";
      const cleanupErrors: string[] = [];
      if (!contentSaved) {
        for (const documentId of uploadedGalleryDocumentIds) {
          try {
            await apiRequest(`/admin/content/upload/${encodeURIComponent(documentId)}`, { method: "DELETE" });
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError instanceof Error ? cleanupError.message : "An uploaded image could not be cleaned up.");
          }
        }
      }
      toast.error(cleanupErrors.length
        ? `${errorMessage} ${cleanupErrors.length} unused gallery image upload(s) could not be cleaned up: ${cleanupErrors[0]}`
        : errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteItem) return;
    try {
      await apiRequest(
        deleteItem.type === "EVENT"
          ? `/events/${deleteItem.id}`
          : `/admin/content/${deleteItem.id}`,
        { method: "DELETE" }
      );
      toast.success("Content deleted.");
      setDeleteItem(null);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete content.");
    }
  };

  const existingPreview = editing
    ? (() => {
        const id = documentId(editing.data, editing.type);
        return id
          ? (editing.type === "EVENT"
              ? `/events/admin/cover/${encodeURIComponent(id)}`
              : `/admin/content-media/${encodeURIComponent(id)}`)
          : "";
      })()
    : "";
  const visibleItems = items;
  const selectedGalleryId = String(data.galleryId ?? "");
  const filteredGalleryOptions = galleryOptions.filter((gallery) =>
    gallery.title.toLowerCase().includes(gallerySearch.trim().toLowerCase())
  );

  if (!canManage) {
    return (
      <AdminShell requiredRole={["SUPER_ADMIN", "ADMIN"]} title="Content Management" subtitle="Manage public news, meetings, and gallery content.">
        <div className="rounded-3xl border border-amber-200 bg-white p-8 text-center text-sm text-[#687586]">
          Content management is restricted to authorized administrators.
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      requiredRole={["SUPER_ADMIN", "ADMIN"]}
      title="News, Meetings & Gallery"
      subtitle="Add, edit, publish, archive, view, and delete public association content."
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#687586]">Total</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">{counts.total}</p>
          </div>
          <div className="rounded-2xl border border-[#147D78]/20 bg-[#147D78]/5 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#147D78]">Published</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">{counts.published}</p>
          </div>
          <div className="rounded-2xl border border-[#D6A94F]/30 bg-[#D6A94F]/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#936c1f]">Draft</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-[#101E32]">{counts.draft}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E5E7EB] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TYPE_LABELS) as ContentType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setActiveType(type);
                  setPage(1);
                  if (type !== "EVENT") setGalleryOptions([]);
                }}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  activeType === type
                    ? "bg-[#101E32] text-white"
                    : "bg-[#F4F2ED] text-[#687586] hover:text-[#101E32]"
                }`}
              >
                {TYPE_LABELS[type]}
              </button>
            ))}
          </div>
          <Button type="button" variant="gold" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Add {TYPE_LABELS[activeType]}</span>
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={`Search ${TYPE_LABELS[activeType].toLowerCase()}...`}
              aria-label="Search content"
            />
          </div>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            aria-label="Sort content"
            className="h-10 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#172B43]"
          >
            {activeType === "EVENT" ? (
              <>
                <option value="updated">Recently updated</option>
                <option value="date">Event date</option>
                <option value="title">Title A–Z</option>
              </>
            ) : (
              <>
                <option value="updated">Recently updated</option>
                <option value="newest">Newest published</option>
                <option value="title">Title A–Z</option>
              </>
            )}
          </select>
          <div className="flex flex-wrap gap-2">
            {(["ALL", "PUBLISHED", "DRAFT", "ARCHIVED"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                  statusFilter === filter
                    ? "bg-[#147D78] text-white"
                    : "bg-[#F4F2ED] text-[#687586]"
                }`}
              >
                {filter === "ALL" ? "All" : filter}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#687586]">
            Loading content...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E5E7EB] bg-white p-10 text-center">
            <p className="font-heading text-lg font-extrabold text-[#101E32]">No {TYPE_LABELS[activeType]} content yet</p>
            <p className="mt-1 text-xs text-[#687586]">Create the first published or draft entry.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleItems.map((item, index) => (
              <article
                key={item.id || item._id || `${item.type}-${item.slug || item.title}-${index}`}
                className="min-w-0 overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm"
              >
                {documentId(item.data, item.type) && (
                  <div className="relative h-52 w-full bg-[#F4F2ED]">
                    <AdminContentImage
                      path={item.type === "EVENT"
                        ? `/events/admin/cover/${encodeURIComponent(documentId(item.data, item.type))}`
                        : `/admin/content-media/${encodeURIComponent(documentId(item.data, item.type))}`}
                      alt={item.title}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-heading text-lg font-extrabold text-[#101E32]">{item.title}</p>
                      {item.slug && <p className="mt-1 break-all text-[11px] text-[#687586]">/{item.slug}</p>}
                    </div>
                    <Badge variant={item.status === "PUBLISHED" ? "teal" : item.status === "ARCHIVED" ? "muted" : "gold"}>
                      {item.status}
                    </Badge>
                  </div>
                  {typeof item.data.description === "string" && item.data.description && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#687586]">{item.data.description}</p>
                  )}
                  {typeof item.data.excerpt === "string" && item.data.excerpt && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#687586]">{item.data.excerpt}</p>
                  )}
                  {typeof item.data.caption === "string" && item.data.caption && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#687586]">{item.data.caption}</p>
                  )}
                  <dl className="mt-4 grid grid-cols-1 gap-2 rounded-2xl bg-[#F4F2ED]/70 p-3 text-xs sm:grid-cols-2">
                    {typeof item.data.category === "string" && (
                      <div><dt className="font-bold uppercase text-[#687586]">Category</dt><dd className="mt-0.5 break-words text-[#101E32]">{item.data.category}</dd></div>
                    )}
                    {item.type === "EVENT" && typeof item.data.eventStatus === "string" && (
                      <div><dt className="font-bold uppercase text-[#687586]">Event Status</dt><dd className="mt-0.5 break-words text-[#101E32]">{item.data.eventStatus}</dd></div>
                    )}
                    {item.type !== "GALLERY" && typeof item.data.dateLabel === "string" && item.data.dateLabel && (
                      <div><dt className="font-bold uppercase text-[#687586]">Date</dt><dd className="mt-0.5 break-words text-[#101E32]">{item.data.dateLabel}</dd></div>
                    )}
                    {item.type !== "GALLERY" && typeof item.data.timeLabel === "string" && item.data.timeLabel && (
                      <div><dt className="font-bold uppercase text-[#687586]">Time</dt><dd className="mt-0.5 break-words text-[#101E32]">{item.data.timeLabel}</dd></div>
                    )}
                    {typeof item.data.location === "string" && item.data.location && (
                      <div className="sm:col-span-2"><dt className="font-bold uppercase text-[#687586]">Location</dt><dd className="mt-0.5 break-words text-[#101E32]">{item.data.location}</dd></div>
                    )}
                    {item.publishAt && (
                      <div className="sm:col-span-2"><dt className="font-bold uppercase text-[#687586]">Publish Date</dt><dd className="mt-0.5 break-words text-[#101E32]">{new Date(item.publishAt).toLocaleString("en-IN")}</dd></div>
                    )}
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setViewItem(item)}>
                      <Eye className="h-3.5 w-3.5" /> <span>View</span>
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" /> <span>Edit</span>
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="text-red-600" onClick={() => setDeleteItem(item)}>
                      <Trash2 className="h-3.5 w-3.5" /> <span>Delete</span>
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!loading && total > 0 && (
          <PaginationControls
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </div>

      <Dialog.Root open={editorOpen} onOpenChange={(open) => {
        if (open) setEditorOpen(true);
        else closeEditor();
      }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:w-[94vw] sm:rounded-3xl sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-3">
              <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                {editing ? "Edit" : "Add"} {TYPE_LABELS[activeType]}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label="Close" className="shrink-0 rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED]">
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#101E32]">
                Title *
                <Input value={title} onChange={(event) => {
                  setTitle(event.target.value);
                  if (!editing) setSlug(slugify(event.target.value));
                  setFieldErrors((previous) => ({ ...previous, title: "" }));
                }} aria-invalid={Boolean(fieldErrors.title)} className={fieldClass("title", "mt-1.5")} />
                {fieldError("title")}
              </label>
              <label className="text-xs font-bold text-[#101E32]">
                URL Slug
                <Input value={slug} onChange={(event) => { setSlug(event.target.value); setFieldErrors((previous) => ({ ...previous, slug: "" })); }} placeholder="news-url-slug" aria-invalid={Boolean(fieldErrors.slug)} className={fieldClass("slug", "mt-1.5")} />
                {fieldError("slug")}
              </label>
              <label className="text-xs font-bold text-[#101E32]">
                Publication Status
                <select value={status} onChange={(event) => setStatus(event.target.value as ContentStatus)} className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm">
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </label>
              <label className="text-xs font-bold text-[#101E32]">
                Publish Date
                <Input type="datetime-local" value={publishAt} onChange={(event) => { setPublishAt(event.target.value); setFieldErrors((previous) => ({ ...previous, publishAt: "" })); }} aria-invalid={Boolean(fieldErrors.publishAt)} className={fieldClass("publishAt", "mt-1.5")} />
                {fieldError("publishAt")}
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-[#101E32] sm:col-span-2">
                <input type="checkbox" checked={showOnHomepage} onChange={(event) => setShowOnHomepage(event.target.checked)} />
                Display on homepage ({activeType === "NEWS" ? "4 maximum" : activeType === "EVENT" ? "3 maximum" : "6 maximum"})
              </label>

              {activeType === "NEWS" && (
                <>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">
                    Excerpt *
                    <Textarea value={lines("excerpt")} onChange={(event) => setField("excerpt", event.target.value)} aria-invalid={Boolean(fieldErrors.excerpt)} className={fieldClass("excerpt", "mt-1.5")} />
                    {fieldError("excerpt")}
                  </label>
                  <div className="text-xs font-bold text-[#101E32]">
                    <label htmlFor="content-category">Category</label>
                    <select id="content-category" value={String(data.category)} onChange={(event) => setField("category", event.target.value)} aria-invalid={Boolean(fieldErrors.category)} className={fieldClass("category", "mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm")}>
                      {categoryOptions.map((category) => <option key={category}>{category}</option>)}
                    </select>
                    {fieldError("category")}
                    <div className="mt-2 flex gap-2">
                      <Input value={categoryDraft} onChange={(event) => { setCategoryDraft(event.target.value); setCategoryError(""); }} placeholder="New News category" aria-label="New News category" className="h-9 text-xs" />
                      <Button type="button" variant="outline" size="sm" onClick={() => void addCategory()}>Add</Button>
                    </div>
                    {categoryError && activeType === "NEWS" && <span className="mt-1 block text-xs text-red-600" role="alert">{categoryError}</span>}
                  </div>
                  <label className="text-xs font-bold text-[#101E32]">Reading Time
                    <Input value={lines("readingTime")} onChange={(event) => setField("readingTime", event.target.value)} aria-invalid={Boolean(fieldErrors.readingTime)} className={fieldClass("readingTime", "mt-1.5")} />
                    {fieldError("readingTime")}
                  </label>
                  <label className="text-xs font-bold text-[#101E32]">Published Label
                    <Input value={lines("publishedLabel")} onChange={(event) => setField("publishedLabel", event.target.value)} aria-invalid={Boolean(fieldErrors.publishedLabel)} className={fieldClass("publishedLabel", "mt-1.5")} />
                    {fieldError("publishedLabel")}
                  </label>
                  <label className="text-xs font-bold text-[#101E32]">Published Date
                    <Input type="date" value={lines("publishedISO")} onChange={(event) => setField("publishedISO", event.target.value)} aria-invalid={Boolean(fieldErrors.publishedISO)} className={fieldClass("publishedISO", "mt-1.5")} />
                    {fieldError("publishedISO")}
                  </label>
                  <label className="text-xs font-bold text-[#101E32]">Author
                    <Input value={lines("author")} onChange={(event) => setField("author", event.target.value)} aria-invalid={Boolean(fieldErrors.author)} className={fieldClass("author", "mt-1.5")} />
                    {fieldError("author")}
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#101E32]">
                    <input type="checkbox" checked={Boolean(data.featured)} onChange={(event) => setField("featured", event.target.checked)} />
                    Featured article
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#101E32]">
                    <input type="checkbox" checked={Boolean(data.isSampleContent)} onChange={(event) => setField("isSampleContent", event.target.checked)} />
                    Sample bulletin
                  </label>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">Article Paragraphs (one per line)
                    <Textarea value={lines("content")} onChange={(event) => setField("content", event.target.value)} aria-invalid={Boolean(fieldErrors.content)} className={fieldClass("content", "mt-1.5 min-h-32")} />
                    {fieldError("content")}
                  </label>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">Key Takeaways (one per line)
                    <Textarea value={lines("keyTakeaways")} onChange={(event) => setField("keyTakeaways", event.target.value)} className="mt-1.5 min-h-24" />
                  </label>
                </>
              )}

              {activeType === "EVENT" && (
                <>
                  <div className="text-xs font-bold text-[#101E32]">
                    <label htmlFor="content-category">Category</label>
                    <select id="content-category" value={String(data.category)} onChange={(event) => setField("category", event.target.value)} aria-invalid={Boolean(fieldErrors.category)} className={fieldClass("category", "mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm")}>
                      {categoryOptions.map((category) => <option key={category}>{category}</option>)}
                    </select>
                    {fieldError("category")}
                    <div className="mt-2 flex gap-2">
                      <Input value={categoryDraft} onChange={(event) => { setCategoryDraft(event.target.value); setCategoryError(""); }} placeholder="New event category" aria-label="New event category" className="h-9 text-xs" />
                      <Button type="button" variant="outline" size="sm" onClick={() => void addCategory()}>Add</Button>
                    </div>
                    {categoryError && activeType === "EVENT" && <span className="mt-1 block text-xs text-red-600" role="alert">{categoryError}</span>}
                  </div>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">
                    Select Gallery
                    <Input
                      type="search"
                      value={gallerySearch}
                      onChange={(event) => setGallerySearch(event.target.value)}
                      placeholder="Search galleries..."
                      aria-label="Search galleries"
                      className="mt-1.5"
                    />
                    <select
                      value={selectedGalleryId}
                      onChange={(event) => setField("galleryId", event.target.value)}
                      className="mt-2 h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                    >
                      <option value="">No gallery selected</option>
                      {selectedGalleryId &&
                        !filteredGalleryOptions.some((gallery) => gallery.id === selectedGalleryId) && (
                          <option value={selectedGalleryId}>
                            {String(data.galleryTitle || "Unavailable gallery")}
                          </option>
                        )}
                      {filteredGalleryOptions.map((gallery) => (
                        <option key={gallery.id} value={gallery.id}>
                          {gallery.title} ({gallery.status.toLowerCase()})
                        </option>
                      ))}
                    </select>
                    {galleryOptions.length === 0 && (
                      <span className="mt-1 block font-normal text-[#687586]">
                        No gallery entries are available.
                      </span>
                    )}
                  </label>
                  <label className="text-xs font-bold text-[#101E32]">Event Status
                    <select value={String(data.eventStatus)} onChange={(event) => setField("eventStatus", event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm">
                      <option value="UPCOMING">Upcoming</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option><option value="DATES_TBA">Dates to be announced</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#101E32]">
                    <input type="checkbox" checked={String(data.eventStatus) === "DATES_TBA"} onChange={(event) => {
                      setField("eventStatus", event.target.checked ? "DATES_TBA" : "UPCOMING");
                      if (event.target.checked) {
                        setField("eventDate", "");
                        setField("startTime", "");
                        setField("endTime", "");
                        setField("dateLabel", "");
                        setField("timeLabel", "");
                      }
                    }} />
                    Dates to Be Announced
                  </label>
                  {String(data.eventStatus) !== "DATES_TBA" && (
                    <>
                      <label className="text-xs font-bold text-[#101E32]">Event Date
                        <Input type="date" value={lines("eventDate")} onChange={(event) => setField("eventDate", event.target.value)} aria-invalid={Boolean(fieldErrors.eventDate)} className={fieldClass("eventDate", "mt-1.5")} />
                        {fieldError("eventDate")}
                      </label>
                      <label className="text-xs font-bold text-[#101E32]">Start Time
                        <Input type="time" value={lines("startTime")} onChange={(event) => setField("startTime", event.target.value)} aria-invalid={Boolean(fieldErrors.startTime)} className={fieldClass("startTime", "mt-1.5")} />
                        {fieldError("startTime")}
                      </label>
                      <label className="text-xs font-bold text-[#101E32]">End Time
                        <Input type="time" value={lines("endTime")} onChange={(event) => setField("endTime", event.target.value)} aria-invalid={Boolean(fieldErrors.endTime)} className={fieldClass("endTime", "mt-1.5")} />
                        {fieldError("endTime")}
                      </label>
                    </>
                  )}
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">Location
                    <Input value={lines("location")} onChange={(event) => setField("location", event.target.value)} aria-invalid={Boolean(fieldErrors.location)} className={fieldClass("location", "mt-1.5")} />
                    {fieldError("location")}
                  </label>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">Description
                    <Textarea value={lines("description")} onChange={(event) => setField("description", event.target.value)} aria-invalid={Boolean(fieldErrors.description)} className={fieldClass("description", "mt-1.5")} />
                    {fieldError("description")}
                  </label>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">Agenda (one item per line)
                    <Textarea value={lines("agenda")} onChange={(event) => setField("agenda", event.target.value)} aria-invalid={Boolean(fieldErrors.agenda)} className={fieldClass("agenda", "mt-1.5")} />
                    {fieldError("agenda")}
                  </label>
                </>
              )}

              {activeType === "GALLERY" && (
                <>
                  <div className="text-xs font-bold text-[#101E32]">
                    <label htmlFor="content-category">Category</label>
                    <select id="content-category" value={String(data.category)} onChange={(event) => setField("category", event.target.value)} aria-invalid={Boolean(fieldErrors.category)} className={fieldClass("category", "mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm")}>
                      {categoryOptions.map((category) => <option key={category}>{category}</option>)}
                    </select>
                    {fieldError("category")}
                    <div className="mt-2 flex gap-2">
                      <Input value={categoryDraft} onChange={(event) => { setCategoryDraft(event.target.value); setCategoryError(""); }} placeholder="New Gallery category" aria-label="New Gallery category" className="h-9 text-xs" />
                      <Button type="button" variant="outline" size="sm" onClick={() => void addCategory()}>Add</Button>
                    </div>
                    {categoryError && activeType === "GALLERY" && <span className="mt-1 block text-xs text-red-600" role="alert">{categoryError}</span>}
                  </div>
                  <label className="text-xs font-bold text-[#101E32]">Aspect
                    <select value={String(data.aspect)} onChange={(event) => setField("aspect", event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm">
                      <option value="landscape">Landscape</option><option value="portrait">Portrait</option><option value="square">Square</option>
                    </select>
                  </label>
                  <label className="text-xs font-bold text-[#101E32] sm:col-span-2">Caption
                    <Textarea value={lines("caption")} onChange={(event) => setField("caption", event.target.value)} aria-invalid={Boolean(fieldErrors.caption)} className={fieldClass("caption", "mt-1.5")} />
                    {fieldError("caption")}
                  </label>
                </>
              )}

              <div className="sm:col-span-2">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#101E32]">Cover / Gallery Image</p>
                {activeType !== "GALLERY" && (previewUrl || existingPreview) && (
                  <div className="mb-3 relative h-44 w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]">
                    {previewUrl
                      ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={previewUrl} alt="Content preview" className="h-full w-full object-contain" />
                      )
                      : <AdminContentImage path={existingPreview} alt="Content preview" className="h-full w-full object-contain" />}
                  </div>
                )}
                {activeType === "GALLERY" && (
                  <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {galleryImages.map((image, index) => (
                      <div key={image.key} className={`min-w-0 overflow-hidden rounded-xl border bg-white ${primaryImageKey === image.key ? "border-[#147D78] ring-2 ring-[#147D78]" : "border-[#E5E7EB]"}`}>
                        <div className="relative aspect-square bg-[#F4F2ED]">
                          {image.previewUrl
                          ? (
                            // eslint-disable-next-line @next/next/no-img-element
                              <img src={image.previewUrl} alt={`Gallery image ${index + 1}`} className="h-full w-full object-cover" />
                          )
                            : image.documentId
                              ? <AdminContentImage path={`/admin/content-media/${encodeURIComponent(image.documentId)}`} alt={`Gallery image ${index + 1}`} className="h-full w-full object-cover" />
                              : <div role="img" aria-label={`Gallery image ${index + 1} unavailable`} className="flex h-full items-center justify-center text-xs text-[#687586]">Image unavailable</div>}
                          <button
                            type="button"
                            onClick={() => setPrimaryImageKey(image.key)}
                            aria-pressed={primaryImageKey === image.key}
                            disabled={saving || galleryProcessing}
                            className="absolute inset-x-0 bottom-0 bg-[#101E32]/85 px-2 py-1.5 text-[10px] font-bold text-white"
                          >
                            {primaryImageKey === image.key ? "Primary image" : "Set as primary"}
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1 p-1.5">
                          <button type="button" aria-label={`Move image ${index + 1} up`} title="Move up" disabled={saving || galleryProcessing || index === 0} onClick={() => moveGalleryImage(index, -1)} className="rounded-md p-1.5 text-[#172B43] hover:bg-[#F4F2ED] disabled:cursor-not-allowed disabled:opacity-40">
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <button type="button" aria-label={`Move image ${index + 1} down`} title="Move down" disabled={saving || galleryProcessing || index === galleryImages.length - 1} onClick={() => moveGalleryImage(index, 1)} className="rounded-md p-1.5 text-[#172B43] hover:bg-[#F4F2ED] disabled:cursor-not-allowed disabled:opacity-40">
                            <ChevronDown className="h-4 w-4" />
                          </button>
                          <label className="cursor-pointer rounded-md px-2 py-1.5 text-[11px] font-semibold text-[#147D78] hover:bg-[#F4F2ED]">
                            Replace
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={saving || galleryProcessing}
                              className="sr-only"
                              aria-label={`Replace gallery image ${index + 1}`}
                              onChange={(event) => {
                                replaceGalleryImage(index, event.target.files?.[0]);
                                event.currentTarget.value = "";
                              }}
                            />
                          </label>
                          <button type="button" aria-label={`Remove image ${index + 1}`} title="Remove image" disabled={saving || galleryProcessing} onClick={() => removeGalleryImage(index)} className="rounded-md p-1.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {fieldError("images")}
                <label className={`flex min-h-24 flex-col items-center justify-center rounded-2xl border border-dashed p-4 text-center ${activeType === "GALLERY" && (saving || galleryProcessing || galleryImages.length >= 10) ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${fieldErrors.images ? "border-red-500" : "border-[#147D78]/40"} bg-[#F4F2ED]/60`}>
                  <ImagePlus className="h-6 w-6 text-[#147D78]" />
                  <span className="mt-2 text-xs font-bold text-[#101E32]">{activeType === "GALLERY"
                    ? `${galleryImages.length} / 10 images · Select images (15 MB max each)`
                    : selectedFile?.name || "Choose JPG, PNG, or WebP"}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple={activeType === "GALLERY"} className="sr-only" onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    if (activeType === "GALLERY") {
                      void addGalleryImages(files);
                      event.currentTarget.value = "";
                    } else {
                      const file = files[0] ?? null;
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setSelectedFile(file);
                      setPreviewUrl(file ? URL.createObjectURL(file) : "");
                      setFieldErrors((previous) => ({ ...previous, images: "" }));
                    }
                  }} disabled={activeType === "GALLERY" && (saving || galleryProcessing || galleryImages.length >= 10)} />
                </label>
                {activeType === "GALLERY" && <p className="mt-1 text-[11px] text-[#687586]">Use the up/down arrows to set display order. The primary image is selected separately.</p>}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" disabled={saving} onClick={closeEditor}>Cancel</Button>
              <Button type="button" variant="gold" disabled={saving || galleryProcessing} onClick={() => void save()}>{saving ? "Saving..." : editing ? "Save Changes" : "Create Content"}</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ConfirmActionDialog
        open={Boolean(deleteItem)}
        title="Delete content?"
        description={deleteItem ? `This will permanently remove "${deleteItem.title}".` : ""}
        confirmLabel="Delete"
        confirmVariant="default"
        onOpenChange={(open) => !open && setDeleteItem(null)}
        onConfirm={() => void confirmDelete()}
      />

      <Dialog.Root open={Boolean(viewItem)} onOpenChange={(open) => !open && setViewItem(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-7">
            {viewItem && (
              <>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Dialog.Title className="break-words font-heading text-lg font-extrabold text-[#101E32]">{viewItem.title}</Dialog.Title>
                    {viewItem.slug && <Dialog.Description className="mt-1 break-all text-xs text-[#687586]">/{viewItem.slug}</Dialog.Description>}
                  </div>
                  <Dialog.Close asChild>
                    <button type="button" aria-label="Close" className="shrink-0 rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED]"><X className="h-5 w-5" /></button>
                  </Dialog.Close>
                </div>
                {documentId(viewItem.data, viewItem.type) && (
                  <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F2ED]">
                    <AdminContentImage
                      path={viewItem.type === "EVENT"
                        ? `/events/admin/cover/${encodeURIComponent(documentId(viewItem.data, viewItem.type))}`
                        : `/admin/content-media/${encodeURIComponent(documentId(viewItem.data, viewItem.type))}`}
                      alt={viewItem.title}
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
                <dl className="mt-4 grid gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 text-sm sm:grid-cols-2">
                  {typeof viewItem.data.category === "string" && <div><dt className="text-xs font-bold uppercase text-[#687586]">Category</dt><dd className="mt-1 break-words text-[#101E32]">{viewItem.data.category}</dd></div>}
                  {typeof viewItem.data.eventStatus === "string" && <div><dt className="text-xs font-bold uppercase text-[#687586]">Event Status</dt><dd className="mt-1 break-words text-[#101E32]">{viewItem.data.eventStatus}</dd></div>}
                  {viewItem.type !== "GALLERY" && typeof viewItem.data.dateLabel === "string" && viewItem.data.dateLabel && <div><dt className="text-xs font-bold uppercase text-[#687586]">Date</dt><dd className="mt-1 break-words text-[#101E32]">{viewItem.data.dateLabel}</dd></div>}
                  {viewItem.type !== "GALLERY" && typeof viewItem.data.timeLabel === "string" && viewItem.data.timeLabel && <div><dt className="text-xs font-bold uppercase text-[#687586]">Time</dt><dd className="mt-1 break-words text-[#101E32]">{viewItem.data.timeLabel}</dd></div>}
                  {typeof viewItem.data.location === "string" && viewItem.data.location && <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-[#687586]">Location</dt><dd className="mt-1 break-words text-[#101E32]">{viewItem.data.location}</dd></div>}
                  {typeof viewItem.data.description === "string" && viewItem.data.description && <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-[#687586]">Description</dt><dd className="mt-1 whitespace-pre-wrap leading-relaxed text-[#172B43]">{viewItem.data.description}</dd></div>}
                  {typeof viewItem.data.excerpt === "string" && viewItem.data.excerpt && <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-[#687586]">Excerpt</dt><dd className="mt-1 whitespace-pre-wrap leading-relaxed text-[#172B43]">{viewItem.data.excerpt}</dd></div>}
                  {typeof viewItem.data.caption === "string" && viewItem.data.caption && <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-[#687586]">Caption</dt><dd className="mt-1 whitespace-pre-wrap leading-relaxed text-[#172B43]">{viewItem.data.caption}</dd></div>}
                  {viewItem.publishAt && <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-[#687586]">Publish Date</dt><dd className="mt-1 text-[#101E32]">{new Date(viewItem.publishAt).toLocaleString("en-IN")}</dd></div>}
                  <div className="sm:col-span-2"><dt className="text-xs font-bold uppercase text-[#687586]">Status</dt><dd className="mt-1 text-[#101E32]">{viewItem.status}</dd></div>
                </dl>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AdminShell>
  );
}
