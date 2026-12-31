"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { inferHostelCategory } from "@/lib/licenseHelpers";
import {
  canManageMeetingAttendance,
  getUniqueAreaRecords,
  isMeetingLockedFromEdits,
  isMemberApproved,
} from "@/lib/portalHelpers";
import { authService } from "@/services/auth.service";
import type { AuthUser } from "@/services/auth.service";
import { apiRequest, apiUrl, isUnauthorized } from "@/services/api-client";
import {
  type AreaAdminDocUploadInput,
} from "@/services/areaDocument.service";
import { hostelService } from "@/services/hostel.service";
import { membershipService } from "@/services/membership.service";
import {
  mapMeeting,
  portalService,
  type ApiMeeting,
} from "@/services/portal.service";
import type {
  HostelFormInput,
  MeetingFormInput,
  MemberProfileInput,
  OwnerMeetingFormInput,
} from "@/schemas/membership";
import type {
  AdminRole,
  AdminUser,
  AreaAdminAssignment,
  AreaAdminDocumentRecord,
  AreaRecord,
  AttendanceRecord,
  AttendanceStatus,
  DistrictRecord,
  DocumentKind,
  HostelLicenseRecord,
  HostelPhotoItem,
  HostelRecord,
  LicenseType,
  MeetingRecord,
  MemberAccount,
  MemberNotification,
  OwnerRegistrationDraft,
  PosterTemplateId,
  UploadedDocumentMeta,
} from "@/types/portal";

interface PortalContextValue {
  members: MemberAccount[];
  districts: DistrictRecord[];
  areas: AreaRecord[];
  activeMember: MemberAccount | null;
  activeApplication: MemberAccount | null;
  isRestoringSession: boolean;
  hostels: HostelRecord[];
  activeMemberHostels: HostelRecord[];
  meetings: MeetingRecord[];
  attendance: AttendanceRecord[];
  areaAdmins: AreaAdminAssignment[];
  administrators: AdminUser[];
  activeAdmin: AdminUser | null;
  notifications: MemberNotification[];
  areaAdminDocuments: AreaAdminDocumentRecord[];
  getDocumentMetaWithMemoryPreview: (
    member: MemberAccount
  ) => Partial<Record<DocumentKind, UploadedDocumentMeta>>;
  submitRegistrationApplication: (
    draft: OwnerRegistrationDraft,
    user: AuthUser,
    documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>,
    initialLicenses?: Partial<Record<LicenseType, HostelLicenseRecord>>
  ) => Promise<MemberAccount>;
  signInMember: (
    email: string,
    password: string
  ) => Promise<{ ok: true; member: MemberAccount } | { ok: false; error: string }>;
  signOutMember: () => void;
  updateActiveMemberProfile: (
    data: MemberProfileInput,
    passportDoc?: UploadedDocumentMeta
  ) => Promise<void>;
  updateActiveMemberDocuments: (
    documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>
  ) => Promise<void>;
  addHostel: (
    data: HostelFormInput,
    media: {
      logoPreviewUrl?: string;
      logoFileName?: string;
      logoFileKey?: string;
      buildingPhotoUrl?: string;
      nameBoardPhotoUrl?: string;
      photos?: HostelPhotoItem[];
    },
    payment?: {
      paymentRef?: string;
      feePaid?: number;
    }
  ) => Promise<HostelRecord>;
  updateHostel: (
    hostelId: string,
    data: HostelFormInput,
    media: {
      logoPreviewUrl?: string | null;
      logoFileName?: string | null;
      logoFileKey?: string | null;
      buildingPhotoUrl?: string | null;
      nameBoardPhotoUrl?: string | null;
      photos?: HostelPhotoItem[];
    }
  ) => Promise<void>;
  signInAdmin: (
    email: string,
    password: string
  ) => Promise<{ ok: true; admin: AdminUser } | { ok: false; error: string }>;
  updateAdminProfile: (input: {
    ownerName: string;
    phone: string;
    registeredArea?: string;
  }) => Promise<AuthUser>;
  signOutAdmin: () => void;
  approveMemberApplication: (memberId: string) => Promise<void>;
  rejectMemberApplication: (memberId: string, reason?: string) => Promise<void>;
  suspendMemberAccount: (memberId: string) => Promise<void>;
  reinstateMemberAccount: (memberId: string) => Promise<void>;
  addDistrict: (name: string) => Promise<DistrictRecord>;
  addArea: (
    districtId: string,
    name: string,
    code: string,
    description?: string,
    pincode?: string
  ) => Promise<AreaRecord>;
  updateArea: (
    areaId: string,
    updates: { name: string; code: string; description?: string; pincode?: string }
  ) => Promise<void>;
  addAreaAdmin: (
    email: string,
    assignedAreas: string | string[],
    memberId?: string
  ) => Promise<void>;
  assignAreasToExecutive: (id: string, nextAreas: string[]) => Promise<void>;
  reassignAreaExecutive: (
    id: string,
    assignedDistrict: string,
    assignedArea: string
  ) => Promise<void>;
  removeAreaExecutive: (id: string) => Promise<void>;
  toggleAreaAdmin: (id: string) => Promise<void>;
  createMeeting: (
    input: MeetingFormInput,
    posterTemplate: PosterTemplateId,
    customLogoUrl?: string,
    extra?: {
      startTime?: string;
      endTime?: string;
      imageUrl?: string;
      imageDocumentId?: string | null;
      areas?: string[];
      logoDocumentId?: string | null;
      createdByRole?: AdminRole;
      createdByName?: string;
    }
  ) => Promise<MeetingRecord>;
  createOwnerMeeting: (
    input: OwnerMeetingFormInput,
    posterTemplate: PosterTemplateId,
    customLogoUrl?: string
  ) => MeetingRecord | null;
  updateMeeting: (
    meetingId: string,
    input: MeetingFormInput,
    posterTemplate: PosterTemplateId,
    customLogoUrl?: string,
    extra?: {
      startTime?: string;
      endTime?: string;
      imageUrl?: string;
      imageDocumentId?: string | null;
      areas?: string[];
      logoDocumentId?: string | null;
    }
  ) => Promise<void>;
  cancelMeeting: (meetingId: string) => Promise<void>;
  updateAttendanceStatus: (
    meetingId: string,
    memberId: string,
    status: AttendanceStatus,
    reason: string
  ) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsReadForMember: (member: MemberAccount) => Promise<void>;
  markAllNotificationsReadForAdmin: (admin: AdminUser) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshMeetings: (meetingId?: string) => Promise<void>;
  refreshCurrentSession: () => Promise<void>;
  submitMemberLicense: (
    memberId: string,
    type: LicenseType,
    hostelId: string,
    input: {
      licenseNumber: string;
      issueDate: string;
      expiryDate: string;
      fileName: string;
      fileSize: number;
      mimeType: string;
      fileKey?: string;
      previewUrl?: string;
    }
  ) => Promise<{ ok: true; isRenewal: boolean } | { ok: false; error: string }>;
  approveFirstTimeLicense: (
    memberId: string,
    type: LicenseType,
    hostelId: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  rejectFirstTimeLicense: (
    memberId: string,
    type: LicenseType,
    hostelId: string,
    reason: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  approveRenewalLicense: (
    memberId: string,
    type: LicenseType,
    hostelId: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  rejectRenewalLicense: (
    memberId: string,
    type: LicenseType,
    hostelId: string,
    reason: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  uploadAreaAdminDocument: (
    input: AreaAdminDocUploadInput
  ) => Promise<
    | { ok: true }
    | { ok: false; error: string }
  >;
  renewAreaAdminDocument: (
    docId: string,
    input: AreaAdminDocUploadInput
  ) => Promise<
    | { ok: true }
    | { ok: false; error: string }
  >;
  approveAreaAdminDocument: (
    docId: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  rejectAreaAdminDocument: (
    docId: string,
    reason: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function createMemberFromUser(user: AuthUser): MemberAccount {
  return {
    id: user.id,
    ownerName: user.ownerName,
    phone: user.phone ?? "",
    email: user.email,
    hostelName: "",
    bedCapacity: 0,
    district: "",
    area: "",
    address: "",
    pinCode: "",
    applicationRef: "",
    applicationStatus: "DRAFT",
    paymentStatus: "UNPAID",
    membershipStatus: "INACTIVE",
    registrationDate: user.createdAt?.slice(0, 10) ?? "",
    documents: {},
  };
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [members, setMembers] = useState<MemberAccount[]>([]);
  const [districts, setDistricts] = useState<DistrictRecord[]>([]);
  const [areas, setAreas] = useState<AreaRecord[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [activeApplicationId, setActiveApplicationId] = useState<string | null>(
    null
  );
  const [hostels, setHostels] = useState<HostelRecord[]>([]);
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [areaAdmins, setAreaAdmins] = useState<AreaAdminAssignment[]>([]);
  const [administrators, setAdministrators] = useState<AdminUser[]>([]);
  const [activeAdmin, setActiveAdmin] = useState<AdminUser | null>(null);
  const [areaAdminDocuments, setAreaAdminDocuments] = useState<
    AreaAdminDocumentRecord[]
  >([]);
  const [notifications, setNotifications] = useState<MemberNotification[]>([]);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const inMemoryPreviewsRef = useRef<
    Map<string, Partial<Record<DocumentKind, string>>>
  >(new Map());
  const sessionRestoreRequestRef = useRef<Promise<{
    user: AuthUser;
    snapshot: Awaited<ReturnType<typeof portalService.loadSnapshot>>;
  }> | null>(null);
  const notificationRefreshRequestRef = useRef<Promise<void> | null>(null);
  const clearSessionState = useCallback(() => {
    setActiveMemberId(null);
    setActiveApplicationId(null);
    setActiveAdmin(null);
    setMembers([]);
    setHostels([]);
    setMeetings([]);
    setAttendance([]);
    setAreaAdmins([]);
    setAdministrators([]);
    setAreaAdminDocuments([]);
    setNotifications([]);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.removeItem("tnhoa_portal_v3");
    } catch (error) {
      console.error("Could not remove legacy local portal data.", error);
    }
    let active = true;
    const restoreRequest = sessionRestoreRequestRef.current ??= (async () => {
      const user = await authService.currentUser();
      const snapshot = await portalService.loadSnapshot(user);
      return { user, snapshot };
    })();
    void restoreRequest
      .then(({ user, snapshot }) => {
        if (!active) return;
        setAreas(snapshot.areas);
        setDistricts(snapshot.districts);
        setHostels(snapshot.hostels);
        setMeetings(snapshot.meetings);
        setAttendance(snapshot.attendance);
        setAreaAdmins(snapshot.areaAdmins);
        setAdministrators(snapshot.administrators);
        setAreaAdminDocuments(snapshot.areaAdminDocuments);
        setNotifications(snapshot.notifications);
        if (user.role === "MEMBER") {
          const account = snapshot.members[0] ?? createMemberFromUser(user);
          setMembers([account]);
          setActiveMemberId(user.id);
          setActiveApplicationId(
            account.applicationStatus === "DRAFT" ? null : user.id
          );
          setActiveAdmin(null);
        } else {
          setMembers(snapshot.members);
          const ownApplication =
            user.role === "AREA_ADMIN"
              ? snapshot.members.find(
                  (member) => member.backendUserId === user.id
                )
              : undefined;
          setActiveMemberId(ownApplication?.id ?? null);
          setActiveApplicationId(ownApplication?.id ?? null);
          const assignedAreas = user.assignedAreas ?? [];
          const roleLabel =
            user.role === "SUPER_ADMIN"
              ? "Super Admin"
              : user.role === "ADMIN"
                ? "Admin"
                : "Area Admin";
          setActiveAdmin({
            id: user.id,
            memberIdNumber: user.memberIdNumber,
            registeredArea: user.registeredArea,
            createdAt: user.createdAt,
            name: user.ownerName,
            email: user.email,
            phone: user.phone,
            photo: user.profilePhotoUrl ? apiUrl(user.profilePhotoUrl) : undefined,
            designation: user.designation?.replace(/_/g, " "),
            role: user.role,
            assignedArea: assignedAreas[0] ?? "",
            assignedAreas,
            scope: user.scope,
            title: roleLabel,
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const status =
          typeof error === "object" && error !== null && "status" in error
            ? Number((error as { status?: unknown }).status)
            : undefined;
        if (
          isUnauthorized(error) ||
          status === 401 ||
          (error instanceof Error && error.message.includes("Authentication required"))
        ) {
          clearSessionState();
        } else {
          console.error("Could not restore the TNHOA API session.", error);
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not load your account data from TNHOA."
          );
        }
      })
      .finally(() => {
        if (active) setIsRestoringSession(false);
      });
    return () => {
      active = false;
    };
  }, [clearSessionState]);

  const activeMember = useMemo(
    () => members.find((m) => m.id === activeMemberId) ?? null,
    [members, activeMemberId]
  );

  const activeApplication = useMemo(
    () => members.find((m) => m.id === activeApplicationId) ?? null,
    [members, activeApplicationId]
  );

  const activeMemberHostels = useMemo(() => {
    if (!activeMember) return [];
    const ownerId = activeMember.backendUserId ?? activeMember.id;
    return hostels.filter((h) => h.ownerId === ownerId);
  }, [hostels, activeMember]);

  const refreshNotifications = useCallback(async () => {
    if (notificationRefreshRequestRef.current) {
      return notificationRefreshRequestRef.current;
    }
    const request = (async () => {
      try {
        setNotifications(await portalService.listNotifications());
      } catch (error) {
        if (isUnauthorized(error)) clearSessionState();
        throw error;
      }
    })();
    notificationRefreshRequestRef.current = request;
    try {
      await request;
    } finally {
      if (notificationRefreshRequestRef.current === request) {
        notificationRefreshRequestRef.current = null;
      }
    }
  }, [clearSessionState]);

  const hasPortalSession = Boolean(activeMember || activeAdmin);
  useEffect(() => {
    if (!hasPortalSession) return;
    let active = true;
    const refreshVisibleNotifications = () => {
      if (document.visibilityState !== "visible") return;
      void refreshNotifications().catch((error: unknown) => {
        if (active && !isUnauthorized(error)) {
          console.error("Could not refresh TNHOA notifications.", error);
        }
      });
    };
    const intervalId = window.setInterval(refreshVisibleNotifications, 30_000);
    window.addEventListener("focus", refreshVisibleNotifications);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshVisibleNotifications);
    };
  }, [hasPortalSession, refreshNotifications]);

  const refreshMeetings = useCallback(async (meetingId?: string) => {
    if (!activeAdmin) {
      setMeetings(await portalService.listMeetings());
      return;
    }
    setMeetings(await portalService.refreshMeetings(activeAdmin, meetingId));
  }, [activeAdmin]);

  const getDocumentMetaWithMemoryPreview = useCallback(
    (member: MemberAccount) => {
      const previewMap = inMemoryPreviewsRef.current.get(member.id) ?? {};
      const merged: Partial<Record<DocumentKind, UploadedDocumentMeta>> = {};
      for (const [k, doc] of Object.entries(member.documents)) {
        if (!doc) continue;
        const kind = k as DocumentKind;
        let fallbackPreview: string | undefined;
        if (
          kind === "passportPhoto" &&
          member.ownerPhoto &&
          member.ownerPhoto !== "/images/user-icon.webp"
        ) {
          fallbackPreview = member.ownerPhoto;
        }
        merged[kind] = {
          ...doc,
          previewUrl: previewMap[kind] ?? doc.previewUrl ?? fallbackPreview,
        };
      }
      return merged;
    },
    []
  );

  const refreshCurrentSession = useCallback(async () => {
    const user = await authService.currentUser();
    const snapshot = await portalService.loadSnapshot(user);
    setAreas(snapshot.areas);
    setDistricts(snapshot.districts);
    setHostels(snapshot.hostels);
    setMeetings(snapshot.meetings);
    setAttendance(snapshot.attendance);
    setAreaAdmins(snapshot.areaAdmins);
    setAdministrators(snapshot.administrators);
    setAreaAdminDocuments(snapshot.areaAdminDocuments);
    setNotifications(snapshot.notifications);
    if (user.role === "MEMBER") {
      const account = snapshot.members[0] ?? createMemberFromUser(user);
      setMembers([account]);
      setActiveMemberId(user.id);
      setActiveApplicationId(
        account.applicationStatus === "DRAFT" ? null : user.id
      );
      setActiveAdmin(null);
      return;
    }

    setMembers(snapshot.members);
    const ownApplication =
      user.role === "AREA_ADMIN"
        ? snapshot.members.find((member) => member.backendUserId === user.id)
        : undefined;
    setActiveMemberId(ownApplication?.id ?? null);
    setActiveApplicationId(ownApplication?.id ?? null);
    const assignedAreas = user.assignedAreas ?? [];
    setActiveAdmin({
      id: user.id,
      memberIdNumber: user.memberIdNumber,
      registeredArea: user.registeredArea,
      createdAt: user.createdAt,
      name: user.ownerName,
      email: user.email,
      phone: user.phone,
      photo: user.profilePhotoUrl ? apiUrl(user.profilePhotoUrl) : undefined,
      designation: user.designation?.replace(/_/g, " "),
      role: user.role,
      assignedArea: assignedAreas[0] ?? "",
      assignedAreas,
      scope: user.scope,
      title:
        user.role === "SUPER_ADMIN"
          ? "Super Admin"
          : user.role === "ADMIN"
            ? "Admin"
            : "Area Admin",
    });
  }, []);

  const updateAdminProfile = useCallback(
    async (input: {
      ownerName: string;
      phone: string;
      registeredArea?: string;
    }) => {
      if (!activeAdmin) throw new Error("Administrator profile not loaded.");
      const { user } = await apiRequest<{ user: AuthUser }>("/me/profile", {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      await refreshCurrentSession();
      return user;
    },
    [activeAdmin, refreshCurrentSession]
  );

  const submitRegistrationApplication = useCallback(
    async (
      draft: OwnerRegistrationDraft,
      user: AuthUser,
      documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>
    ) => {
      const created = await membershipService.submitApplication(
        draft,
        user,
        documents
      );
      const previewEntries: Partial<Record<DocumentKind, string>> = {};
      for (const [kind, document] of Object.entries(documents)) {
        if (document?.previewUrl) {
          previewEntries[kind as DocumentKind] = document.previewUrl;
        }
      }
      inMemoryPreviewsRef.current.set(created.id, previewEntries);
      setMembers((previous) => [
        created,
        ...previous.filter((member) => member.id !== created.id),
      ]);
      setActiveMemberId(created.id);
      setActiveApplicationId(created.id);
      return created;
    },
    []
  );

  const signInMember = useCallback(
    async (email: string, password: string) => {
      try {
        const user = await authService.login(email, password);
        if (user.role !== "MEMBER") {
          await authService.logout();
          return {
            ok: false as const,
            error: "This account is an administrator. Please use the Admin Portal.",
          };
        }
        const applications = await membershipService.listMyApplications(user);
        const member = applications[0] ?? createMemberFromUser(user);
        await refreshCurrentSession();
        return { ok: true as const, member };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error ? error.message : "Sign-in failed.",
        };
      }
    },
    [refreshCurrentSession]
  );

  const signOutMember = useCallback(() => {
    clearSessionState();
    void authService.logout().catch((error: unknown) => {
      if (!isUnauthorized(error)) console.error("Could not end the API session.", error);
    });
  }, [clearSessionState]);


  const updateActiveMemberProfile = useCallback(
    async (data: MemberProfileInput, passportDoc?: UploadedDocumentMeta) => {
      if (!activeMember) throw new Error("Member account not loaded.");
      const applicationId = activeMember.backendApplicationId;
      if (!applicationId) {
        throw new Error("No saved membership application is available to update.");
      }
      if (
        data.email.trim().toLowerCase() !== activeMember.email.toLowerCase()
      ) {
        throw new Error(
          "Changing an account email requires a separate email verification flow."
        );
      }
      if (passportDoc && passportDoc.backendDocumentId === undefined) {
        await membershipService.uploadApplicationDocument(
          applicationId,
          "passportPhoto",
          passportDoc
        );
      }
      await apiRequest("/me/profile", {
        method: "PATCH",
        body: JSON.stringify({
          ownerName: data.ownerName,
          phone: data.phone,
          email: data.email,
          hostelName: data.hostelName,
          hostelCategory: data.hostelCategory,
          bedCapacity: data.bedCapacity,
          district: areas.find(
            (area) => area.name.toLowerCase() === data.area.toLowerCase()
          )?.districtName,
          area: data.area,
          address: data.address,
          pinCode: data.pinCode,
        }),
      });
      if (passportDoc?.previewUrl) {
        const existing =
          inMemoryPreviewsRef.current.get(activeMember.id) ?? {};
        inMemoryPreviewsRef.current.set(activeMember.id, {
          ...existing,
          passportPhoto: passportDoc.previewUrl,
        });
      }
      await refreshCurrentSession();
    },
    [activeMember, areas, refreshCurrentSession]
  );

  const updateActiveMemberDocuments = useCallback(
    async (updatedDocs: Partial<Record<DocumentKind, UploadedDocumentMeta>>) => {
      if (!activeMember?.backendApplicationId) {
        throw new Error("No saved membership application is available.");
      }
      for (const [kind, currentDocument] of Object.entries(activeMember.documents)) {
        if (
          currentDocument?.backendDocumentId &&
          Object.prototype.hasOwnProperty.call(updatedDocs, kind) &&
          updatedDocs[kind as DocumentKind] === undefined
        ) {
          await membershipService.deleteApplicationDocument(
            currentDocument.backendDocumentId
          );
        }
      }
      for (const [kind, document] of Object.entries(updatedDocs)) {
        if (!document || document.backendDocumentId) continue;
        await membershipService.uploadApplicationDocument(
          activeMember.backendApplicationId,
          kind as DocumentKind,
          document
        );
        if (document.previewUrl) {
          const previews =
            inMemoryPreviewsRef.current.get(activeMember.id) ?? {};
          inMemoryPreviewsRef.current.set(activeMember.id, {
            ...previews,
            [kind]: document.previewUrl,
          });
        }
      }
      await refreshCurrentSession();
    },
    [activeMember, refreshCurrentSession]
  );

  const addHostel = useCallback(
    async (
      data: HostelFormInput,
      media: {
        logoPreviewUrl?: string;
        logoFileName?: string;
        logoFileKey?: string;
        buildingPhotoUrl?: string;
        nameBoardPhotoUrl?: string;
        photos?: HostelPhotoItem[];
      },
      payment?: {
        paymentRef?: string;
        feePaid?: number;
      }
    ) => {
      void payment;
      const isAreaAdmin = activeAdmin?.role === "AREA_ADMIN";
      const isStatewideAdmin = ["ADMIN", "SUPER_ADMIN"].includes(
        activeAdmin?.role ?? ""
      );
      if (
        (!activeMember || !isMemberApproved(activeMember)) &&
        !isAreaAdmin &&
        !isStatewideAdmin
      ) {
        throw new Error("An active member account is required to add a branch.");
      }
      if (isAreaAdmin && !activeAdmin?.assignedAreas?.includes(data.area)) {
        throw new Error("Select an area assigned to your Area Admin account.");
      }
      const location = (await portalService.listPublicAreas()).find(
        (area) => area.name === data.area
      );
      if (!location) throw new Error("Select an active area.");
      const hostelId = await hostelService.createHostel({
        ...data,
        district: location.districtName,
        category: data.category,
      });
      const uploadedFiles = new Set<string>();
      const filesToUpload = [
        ...(media.logoFileKey
          ? [{
              fileKey: media.logoFileKey,
              kind: "OTHER" as const,
              media: {
                mediaType: "LOGO" as const,
                mediaId: "logo",
                label: "Hostel Logo",
              },
            }]
          : []),
        ...(media.photos ?? [])
          .filter((photo) => photo.fileKey)
          .map((photo) => ({
            fileKey: photo.fileKey as string,
            kind: photo.label.toLowerCase().includes("name board")
              ? ("nameBoardPhoto" as const)
              : ("OTHER" as const),
            media: {
              mediaType: "PHOTO" as const,
              mediaId: photo.id,
              label: photo.label,
            },
          })),
      ];
      for (const file of filesToUpload) {
        if (uploadedFiles.has(file.fileKey)) continue;
        await hostelService.uploadHostelDocument(
          hostelId,
          file.kind,
          file.fileKey,
          file.media
        );
        uploadedFiles.add(file.fileKey);
      }
      const refreshedHostels = await portalService.listHostels();
      setHostels(refreshedHostels);
      const created = refreshedHostels.find((hostel) => hostel.id === hostelId);
      if (!created) throw new Error("The new hostel could not be loaded.");
      return created;
    },
    [activeAdmin, activeMember]
  );

  const updateHostel = useCallback(
    async (
      hostelId: string,
      data: HostelFormInput,
      media: {
        logoPreviewUrl?: string | null;
        logoFileName?: string | null;
        logoFileKey?: string | null;
        buildingPhotoUrl?: string | null;
        nameBoardPhotoUrl?: string | null;
        photos?: HostelPhotoItem[];
      }
    ) => {
      const existing = hostels.find((hostel) => hostel.id === hostelId);
      if (!existing) throw new Error("Hostel not found.");
      await hostelService.updateHostel(hostelId, {
        ...data,
        district:
          areas.find((area) => area.name === data.area)?.districtName ??
          existing.district ??
          "",
        category: data.category,
      });
      const uploadedFiles = new Set<string>();
      for (const photo of media.photos ?? []) {
        if (!photo.fileKey || uploadedFiles.has(photo.fileKey)) continue;
        await hostelService.uploadHostelDocument(
          hostelId,
          photo.label.toLowerCase().includes("name board")
            ? "nameBoardPhoto"
            : "OTHER",
          photo.fileKey,
          {
            mediaType: "PHOTO",
            mediaId: photo.id,
            label: photo.label,
          }
        );
        uploadedFiles.add(photo.fileKey);
      }
      if (
        media.logoFileKey &&
        !uploadedFiles.has(media.logoFileKey)
      ) {
        await hostelService.uploadHostelDocument(
          hostelId,
          "OTHER",
          media.logoFileKey,
          {
            mediaType: "LOGO",
            mediaId: "logo",
            label: "Hostel Logo",
          }
        );
      }
      if (media.photos) {
        const desiredPhotoIds = new Set(media.photos.map((photo) => photo.id));
        for (const photo of existing.photos ?? []) {
          if (!desiredPhotoIds.has(photo.id)) {
            await hostelService.deleteHostelMedia(hostelId, photo.id);
          }
        }
      }
      if (media.logoPreviewUrl === null && existing.logoPreviewUrl) {
        await hostelService.deleteHostelMedia(hostelId, "logo");
      }
      setHostels(await portalService.listHostels());
    },
    [areas, hostels]
  );

  const signInAdmin = useCallback(
    async (email: string, password: string) => {
      try {
        const user = await authService.login(email, password);
        if (user.role === "MEMBER") {
          await authService.logout();
          return {
            ok: false as const,
            error: "This account is a member. Please use the Membership Portal.",
          };
        }
        const assignedAreas = user.assignedAreas ?? [];
        const roleLabel =
          user.role === "SUPER_ADMIN"
            ? "Super Admin"
            : user.role === "ADMIN"
              ? "Admin"
              : "Area Admin";
        const admin: AdminUser = {
          id: user.id,
          memberIdNumber: user.memberIdNumber,
          registeredArea: user.registeredArea,
          createdAt: user.createdAt,
          name: user.ownerName,
          email: user.email,
          phone: user.phone,
          photo: user.profilePhotoUrl ? apiUrl(user.profilePhotoUrl) : undefined,
          designation: user.designation?.replace(/_/g, " "),
          role: user.role,
          assignedArea: assignedAreas[0] ?? "",
          assignedAreas,
          title: roleLabel,
        };
        await refreshCurrentSession();
        return { ok: true as const, admin };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error ? error.message : "Admin sign-in failed.",
        };
      }
    },
    [refreshCurrentSession]
  );

  const signOutAdmin = useCallback(() => {
    clearSessionState();
    void authService.logout().catch((error: unknown) => {
      if (!isUnauthorized(error)) console.error("Could not end the API session.", error);
    });
  }, [clearSessionState]);

  const approveMemberApplication = useCallback(
    async (memberId: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") throw new Error("Only a Super Admin can approve applications.");
      const target = members.find((member) => member.id === memberId);
      if (!target?.backendApplicationId) throw new Error("The application record is unavailable.");
      const path = "/applications/admin/" + encodeURIComponent(target.backendApplicationId) + "/approve";
      await apiRequest(path, { method: "POST", body: JSON.stringify({}) });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, members, refreshCurrentSession]
  );

  const rejectMemberApplication = useCallback(
    async (memberId: string, reason?: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") throw new Error("Only a Super Admin can reject applications.");
      const target = members.find((member) => member.id === memberId);
      if (!target?.backendApplicationId) throw new Error("The application record is unavailable.");
      const path = "/applications/admin/" + encodeURIComponent(target.backendApplicationId) + "/reject";
      await apiRequest(path, { method: "POST", body: JSON.stringify({ reason }) });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, members, refreshCurrentSession]
  );

  const suspendMemberAccount = useCallback(
    async (memberId: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        throw new Error("Only a Super Admin can suspend member accounts.");
      }
      const target = members.find((m) => m.id === memberId);
      if (!target?.backendUserId) throw new Error("Member account not found.");
      await apiRequest(
        `/admin/members/${encodeURIComponent(target.backendUserId)}/status`,
        { method: "PATCH", body: JSON.stringify({ status: "SUSPENDED" }) }
      );
      await refreshCurrentSession();
    },
    [activeAdmin?.role, members, refreshCurrentSession]
  );

  const reinstateMemberAccount = useCallback(
    async (memberId: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        throw new Error("Only a Super Admin can reinstate member accounts.");
      }
      const target = members.find((m) => m.id === memberId);
      if (!target?.backendUserId) throw new Error("Member account not found.");
      await apiRequest(
        `/admin/members/${encodeURIComponent(target.backendUserId)}/status`,
        { method: "PATCH", body: JSON.stringify({ status: "ACTIVE" }) }
      );
      await refreshCurrentSession();
    },
    [activeAdmin?.role, members, refreshCurrentSession]
  );

  const addDistrict = useCallback(async (name: string) => {
    if (activeAdmin?.role !== "SUPER_ADMIN") {
      throw new Error("Only a Super Admin can create districts.");
    }
    const { district } = await apiRequest<{
      district: {
        id?: string;
        _id?: string;
        name: string;
        state: string;
        createdAt: string;
      };
    }>("/admin/districts", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), state: "Tamil Nadu" }),
    });
    const id = district.id ?? district._id;
    if (!id) throw new Error("The API returned a district without an ID.");
    const record: DistrictRecord = {
      id,
      name: district.name,
      state: district.state,
      createdAt: district.createdAt,
    };
    setDistricts((prev) => [record, ...prev]);
    return record;
  }, [activeAdmin?.role]);

  const addArea = useCallback(
    async (districtId: string, name: string, code: string, description?: string, pincode?: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        throw new Error("Only a Super Admin can create areas.");
      }
      const district = districts.find((d) => d.id === districtId);
      if (!district) throw new Error("Select an existing district.");
      const formattedName = name.includes("–")
        ? name.trim()
        : `${district.name} – ${name.trim()}`;
      const { area } = await apiRequest<{
        area: {
          id?: string;
          _id?: string;
          district: string;
          name: string;
          code: string;
          pincode?: string;
          description?: string;
        };
      }>("/admin/areas", {
        method: "POST",
        body: JSON.stringify({
          district: district.name,
          name: formattedName,
          code: code.trim().toUpperCase(),
          description: description?.trim(),
          ...(pincode?.trim() ? { pincode: pincode.trim() } : {}),
        }),
      });
      const id = area.id ?? area._id;
      if (!id) throw new Error("The API returned an area without an ID.");
      const record: AreaRecord = {
        id,
        districtId: district.id,
        districtName: area.district,
        name: area.name,
        code: area.code,
        pincode: area.pincode,
        description: area.description,
      };
      setAreas((prev) => [record, ...prev]);
      return record;
    },
    [activeAdmin?.role, districts]
  );

  const updateArea = useCallback(
    async (
      areaId: string,
      updates: { name: string; code: string; description?: string; pincode?: string }
    ) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        throw new Error("Only a Super Admin can update areas.");
      }
      await apiRequest(`/admin/areas/${encodeURIComponent(areaId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: updates.name.trim(),
          code: updates.code.trim().toUpperCase(),
          description: updates.description?.trim(),
          ...(updates.pincode?.trim() ? { pincode: updates.pincode.trim() } : {}),
        }),
      });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, refreshCurrentSession]
  );

  const addAreaAdmin = useCallback(
    async (
      email: string,
      assignedAreasInput: string | string[],
      memberId?: string
    ) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        throw new Error("Only a Super Admin can assign Area Admins.");
      }
      const target = members.find(
        (member) => member.id === memberId || member.backendUserId === memberId || member.email.trim().toLowerCase() === email.trim().toLowerCase()
      );
      if (!target?.backendUserId) throw new Error("Select an existing registered member account.");
      const values = Array.isArray(assignedAreasInput) ? assignedAreasInput : [assignedAreasInput];
      const assignedAreas = [...new Set(values.map((area) => area.trim()).filter(Boolean))];
      if (assignedAreas.length === 0) throw new Error("Assign at least one active area.");
      const path = "/admin/area-admins/" + encodeURIComponent(target.backendUserId) + "/areas";
      await apiRequest(path, { method: "PUT", body: JSON.stringify({ areas: assignedAreas }) });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, members, refreshCurrentSession]
  );

  const assignAreasToExecutive = useCallback(
    async (id: string, nextAreasInput: string[]) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        throw new Error("Only a Super Admin can assign Area Admin areas.");
      }
      const cleanAreas = [...new Set(nextAreasInput.map((area) => area.trim()).filter(Boolean))];
      if (cleanAreas.length === 0) {
        throw new Error("Assign at least one active area.");
      }
      const path = "/admin/area-admins/" + encodeURIComponent(id) + "/areas";
      await apiRequest(path, {
        method: "PUT",
        body: JSON.stringify({ areas: cleanAreas }),
      });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, refreshCurrentSession]
  );

  const reassignAreaExecutive = useCallback(
    async (id: string, assignedDistrict: string, assignedArea: string) => {
      void assignedDistrict;
      await assignAreasToExecutive(id, [assignedArea]);
    },
    [assignAreasToExecutive]
  );

  const removeAreaExecutive = useCallback(
    async (id: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") throw new Error("Only a Super Admin can remove an Area Admin.");
      await apiRequest("/admin/area-admins/" + encodeURIComponent(id), { method: "DELETE" });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, refreshCurrentSession]
  );

  const toggleAreaAdmin = useCallback(
    async (id: string) => {
      if (activeAdmin?.role !== "SUPER_ADMIN") throw new Error("Only a Super Admin can change Area Admin status.");
      const target = areaAdmins.find((admin) => admin.id === id);
      if (!target) throw new Error("Area Admin not found.");
      await apiRequest("/admin/area-admins/" + encodeURIComponent(id) + "/status", {
        method: "PATCH",
        body: JSON.stringify({ status: target.active ? "SUSPENDED" : "ACTIVE" }),
      });
      await refreshCurrentSession();
    },
    [activeAdmin?.role, areaAdmins, refreshCurrentSession]
  );

  const createMeeting = useCallback(
    async (
      input: MeetingFormInput,
      posterTemplate: PosterTemplateId,
      customLogoUrl?: string,
      extra?: {
        startTime?: string;
        endTime?: string;
        imageUrl?: string;
        imageDocumentId?: string | null;
        areas?: string[];
        logoDocumentId?: string | null;
        createdByRole?: AdminRole;
        createdByName?: string;
      }
    ) => {
      if (!activeAdmin || !["SUPER_ADMIN", "ADMIN", "AREA_ADMIN"].includes(activeAdmin.role)) {
        throw new Error("An administrator session is required to create meetings.");
      }
      const [defaultStart = "", defaultEnd = ""] = input.time.split(/\s*(?:\u2013|-)\s*/);
      const startTime = extra?.startTime ?? defaultStart.trim();
      const endTime = extra?.endTime ?? defaultEnd.trim();
      const meetingAreas = [...new Set(extra?.areas?.length ? extra.areas : [input.area])];
      const activeAreaRecords = getUniqueAreaRecords(areas);
      const areaRecords = meetingAreas.map((name) =>
        name === "All Tamil Nadu"
          ? undefined
          : activeAreaRecords.find((item) => item.name === name)
      );
      if (meetingAreas.some((name, index) => name !== "All Tamil Nadu" && !areaRecords[index])) {
        throw new Error("Select active areas.");
      }
      if (meetingAreas.includes("All Tamil Nadu") && meetingAreas.length > 1) {
        throw new Error("A statewide meeting cannot be combined with selected areas.");
      }
      const primaryArea = meetingAreas[0];
      const district = areaRecords[0]?.districtName ?? "All Tamil Nadu";
      const { meeting } = await apiRequest<{ meeting: ApiMeeting }>("/meetings", {
        method: "POST",
        body: JSON.stringify({
          title: input.title,
          date: input.date,
          startTime,
          endTime,
          venue: input.venue,
          address: input.address,
          district,
          area: primaryArea,
          areas: meetingAreas,
          description: input.description,
          agenda: input.agendaText
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean),
          additionalDetails: input.additionalDetails,
          posterTemplate,
          ...(customLogoUrl && !customLogoUrl.startsWith("data:")
            ? { customLogoUrl }
            : {}),
          ...(extra && Object.prototype.hasOwnProperty.call(extra, "logoDocumentId")
            ? { customLogoDocumentId: extra.logoDocumentId }
            : {}),
          ...(extra?.imageUrl && !extra.imageUrl.startsWith("data:")
            ? { imageUrl: extra.imageUrl }
            : {}),
          ...(extra && Object.prototype.hasOwnProperty.call(extra, "imageDocumentId")
            ? { imageDocumentId: extra.imageDocumentId }
            : {}),
          targetAudience:
            input.targetAudience ?? "ALL_MEMBERS_AND_EXECUTIVES",
        }),
      });
      const created = mapMeeting({
        ...meeting,
        createdBy: {
          id: activeAdmin.id,
          ownerName: activeAdmin.name,
          role: activeAdmin.role,
        },
      });
      await refreshCurrentSession();
      return created;
    },
    [activeAdmin, areas, refreshCurrentSession]
  );

  // Normal hostel owner members cannot arrange/schedule meetings; only Area Executive Admins / Admins can.
  const createOwnerMeeting = useCallback(
    (
      _input: OwnerMeetingFormInput,
      _posterTemplate: PosterTemplateId,
      _customLogoUrl?: string
    ) => {
      void _input;
      void _posterTemplate;
      void _customLogoUrl;
      return null;
    },
    []
  );

  const updateMeeting = useCallback(
    async (
      meetingId: string,
      input: MeetingFormInput,
      posterTemplate: PosterTemplateId,
      customLogoUrl?: string,
      extra?: {
        startTime?: string;
        endTime?: string;
        imageUrl?: string;
        imageDocumentId?: string | null;
        areas?: string[];
        logoDocumentId?: string | null;
      }
    ) => {
      if (!activeAdmin) throw new Error("An administrator session is required.");
      const existing = meetings.find((meeting) => meeting.id === meetingId);
      if (!existing) throw new Error("Meeting not found.");
      if (activeAdmin.role !== "SUPER_ADMIN" && isMeetingLockedFromEdits(existing, activeAdmin.id)) {
        throw new Error("Only the meeting scheduler or a Super Admin may edit this meeting.");
      }
      if (activeAdmin.role !== "SUPER_ADMIN" && existing.status !== "Upcoming") {
        throw new Error("This meeting can no longer be edited.");
      }
      const meetingAreas = [...new Set(extra?.areas?.length ? extra.areas : [input.area])];
      const activeAreaRecords = getUniqueAreaRecords(areas);
      if (meetingAreas.some((name) => name !== "All Tamil Nadu" && !activeAreaRecords.some((item) => item.name === name))) {
        throw new Error("Select active areas.");
      }
      if (meetingAreas.includes("All Tamil Nadu") && meetingAreas.length > 1) {
        throw new Error("A statewide meeting cannot be combined with selected areas.");
      }
      if (activeAdmin.role === "AREA_ADMIN" && meetingAreas.some((name) => !activeAdmin.assignedAreas?.includes(name))) {
        throw new Error("Meeting is outside your assigned area.");
      }
      const primaryArea = meetingAreas[0];
      const area = activeAreaRecords.find((item) => item.name === primaryArea);
      const [defaultStart = "", defaultEnd = ""] = input.time.split(/\s*(?:\u2013|-)\s*/);
      await apiRequest("/meetings/" + encodeURIComponent(meetingId), {
        method: "PATCH",
        body: JSON.stringify({
          title: input.title,
          date: input.date,
          startTime: extra?.startTime ?? defaultStart.trim(),
          endTime: extra?.endTime ?? defaultEnd.trim(),
          venue: input.venue,
          address: input.address,
          district: area?.districtName ?? "All Tamil Nadu",
          area: primaryArea,
          areas: meetingAreas,
          description: input.description,
          agenda: input.agendaText.split("\n").map((item) => item.trim()).filter(Boolean),
          additionalDetails: input.additionalDetails,
          targetAudience: input.targetAudience ?? existing.targetAudience,
          posterTemplate,
          ...(extra && Object.prototype.hasOwnProperty.call(extra, "logoDocumentId")
            ? { customLogoDocumentId: extra.logoDocumentId }
            : {}),
          ...(customLogoUrl && !customLogoUrl.startsWith("data:") ? { customLogoUrl } : {}),
          ...(extra?.imageUrl && !extra.imageUrl.startsWith("data:") ? { imageUrl: extra.imageUrl } : {}),
          ...(extra && Object.prototype.hasOwnProperty.call(extra, "imageDocumentId")
            ? { imageDocumentId: extra.imageDocumentId }
            : {}),
        }),
      });
      await refreshCurrentSession();
    },
    [activeAdmin, areas, meetings, refreshCurrentSession]
  );

  const cancelMeeting = useCallback(
    async (meetingId: string) => {
      if (!activeAdmin) throw new Error("An administrator session is required.");
      const existing = meetings.find((meeting) => meeting.id === meetingId);
      if (!existing) throw new Error("Meeting not found.");
      if (activeAdmin.role !== "SUPER_ADMIN" && isMeetingLockedFromEdits(existing, activeAdmin.id)) {
        throw new Error("Only the meeting scheduler or a Super Admin may cancel this meeting.");
      }
      if (existing.status !== "Upcoming") throw new Error("This meeting can no longer be cancelled.");
      await apiRequest("/meetings/" + encodeURIComponent(meetingId) + "/cancel", { method: "POST", body: JSON.stringify({}) });
      await refreshCurrentSession();
    },
    [activeAdmin, meetings, refreshCurrentSession]
  );

  const updateAttendanceStatus = useCallback(
    async (
      meetingId: string,
      memberId: string,
      status: AttendanceStatus,
      reason: string
    ) => {
      const meeting = meetings.find((item) => item.id === meetingId);
      if (!meeting || !canManageMeetingAttendance(meeting, activeAdmin)) {
        throw new Error("You do not have permission to update attendance.");
      }
      const member = members.find((item) => item.id === memberId || item.backendUserId === memberId);
      if (!member?.backendUserId) throw new Error("Active member not found.");
      const path = "/meetings/" + encodeURIComponent(meetingId) + "/attendance/" + encodeURIComponent(member.backendUserId);
      await apiRequest(path, { method: "PUT", body: JSON.stringify({ status, reason }) });
      await refreshCurrentSession();
    },
    [activeAdmin, meetings, members, refreshCurrentSession]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    await apiRequest(
      `/me/notifications/${encodeURIComponent(id)}/read`,
      { method: "PATCH" }
    );
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsReadForMember = useCallback(
    async (member: MemberAccount) => {
      void member;
      await apiRequest("/me/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    },
    []
  );

  const markAllNotificationsReadForAdmin = useCallback(async (admin: AdminUser) => {
    void admin;
    await apiRequest("/me/notifications/read-all", { method: "POST" });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const submitMemberLicense = useCallback(
    async (
      memberId: string,
      type: LicenseType,
      hostelId: string,
      input: {
        licenseNumber: string;
        issueDate: string;
        expiryDate: string;
        fileName: string;
        fileSize: number;
        mimeType: string;
        fileKey?: string;
        previewUrl?: string;
      }
    ): Promise<{ ok: true; isRenewal: boolean } | { ok: false; error: string }> => {
      try {
        const target = members.find((item) => item.id === memberId || item.backendUserId === memberId);
        if (!target?.backendUserId) throw new Error("Member record not found.");
        if (!input.fileKey) throw new Error("Select the license document again before submitting.");
        const latestHostels = await portalService.listHostels();
        const ownerIds = new Set(
          [target.backendUserId, target.id].filter(Boolean)
        );
        const hostel = latestHostels.find(
          (item) => item.id === hostelId && ownerIds.has(item.ownerId)
        );
        if (!hostel) {
          throw new Error("This hostel branch was not found for your account.");
        }
        const category = hostel.category ?? inferHostelCategory(target);
        if (type === "SINGLE_WINDOW" && category !== "WOMENS") {
          throw new Error("Single Window License is required only for Women's Hostels.");
        }
        const existing =
          hostels.find((item) => item.id === hostel.id)?.licenses?.[type] ??
          (hostel.isPrimaryBranch ? target.licenses?.[type] : undefined);
        const isRenewal = Boolean(existing?.history.some((entry) => entry.action === "APPROVED" || entry.action === "RENEWAL_APPROVED"));
        const document = await hostelService.uploadHostelDocument(hostel.id, "hostelLicence", input.fileKey);
        const path = "/hostels/" + encodeURIComponent(hostel.id) + "/licenses";
        const requestPath = isRenewal && existing?.backendLicenseId ? path + "/" + encodeURIComponent(existing.backendLicenseId) + "/renew" : path;
        try {
          await apiRequest(requestPath, {
            method: "POST",
            body: JSON.stringify({ type, licenseNumber: input.licenseNumber.trim(), issueDate: input.issueDate, expiryDate: input.expiryDate, documentId: document.id }),
          });
        } catch (error) {
          try {
            await hostelService.deleteHostelDocument(document.id);
          } catch (cleanupError) {
            console.error("Could not clean up an unattached hostel license document.", cleanupError);
          }
          throw error;
        }
        await refreshCurrentSession();
        return { ok: true, isRenewal };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Could not submit license." };
      }
    },
    [hostels, members, refreshCurrentSession]
  );

  const approveFirstTimeLicense = useCallback(
    async (memberId: string, type: LicenseType, hostelId: string) => {
      const target = members.find((item) => item.id === memberId);
      const primaryLicense = target?.licenses?.[type];
      const license =
        hostels.find((item) => item.id === hostelId)?.licenses?.[type] ??
        (primaryLicense?.backendHostelId === hostelId ? primaryLicense : undefined);
      if (!target || !license?.backendHostelId || !license.backendLicenseId) {
        return { ok: false as const, error: "The saved license record was not found." };
      }
      try {
        const path = "/hostels/" + encodeURIComponent(license.backendHostelId) + "/licenses/" + encodeURIComponent(license.backendLicenseId) + "/review";
        await apiRequest(path, { method: "POST", body: JSON.stringify({ decision: "APPROVED" }) });
        await refreshCurrentSession();
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: error instanceof Error ? error.message : "Could not approve license." };
      }
    },
    [hostels, members, refreshCurrentSession]
  );

  const rejectFirstTimeLicense = useCallback(
    async (memberId: string, type: LicenseType, hostelId: string, reason: string) => {
      const target = members.find((item) => item.id === memberId);
      const primaryLicense = target?.licenses?.[type];
      const license =
        hostels.find((item) => item.id === hostelId)?.licenses?.[type] ??
        (primaryLicense?.backendHostelId === hostelId ? primaryLicense : undefined);
      if (!target || !license?.backendHostelId || !license.backendLicenseId) {
        return { ok: false as const, error: "The saved license record was not found." };
      }
      if (!reason.trim()) return { ok: false as const, error: "A rejection reason is required." };
      try {
        const path = "/hostels/" + encodeURIComponent(license.backendHostelId) + "/licenses/" + encodeURIComponent(license.backendLicenseId) + "/review";
        await apiRequest(path, { method: "POST", body: JSON.stringify({ decision: "REJECTED", reason: reason.trim() }) });
        await refreshCurrentSession();
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: error instanceof Error ? error.message : "Could not reject license." };
      }
    },
    [hostels, members, refreshCurrentSession]
  );

  const approveRenewalLicense = useCallback(
    async (memberId: string, type: LicenseType, hostelId: string) => {
      const target = members.find((item) => item.id === memberId);
      const primaryLicense = target?.licenses?.[type];
      const license =
        hostels.find((item) => item.id === hostelId)?.licenses?.[type] ??
        (primaryLicense?.backendHostelId === hostelId ? primaryLicense : undefined);
      if (!target || !license?.backendHostelId || !license.backendLicenseId) {
        return { ok: false as const, error: "The saved license record was not found." };
      }
      try {
        const path = "/hostels/" + encodeURIComponent(license.backendHostelId) + "/licenses/" + encodeURIComponent(license.backendLicenseId) + "/review";
        await apiRequest(path, { method: "POST", body: JSON.stringify({ decision: "APPROVED" }) });
        await refreshCurrentSession();
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: error instanceof Error ? error.message : "Could not approve renewal." };
      }
    },
    [hostels, members, refreshCurrentSession]
  );

  const rejectRenewalLicense = useCallback(
    async (memberId: string, type: LicenseType, hostelId: string, reason: string) => {
      const target = members.find((item) => item.id === memberId);
      const primaryLicense = target?.licenses?.[type];
      const license =
        hostels.find((item) => item.id === hostelId)?.licenses?.[type] ??
        (primaryLicense?.backendHostelId === hostelId ? primaryLicense : undefined);
      if (!target || !license?.backendHostelId || !license.backendLicenseId) {
        return { ok: false as const, error: "The saved license record was not found." };
      }
      if (!reason.trim()) return { ok: false as const, error: "A rejection reason is required." };
      try {
        const path = "/hostels/" + encodeURIComponent(license.backendHostelId) + "/licenses/" + encodeURIComponent(license.backendLicenseId) + "/review";
        await apiRequest(path, { method: "POST", body: JSON.stringify({ decision: "REJECTED", reason: reason.trim() }) });
        await refreshCurrentSession();
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: error instanceof Error ? error.message : "Could not reject renewal." };
      }
    },
    [hostels, members, refreshCurrentSession]
  );

  const uploadAreaAdminDocument = useCallback(
    async (
      input: AreaAdminDocUploadInput
    ): Promise<
      | { ok: true }
      | { ok: false; error: string }
    > => {
      if (!activeAdmin || activeAdmin.role !== "AREA_ADMIN") {
        return {
          ok: false,
          error: "Only signed-in Area Executive Admins can upload My Documents.",
        };
      }
      try {
        await portalService.submitAreaDocument({
          ...input,
          area: activeAdmin.assignedArea ?? input.area ?? "",
        });
        await refreshCurrentSession();
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "Could not upload document.",
        };
      }
    },
    [activeAdmin, refreshCurrentSession]
  );

  const renewAreaAdminDocument = useCallback(
    async (
      docId: string,
      input: AreaAdminDocUploadInput
    ): Promise<
      | { ok: true }
      | { ok: false; error: string }
    > => {
      if (!activeAdmin || activeAdmin.role !== "AREA_ADMIN") {
        return {
          ok: false,
          error: "Only signed-in Area Executive Admins can renew their documents.",
        };
      }
      const existing = areaAdminDocuments.find((d) => d.id === docId);
      if (!existing) {
        return { ok: false, error: "Document record not found." };
      }
      const isOwner =
        existing.areaAdminId === activeAdmin.id ||
        existing.areaAdminEmail.trim().toLowerCase() ===
          activeAdmin.email.trim().toLowerCase();
      if (!isOwner) {
        return {
          ok: false,
          error: "You can only renew documents belonging to your Area Admin account.",
        };
      }
      try {
        await portalService.renewAreaDocument(docId, input);
        await refreshCurrentSession();
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "Could not renew document.",
        };
      }
    },
    [activeAdmin, areaAdminDocuments, refreshCurrentSession]
  );

  const approveAreaAdminDocument = useCallback(
    async (docId: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!activeAdmin || activeAdmin.role !== "SUPER_ADMIN") {
        return {
          ok: false,
          error:
            "Only Super Admin can approve Area Admin document submissions.",
        };
      }
      const existing = areaAdminDocuments.find((d) => d.id === docId);
      if (!existing) {
        return { ok: false, error: "Area Admin document record not found." };
      }
      if (existing.status !== "PENDING") {
        return {
          ok: false,
          error: "Only Pending submissions can be approved.",
        };
      }
      try {
        await portalService.reviewAreaDocument(docId, "APPROVED");
        await refreshCurrentSession();
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "Could not approve document.",
        };
      }
    },
    [activeAdmin, areaAdminDocuments, refreshCurrentSession]
  );

  const rejectAreaAdminDocument = useCallback(
    async (
      docId: string,
      reason: string
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (!activeAdmin || activeAdmin.role !== "SUPER_ADMIN") {
        return {
          ok: false,
          error:
            "Only Super Admin can reject Area Admin document submissions.",
        };
      }
      const existing = areaAdminDocuments.find((d) => d.id === docId);
      if (!existing) {
        return { ok: false, error: "Area Admin document record not found." };
      }
      if (existing.status !== "PENDING") {
        return {
          ok: false,
          error: "Only Pending submissions can be rejected.",
        };
      }
      if (!reason.trim()) {
        return { ok: false, error: "A rejection reason is required." };
      }
      try {
        await portalService.reviewAreaDocument(docId, "REJECTED", reason.trim());
        await refreshCurrentSession();
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : "Could not reject document.",
        };
      }
    },
    [activeAdmin, areaAdminDocuments, refreshCurrentSession]
  );

  const value = useMemo<PortalContextValue>(
    () => ({
      members,
      districts,
      areas,
      activeMember,
      activeApplication,
      isRestoringSession,
      hostels,
      activeMemberHostels,
      meetings,
      attendance,
      areaAdmins,
      administrators,
      activeAdmin,
      notifications,
      areaAdminDocuments,
      getDocumentMetaWithMemoryPreview,
      submitRegistrationApplication,
      signInMember,
      signOutMember,
      updateActiveMemberProfile,
      updateActiveMemberDocuments,
      addHostel,
      updateHostel,
      signInAdmin,
      updateAdminProfile,
      signOutAdmin,
      approveMemberApplication,
      rejectMemberApplication,
      suspendMemberAccount,
      reinstateMemberAccount,
      addDistrict,
      addArea,
      updateArea,
      addAreaAdmin,
      assignAreasToExecutive,
      reassignAreaExecutive,
      removeAreaExecutive,
      toggleAreaAdmin,
      createMeeting,
      createOwnerMeeting,
      updateMeeting,
      cancelMeeting,
      updateAttendanceStatus,
      markNotificationRead,
      markAllNotificationsReadForMember,
      markAllNotificationsReadForAdmin,
      refreshNotifications,
      refreshMeetings,
      refreshCurrentSession,
      submitMemberLicense,
      approveFirstTimeLicense,
      rejectFirstTimeLicense,
      approveRenewalLicense,
      rejectRenewalLicense,
      uploadAreaAdminDocument,
      renewAreaAdminDocument,
      approveAreaAdminDocument,
      rejectAreaAdminDocument,
    }),
    [
      members,
      districts,
      areas,
      activeMember,
      activeApplication,
      isRestoringSession,
      hostels,
      activeMemberHostels,
      meetings,
      attendance,
      areaAdmins,
      administrators,
      activeAdmin,
      notifications,
      areaAdminDocuments,
      getDocumentMetaWithMemoryPreview,
      submitRegistrationApplication,
      signInMember,
      signOutMember,
      updateActiveMemberProfile,
      updateActiveMemberDocuments,
      addHostel,
      updateHostel,
      signInAdmin,
      updateAdminProfile,
      signOutAdmin,
      approveMemberApplication,
      rejectMemberApplication,
      suspendMemberAccount,
      reinstateMemberAccount,
      addDistrict,
      addArea,
      updateArea,
      addAreaAdmin,
      assignAreasToExecutive,
      reassignAreaExecutive,
      removeAreaExecutive,
      toggleAreaAdmin,
      createMeeting,
      createOwnerMeeting,
      updateMeeting,
      cancelMeeting,
      updateAttendanceStatus,
      markNotificationRead,
      markAllNotificationsReadForMember,
      markAllNotificationsReadForAdmin,
      refreshNotifications,
      refreshMeetings,
      refreshCurrentSession,
      submitMemberLicense,
      approveFirstTimeLicense,
      rejectFirstTimeLicense,
      approveRenewalLicense,
      rejectRenewalLicense,
      uploadAreaAdminDocument,
      renewAreaAdminDocument,
      approveAreaAdminDocument,
      rejectAreaAdminDocument,
    ]
  );

  return (
    <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error("usePortal must be used within a PortalProvider");
  }
  return ctx;
}
