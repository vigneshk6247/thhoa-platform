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
import {
  ANNUAL_DEMO_MEMBERSHIP_FEE,
  ELITE_DEMO_MEMBERSHIP_FEE,
  seedAdminUsers,
  seedAreaAdmins,
  seedAreas,
  seedAttendanceRecords,
  seedDemoMembers,
  seedDistricts,
  seedHostels,
  seedMeetings,
  seedNotifications,
} from "@/data/portalMockData";
import {
  build30DayLicenseNotifications,
  inferHostelCategory,
  LICENSE_LABELS,
} from "@/lib/licenseHelpers";
import {
  buildAreaCertificateNumber,
  buildLicenceExpiryNotifications,
  createAreaAssignmentAdminNotifications,
  createMeetingNotificationsForArea,
  createRegistrationNotifications,
  filterMembersByArea,
  formatAdminAssignedAreas,
  getAdminAssignedAreas,
  getScopedAdminNotifications,
  getScopedMemberNotifications,
  isAreaCoveredByAdmin,
  isLicenceExpired,
  isMeetingLockedFromEdits,
  isMemberApproved,
  normalizeAreaKey,
  resolveDistrictForArea,
  resolveLinkedMemberForAdmin,
  resolveMemberAssociationRole,
  updateMembershipStatusRecord,
} from "@/lib/portalHelpers";
import {
  createStarterAreaAdminDocuments,
  mockAreaAdminDocuments,
} from "@/data/mockAreaAdminDocuments";
import { authService } from "@/services/auth.service";
import {
  areaDocumentService,
  type AreaAdminDocUploadInput,
} from "@/services/areaDocument.service";
import { hostelService, MAX_HOSTEL_PHOTOS } from "@/services/hostel.service";
import { meetingService } from "@/services/meeting.service";
import { membershipService } from "@/services/membership.service";
import { paymentService, type DemoPaymentResult } from "@/services/payment.service";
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
  LicenseHistoryEntry,
  LicenseType,
  MeetingRecord,
  MemberAccount,
  MemberNotification,
  OwnerRegistrationDraft,
  PosterTemplateId,
  SubscriptionTier,
  UploadedDocumentMeta,
} from "@/types/portal";

const LOCAL_STORAGE_KEY = "tnhoa_portal_v3";

interface PersistedDemoState {
  members: MemberAccount[];
  districts: DistrictRecord[];
  areas: AreaRecord[];
  activeMemberId: string | null;
  activeApplicationId: string | null;
  hostels: HostelRecord[];
  meetings: MeetingRecord[];
  attendance: AttendanceRecord[];
  areaAdmins: AreaAdminAssignment[];
  activeAdmin: AdminUser | null;
  notifications: MemberNotification[];
  areaAdminDocuments?: AreaAdminDocumentRecord[];
}

interface PortalContextValue {
  members: MemberAccount[];
  districts: DistrictRecord[];
  areas: AreaRecord[];
  activeMember: MemberAccount | null;
  activeApplication: MemberAccount | null;
  hostels: HostelRecord[];
  activeMemberHostels: HostelRecord[];
  meetings: MeetingRecord[];
  attendance: AttendanceRecord[];
  areaAdmins: AreaAdminAssignment[];
  activeAdmin: AdminUser | null;
  notifications: MemberNotification[];
  areaAdminDocuments: AreaAdminDocumentRecord[];
  getDocumentMetaWithMemoryPreview: (
    member: MemberAccount
  ) => Partial<Record<DocumentKind, UploadedDocumentMeta>>;
  submitRegistrationApplication: (
    draft: OwnerRegistrationDraft,
    password: string,
    documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>,
    initialLicenses?: Partial<Record<LicenseType, HostelLicenseRecord>>
  ) => MemberAccount;
  processDemoPayment: (
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ) => Promise<DemoPaymentResult | null>;
  signInMember: (
    email: string,
    password: string
  ) => Promise<{ ok: true; member: MemberAccount } | { ok: false; error: string }>;
  signOutMember: () => void;
  updateActiveMemberProfile: (
    data: MemberProfileInput,
    passportDoc?: UploadedDocumentMeta
  ) => void;
  updateActiveMemberDocuments: (
    documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>
  ) => void;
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
  ) => HostelRecord | null;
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
  ) => void;
  signInAdmin: (
    email: string,
    password: string
  ) => Promise<{ ok: true; admin: AdminUser } | { ok: false; error: string }>;
  switchDemoAdminRole: (admin: AdminUser) => void;
  signOutAdmin: () => void;
  approveMemberApplication: (memberId: string) => void;
  rejectMemberApplication: (memberId: string, reason?: string) => void;
  suspendMemberAccount: (memberId: string) => void;
  reinstateMemberAccount: (memberId: string) => void;
  addDistrict: (name: string) => DistrictRecord;
  addArea: (
    districtId: string,
    name: string,
    code: string,
    description?: string
  ) => AreaRecord | null;
  updateArea: (
    areaId: string,
    updates: { name: string; code: string; description?: string }
  ) => void;
  addAreaAdmin: (
    name: string,
    email: string,
    assignedAreas: string | string[],
    phone?: string,
    assignedDistrict?: string,
    photo?: string,
    memberId?: string
  ) => void;
  assignAreasToExecutive: (id: string, nextAreas: string[]) => void;
  reassignAreaExecutive: (
    id: string,
    assignedDistrict: string,
    assignedArea: string
  ) => void;
  updateSubscriptionTier: (
    tier: SubscriptionTier,
    payment?: { paymentRef?: string; amountPaid?: number }
  ) => void;
  removeAreaExecutive: (id: string) => void;
  toggleAreaAdmin: (id: string) => void;
  createMeeting: (
    input: MeetingFormInput,
    posterTemplate: PosterTemplateId,
    customLogoUrl?: string,
    extra?: {
      startTime?: string;
      endTime?: string;
      imageUrl?: string;
      createdByRole?: AdminRole;
      createdByName?: string;
    }
  ) => MeetingRecord | null;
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
    extra?: { startTime?: string; endTime?: string; imageUrl?: string }
  ) => void;
  cancelMeeting: (meetingId: string) => void;
  updateAttendanceStatus: (
    meetingId: string,
    memberId: string,
    status: AttendanceStatus
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsReadForMember: (member: MemberAccount) => void;
  markAllNotificationsReadForAdmin: (admin: AdminUser) => void;
  submitMemberLicense: (
    memberId: string,
    type: LicenseType,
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
  ) => { ok: true; isRenewal: boolean } | { ok: false; error: string };
  approveFirstTimeLicense: (
    memberId: string,
    type: LicenseType
  ) => { ok: true } | { ok: false; error: string };
  rejectFirstTimeLicense: (
    memberId: string,
    type: LicenseType,
    reason: string
  ) => { ok: true } | { ok: false; error: string };
  approveRenewalLicense: (
    memberId: string,
    type: LicenseType
  ) => { ok: true } | { ok: false; error: string };
  rejectRenewalLicense: (
    memberId: string,
    type: LicenseType,
    reason: string
  ) => { ok: true } | { ok: false; error: string };
  ensureStarterDocsForAreaAdmin: (admin: AdminUser) => void;
  uploadAreaAdminDocument: (
    input: AreaAdminDocUploadInput
  ) =>
    | { ok: true; doc: AreaAdminDocumentRecord }
    | { ok: false; error: string };
  renewAreaAdminDocument: (
    docId: string,
    input: AreaAdminDocUploadInput
  ) =>
    | { ok: true; doc: AreaAdminDocumentRecord }
    | { ok: false; error: string };
  approveAreaAdminDocument: (
    docId: string
  ) => { ok: true } | { ok: false; error: string };
  rejectAreaAdminDocument: (
    docId: string,
    reason: string
  ) => { ok: true } | { ok: false; error: string };
  resetDemoState: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [members, setMembers] = useState<MemberAccount[]>(seedDemoMembers);
  const [districts, setDistricts] = useState<DistrictRecord[]>(seedDistricts);
  const [areas, setAreas] = useState<AreaRecord[]>(seedAreas);
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [activeApplicationId, setActiveApplicationId] = useState<string | null>(
    null
  );
  const [hostels, setHostels] = useState<HostelRecord[]>(seedHostels);
  const [meetings, setMeetings] = useState<MeetingRecord[]>(seedMeetings);
  const [attendance, setAttendance] =
    useState<AttendanceRecord[]>(seedAttendanceRecords);
  const [areaAdmins, setAreaAdmins] =
    useState<AreaAdminAssignment[]>(seedAreaAdmins);
  const [activeAdmin, setActiveAdmin] = useState<AdminUser | null>(null);
  const [areaAdminDocuments, setAreaAdminDocuments] = useState<
    AreaAdminDocumentRecord[]
  >(mockAreaAdminDocuments);
  const [notifications, setNotifications] = useState<MemberNotification[]>(() => [
    ...build30DayLicenseNotifications(
      seedDemoMembers,
      seedAreaAdmins,
      seedNotifications
    ),
    ...seedNotifications,
  ]);
  const [hydrated, setHydrated] = useState(false);

  // Strictly in-memory only — NEVER persisted to localStorage
  const credentialsRef = useRef<Map<string, string>>(new Map());
  const inMemoryPreviewsRef = useRef<
    Map<string, Partial<Record<DocumentKind, string>>>
  >(new Map());
  const skipNextPersistRef = useRef(false);

  const applyHydratedState = useCallback(
    (parsed: Partial<PersistedDemoState>) => {
      let nextMembers = members;
      if (Array.isArray(parsed.members)) {
        nextMembers = parsed.members;
        setMembers(nextMembers);
      }
      if (Array.isArray(parsed.districts) && parsed.districts.length > 0) {
        setDistricts(parsed.districts);
      }
      if (Array.isArray(parsed.areas) && parsed.areas.length > 0) {
        setAreas(parsed.areas);
      }
      if (parsed.activeMemberId !== undefined) {
        setActiveMemberId(parsed.activeMemberId);
      }
      if (parsed.activeApplicationId !== undefined) {
        setActiveApplicationId(parsed.activeApplicationId);
      }
      if (Array.isArray(parsed.hostels)) {
        const existingHostelIds = new Set(parsed.hostels.map((h) => h.id));
        const missingSeedHostels = seedHostels.filter(
          (seed) => !existingHostelIds.has(seed.id)
        );
        setHostels([...parsed.hostels, ...missingSeedHostels]);
      }
      if (Array.isArray(parsed.meetings)) {
        setMeetings(parsed.meetings);
      }
      if (Array.isArray(parsed.attendance)) {
        setAttendance(parsed.attendance);
      }
      const nextAreaAdmins = Array.isArray(parsed.areaAdmins)
        ? parsed.areaAdmins
        : seedAreaAdmins;
      if (Array.isArray(parsed.areaAdmins)) {
        setAreaAdmins(nextAreaAdmins);
      }
      if (parsed.activeAdmin !== undefined) {
        const baseAdmin = parsed.activeAdmin
          ? (seedAdminUsers.find((u) => u.id === parsed.activeAdmin?.id) ??
            parsed.activeAdmin)
          : null;
        const liveExec =
          baseAdmin && baseAdmin.role === "AREA_ADMIN"
            ? nextAreaAdmins.find(
                (e) =>
                  e.id === baseAdmin.id ||
                  e.email.trim().toLowerCase() ===
                    baseAdmin.email.trim().toLowerCase()
              )
            : undefined;
        const hydratedAdmin: AdminUser | null =
          baseAdmin && liveExec
            ? {
                ...baseAdmin,
                assignedArea: liveExec.assignedArea,
                assignedAreas: liveExec.assignedAreas ?? [liveExec.assignedArea],
                assignedDistrict: liveExec.assignedDistrict,
                assignedDistricts: liveExec.assignedDistricts,
                title: `Area Executive Admin — ${formatAdminAssignedAreas(liveExec)}`,
              }
            : baseAdmin;
        setActiveAdmin(hydratedAdmin);
      }
      if (
        Array.isArray(parsed.areaAdminDocuments) &&
        parsed.areaAdminDocuments.length > 0
      ) {
        setAreaAdminDocuments(parsed.areaAdminDocuments);
      }
      const baseNotifs = Array.isArray(parsed.notifications)
        ? parsed.notifications
        : seedNotifications;
      const expiryNotifs = buildLicenceExpiryNotifications(
        nextMembers,
        nextAreaAdmins,
        baseNotifs
      );
      const lic30Notifs = build30DayLicenseNotifications(
        nextMembers,
        nextAreaAdmins,
        [...expiryNotifs, ...baseNotifs]
      );
      if (
        Array.isArray(parsed.notifications) ||
        expiryNotifs.length > 0 ||
        lic30Notifs.length > 0
      ) {
        setNotifications([...lic30Notifs, ...expiryNotifs, ...baseNotifs]);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedDemoState>;
          applyHydratedState(parsed);
        } else {
          const initial30 = build30DayLicenseNotifications(
            seedDemoMembers,
            seedAreaAdmins,
            seedNotifications
          );
          if (initial30.length > 0) {
            setNotifications([...initial30, ...seedNotifications]);
          }
        }
      } catch {
        // Ignore storage read errors
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, [applyHydratedState]);

  // Keep open tabs in sync live when localStorage updates in another tab
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LOCAL_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as Partial<PersistedDemoState>;
        skipNextPersistRef.current = true;
        applyHydratedState(parsed);
      } catch {
        // Ignore malformed cross-tab updates
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [applyHydratedState]);

  useEffect(() => {
    if (!hydrated) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }

    const safePayload: PersistedDemoState = {
      members: members.map(membershipService.sanitizeMemberForStorage),
      districts,
      areas,
      activeMemberId,
      activeApplicationId,
      hostels,
      meetings,
      attendance,
      areaAdmins,
      activeAdmin,
      notifications,
      areaAdminDocuments,
    };

    try {
      window.localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(safePayload)
      );
    } catch {
      // Fallback: strip large data-URL images if localStorage quota is full so new members never fail to save
      try {
        const compactPayload: PersistedDemoState = {
          ...safePayload,
          members: safePayload.members.map((m) => ({
            ...m,
            ownerPhoto: m.ownerPhoto?.startsWith("data:")
              ? "/images/user-icon.webp"
              : m.ownerPhoto,
            documents: Object.fromEntries(
              Object.entries(m.documents).map(([k, d]) => [
                k,
                d ? { ...d, previewUrl: undefined } : d,
              ])
            ),
            licenses: m.licenses
              ? Object.fromEntries(
                  Object.entries(m.licenses).map(([k, lic]) => [
                    k,
                    lic
                      ? {
                          ...lic,
                          previewUrl: lic.previewUrl?.startsWith("data:")
                            ? undefined
                            : lic.previewUrl,
                          history: lic.history.map((h) => ({
                            ...h,
                            previewUrl: h.previewUrl?.startsWith("data:")
                              ? undefined
                              : h.previewUrl,
                          })),
                        }
                      : lic,
                  ])
                )
              : m.licenses,
          })),
          hostels: safePayload.hostels.map((h) => ({
            ...h,
            logoPreviewUrl: h.logoPreviewUrl?.startsWith("data:")
              ? undefined
              : h.logoPreviewUrl,
            buildingPhotoUrl: h.buildingPhotoUrl?.startsWith("data:")
              ? "/images/tem1.png"
              : h.buildingPhotoUrl,
            nameBoardPhotoUrl: h.nameBoardPhotoUrl?.startsWith("data:")
              ? "/images/post1.jpeg"
              : h.nameBoardPhotoUrl,
            photos: h.photos?.map((p) => ({
              ...p,
              previewUrl: p.previewUrl.startsWith("data:")
                ? "/images/tem1.png"
                : p.previewUrl,
            })),
          })),
          areaAdminDocuments: safePayload.areaAdminDocuments?.map((doc) => ({
            ...doc,
            previewUrl: doc.previewUrl?.startsWith("data:")
              ? undefined
              : doc.previewUrl,
            history: doc.history.map((h) => ({
              ...h,
              previewUrl: h.previewUrl?.startsWith("data:")
                ? undefined
                : h.previewUrl,
            })),
          })),
        };
        window.localStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify(compactPayload)
        );
      } catch {
        // Ignore unrecoverable storage errors
      }
    }
  }, [
    hydrated,
    members,
    districts,
    areas,
    activeMemberId,
    activeApplicationId,
    hostels,
    meetings,
    attendance,
    areaAdmins,
    activeAdmin,
    notifications,
    areaAdminDocuments,
  ]);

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
    return hostels.filter((h) => h.ownerId === activeMember.id);
  }, [hostels, activeMember]);

  const getDocumentMetaWithMemoryPreview = useCallback(
    (member: MemberAccount) => {
      const previewMap = inMemoryPreviewsRef.current.get(member.id) ?? {};
      const merged: Partial<Record<DocumentKind, UploadedDocumentMeta>> = {};
      for (const [k, doc] of Object.entries(member.documents)) {
        if (!doc) continue;
        const kind = k as DocumentKind;
        let fallbackPreview: string | undefined;
        if (kind === "passportPhoto" && member.ownerPhoto) {
          fallbackPreview = member.ownerPhoto;
        } else if (kind === "nameBoardPhoto" && member.isDemoSeed) {
          fallbackPreview = "/images/post1.jpeg";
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

  const submitRegistrationApplication = useCallback(
    (
      draft: OwnerRegistrationDraft,
      password: string,
      documents: Partial<Record<DocumentKind, UploadedDocumentMeta>>,
      initialLicenses?: Partial<Record<LicenseType, HostelLicenseRecord>>
    ) => {
      const created = membershipService.createPendingApplication(
        draft,
        documents,
        members,
        initialLicenses
      );

      credentialsRef.current.set(draft.email.trim().toLowerCase(), password);

      const previewEntries: Partial<Record<DocumentKind, string>> = {};
      for (const [k, doc] of Object.entries(documents)) {
        if (doc?.previewUrl) {
          previewEntries[k as DocumentKind] = doc.previewUrl;
        }
      }
      inMemoryPreviewsRef.current.set(created.id, previewEntries);

      setMembers((prev) => [
        created,
        ...prev.filter(
          (m) => m.email.trim().toLowerCase() !== draft.email.trim().toLowerCase()
        ),
      ]);

      setNotifications((prev) => {
        const regNotifs = createRegistrationNotifications(
          created,
          areaAdmins,
          prev
        );
        const expiryAlerts = buildLicenceExpiryNotifications(
          [created],
          areaAdmins,
          prev
        );
        const licAlerts = build30DayLicenseNotifications(
          [created],
          areaAdmins,
          [...regNotifs, ...expiryAlerts, ...prev]
        );
        return [...regNotifs, ...licAlerts, ...expiryAlerts, ...prev];
      });

      setActiveApplicationId(created.id);
      return created;
    },
    [areaAdmins, members]
  );

  const processDemoPayment = useCallback(
    async (outcome: "SUCCESS" | "FAILED" | "CANCELLED") => {
      if (!activeApplicationId) return null;
      const targetMember = members.find((m) => m.id === activeApplicationId);
      const expectedFee =
        targetMember?.subscriptionTier === "ELITE_LIFETIME"
          ? ELITE_DEMO_MEMBERSHIP_FEE
          : ANNUAL_DEMO_MEMBERSHIP_FEE;
      const result = await paymentService.simulatePayment(outcome, expectedFee);

      setMembers((prev) =>
        prev.map((m) => {
          if (m.id !== activeApplicationId) return m;
          if (result.paymentStatus === "SUCCESS") {
            return {
              ...m,
              paymentRef: result.paymentRef,
              paymentStatus: "SUCCESS",
              applicationStatus: "PENDING_APPROVAL",
              membershipStatus: "PENDING",
              paidAt: result.processedAt,
              amountPaid: result.amount,
              subscriptionActivatedAt: result.processedAt,
              ...(m.subscriptionTier === "ELITE_LIFETIME"
                ? { validityDate: "Lifetime" }
                : {}),
            };
          }
          return {
            ...m,
            paymentStatus: result.paymentStatus,
          };
        })
      );

      if (result.paymentStatus === "SUCCESS" && targetMember) {
        const updatedSnapshot: MemberAccount = {
          ...targetMember,
          paymentRef: result.paymentRef,
          paymentStatus: "SUCCESS",
          applicationStatus: "PENDING_APPROVAL",
          membershipStatus: "PENDING",
        };
        setNotifications((prev) => {
          const updatedReg = prev.map((n) =>
            n.category === "REGISTRATION" && n.memberId === targetMember.id
              ? {
                  ...n,
                  membershipStatus: "PENDING" as const,
                  timestamp: "Payment Done • Pending Review",
                }
              : n
          );
          const missingReg = createRegistrationNotifications(
            updatedSnapshot,
            areaAdmins,
            updatedReg
          );
          return [
            {
              id: `notif-${Date.now()}`,
              title: "Application Submitted & Payment Recorded (Demo)",
              message: `Demo payment reference ${result.paymentRef} received. Your membership application is currently under review.`,
              timestamp: "Just now",
              notificationDate: new Date().toISOString().slice(0, 10),
              read: false,
              type: "success",
              area: targetMember.area,
              targetMemberId: targetMember.id,
              targetRole: "MEMBER",
              category: "MEMBERSHIP",
            },
            ...missingReg,
            ...updatedReg,
          ];
        });
      }

      return result;
    },
    [activeApplicationId, areaAdmins, members]
  );

  const signInMember = useCallback(
    async (email: string, password: string) => {
      const res = await authService.authenticateMember(
        email,
        password,
        members,
        credentialsRef.current
      );
      if (res.ok) {
        setActiveMemberId(res.member.id);
      }
      return res;
    },
    [members]
  );

  const signOutMember = useCallback(() => {
    setActiveMemberId(null);
  }, []);

  const updateActiveMemberProfile = useCallback(
    (data: MemberProfileInput, passportDoc?: UploadedDocumentMeta) => {
      if (!activeMemberId) return;

      if (passportDoc?.previewUrl) {
        const existing = inMemoryPreviewsRef.current.get(activeMemberId) ?? {};
        inMemoryPreviewsRef.current.set(activeMemberId, {
          ...existing,
          passportPhoto: passportDoc.previewUrl,
        });
      }

      const matchedArea = areas.find(
        (a) => a.name.toLowerCase() === data.area.toLowerCase()
      );

      setMembers((prev) =>
        prev.map((m) => {
          if (m.id !== activeMemberId) return m;
          return {
            ...m,
            ownerName: data.ownerName,
            ownerPhoto: passportDoc?.previewUrl ?? m.ownerPhoto,
            phone: data.phone,
            email: data.email,
            hostelName: data.hostelName,
            hostelCategory: data.hostelCategory ?? m.hostelCategory,
            bedCapacity: data.bedCapacity,
            district: matchedArea?.districtName ?? m.district,
            area: data.area,
            address: data.address,
            pinCode: data.pinCode,
            documents: passportDoc
              ? { ...m.documents, passportPhoto: passportDoc }
              : m.documents,
          };
        })
      );
    },
    [activeMemberId, areas]
  );

  const updateActiveMemberDocuments = useCallback(
    (updatedDocs: Partial<Record<DocumentKind, UploadedDocumentMeta>>) => {
      if (!activeMemberId) return;

      const existingPreviews =
        inMemoryPreviewsRef.current.get(activeMemberId) ?? {};
      const nextPreviews: Partial<Record<DocumentKind, string>> = {
        ...existingPreviews,
      };
      for (const [k, doc] of Object.entries(updatedDocs)) {
        const kind = k as DocumentKind;
        if (doc?.previewUrl) {
          nextPreviews[kind] = doc.previewUrl;
        } else {
          delete nextPreviews[kind];
        }
      }
      inMemoryPreviewsRef.current.set(activeMemberId, nextPreviews);

      let updatedMemberSnapshot: MemberAccount | null = null;
      setMembers((prev) =>
        prev.map((m) => {
          if (m.id !== activeMemberId) return m;
          const nextOwnerPhoto =
            updatedDocs.passportPhoto?.previewUrl ?? m.ownerPhoto;
          const updated: MemberAccount = {
            ...m,
            ownerPhoto: nextOwnerPhoto,
            documents: updatedDocs,
          };
          updatedMemberSnapshot = updated;
          return updated;
        })
      );

      if (updatedMemberSnapshot) {
        const targetMember = updatedMemberSnapshot as MemberAccount;
        const expDate = targetMember.documents?.hostelLicence?.expiryDate;
        const memberPrefix = `notif-licence-exp-member-${targetMember.id}-`;
        const execPrefix = `notif-licence-exp-exec-${targetMember.id}-`;
        const superPrefix = `notif-licence-exp-super-${targetMember.id}-`;

        setNotifications((prev) => {
          // Clear previous expiry alerts for this member first
          const cleaned = prev.filter(
            (n) =>
              !n.id.startsWith(memberPrefix) &&
              !n.id.startsWith(execPrefix) &&
              !n.id.startsWith(superPrefix)
          );
          if (expDate && isLicenceExpired(expDate)) {
            const freshAlerts = buildLicenceExpiryNotifications(
              [targetMember],
              areaAdmins,
              cleaned
            );
            return [...freshAlerts, ...cleaned];
          }
          return cleaned;
        });
      }
    },
    [activeMemberId, areaAdmins]
  );

  const addHostel = useCallback(
    (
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
      if (!activeMember && activeAdmin?.role !== "AREA_ADMIN") {
        return null;
      }
      const linkedAdminMember =
        !activeMember && activeAdmin?.role === "AREA_ADMIN"
          ? resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members)
          : null;
      const actorMember = activeMember ?? linkedAdminMember;
      if (actorMember && !isMemberApproved(actorMember) && activeAdmin?.role !== "AREA_ADMIN") {
        return null;
      }

      const ownerId = actorMember?.id ?? activeAdmin!.id;
      const ownerName = actorMember?.ownerName ?? activeAdmin!.name;
      const ownerArea = actorMember?.area ?? activeAdmin!.assignedArea;
      const ownerDistrict =
        actorMember?.district ?? activeAdmin!.assignedDistrict ?? "Tamil Nadu";
      const baseMemNo =
        actorMember?.membershipNumber ??
        actorMember?.applicationRef ??
        activeAdmin?.memberIdNumber ??
        activeAdmin!.id;

      const normalizedTargetArea = normalizeAreaKey(data.area);
      const isSameArea =
        normalizedTargetArea === normalizeAreaKey(ownerArea) ||
        (activeAdmin?.role === "AREA_ADMIN" &&
          isAreaCoveredByAdmin(data.area, activeAdmin));
      const alreadyPaidForArea = hostels.some(
        (h) =>
          h.ownerId === ownerId &&
          normalizeAreaKey(h.area) === normalizedTargetArea &&
          (Boolean(h.paymentRef) || (h.feePaid ?? 0) > 0)
      );
      const isAreaFreeOrUnlocked = isSameArea || alreadyPaidForArea;

      // Free in member's registered/assigned area or already paid area; new outside area requires demo payment
      if (!isAreaFreeOrUnlocked && !payment?.paymentRef) {
        return null;
      }

      const resolvedArea =
        normalizedTargetArea === normalizeAreaKey(ownerArea)
          ? ownerArea
          : data.area.trim();
      const resolvedDistrict = resolveDistrictForArea(
        resolvedArea,
        areas,
        ownerDistrict
      );
      const existingAreaHostel = hostels.find(
        (h) =>
          h.ownerId === ownerId &&
          normalizeAreaKey(h.area) === normalizedTargetArea &&
          Boolean(h.certificateNumber)
      );
      const distinctExistingAreas = new Set(
        hostels
          .filter((h) => h.ownerId === ownerId)
          .map((h) => normalizeAreaKey(h.area))
      );
      distinctExistingAreas.add(normalizeAreaKey(ownerArea));
      const sequenceIndex = existingAreaHostel
        ? 0
        : isSameArea
          ? 0
          : distinctExistingAreas.size;
      const certificateNumber =
        existingAreaHostel?.certificateNumber ??
        buildAreaCertificateNumber(baseMemNo, resolvedArea, areas, sequenceIndex);

      const created = hostelService.createHostelRecord(
        ownerId,
        {
          ...data,
          area: resolvedArea,
        },
        media,
        isAreaFreeOrUnlocked
          ? {
              feePaid: 0,
              district: resolvedDistrict,
              certificateNumber,
              isPrimaryBranch: isSameArea,
            }
          : {
              paymentRef: payment?.paymentRef,
              feePaid: payment?.feePaid ?? 3000,
              district: resolvedDistrict,
              certificateNumber,
              isPrimaryBranch: false,
            }
      );
      setHostels((prev) => [created, ...prev]);

      // Notify all active Area Executive Admins covering this area and Statewide Admins
      const today = new Date().toISOString().slice(0, 10);
      const matchingExecs = areaAdmins.filter(
        (e) => e.active && isAreaCoveredByAdmin(resolvedArea, e)
      );
      const isNewOutsideArea = !isSameArea;
      const branchTitle = isNewOutsideArea
        ? `New Area Hostel Registered — ${created.name}`
        : `New Hostel Branch Added — ${created.name}`;
      const branchMsg = `${ownerName} (${baseMemNo}) registered "${created.name}" (${created.bedCapacity} beds) in ${resolvedDistrict} — ${resolvedArea}.`;

      const hostelNotifs: MemberNotification[] = [];
      for (const areaExec of matchingExecs) {
        hostelNotifs.push({
          id: `notif-hostel-exec-${created.id}-${areaExec.id}`,
          title: branchTitle,
          message: branchMsg,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "info",
          area: resolvedArea,
          district: resolvedDistrict,
          targetAdminId: areaExec.id,
          targetRole: "AREA_EXECUTIVE",
          category: "HOSTEL",
          memberId: ownerId,
          memberName: ownerName,
          hostelName: created.name,
          membershipId: baseMemNo,
        });
      }
      hostelNotifs.push({
        id: `notif-hostel-super-${created.id}`,
        title: branchTitle,
        message: branchMsg,
        timestamp: "Just now",
        notificationDate: today,
        read: false,
        type: "info",
        area: resolvedArea,
        district: resolvedDistrict,
        targetRole: "SUPER_ADMIN",
        category: "HOSTEL",
        memberId: ownerId,
        memberName: ownerName,
        hostelName: created.name,
        membershipId: baseMemNo,
      });
      setNotifications((prev) => [...hostelNotifs, ...prev]);

      return created;
    },
    [activeAdmin, activeMember, areaAdmins, areas, hostels, members]
  );

  const updateHostel = useCallback(
    (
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
      setHostels((prev) =>
        prev.map((h) => {
          if (h.id !== hostelId) return h;
          const nextPhotos =
            media.photos !== undefined
              ? media.photos.slice(0, MAX_HOSTEL_PHOTOS)
              : h.photos;
          const nextLogo =
            media.logoPreviewUrl === null
              ? undefined
              : media.logoPreviewUrl !== undefined
                ? media.logoPreviewUrl
                : h.logoPreviewUrl;
          const nextLogoFileName =
            media.logoFileName === null
              ? undefined
              : media.logoFileName !== undefined
                ? media.logoFileName
                : nextLogo
                  ? h.logoFileName
                  : undefined;
          const nextLogoFileKey =
            media.logoFileKey === null
              ? undefined
              : media.logoFileKey !== undefined
                ? media.logoFileKey
                : nextLogo
                  ? h.logoFileKey
                  : undefined;
          const nextBuilding =
            media.photos !== undefined
              ? nextPhotos?.[0]?.previewUrl
              : media.buildingPhotoUrl === null
                ? undefined
                : media.buildingPhotoUrl !== undefined
                  ? media.buildingPhotoUrl
                  : h.buildingPhotoUrl;
          const nextBoard =
            media.photos !== undefined
              ? nextPhotos?.[1]?.previewUrl
              : media.nameBoardPhotoUrl === null
                ? undefined
                : media.nameBoardPhotoUrl !== undefined
                  ? media.nameBoardPhotoUrl
                  : h.nameBoardPhotoUrl;

          return {
            ...h,
            name: data.name,
            bedCapacity: data.bedCapacity,
            area: h.area,
            address: data.address,
            pinCode: data.pinCode,
            contactNumber: data.contactNumber,
            additionalInfo: data.additionalInfo,
            logoPreviewUrl: nextLogo,
            logoFileName: nextLogoFileName,
            logoFileKey: nextLogoFileKey,
            buildingPhotoUrl: nextBuilding,
            nameBoardPhotoUrl: nextBoard,
            photos: nextPhotos,
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    []
  );

  const signInAdmin = useCallback(
    async (email: string, password: string) => {
      const res = await authService.authenticateAdmin(
        email,
        password,
        areaAdmins,
        credentialsRef.current
      );
      if (res.ok) {
        setActiveAdmin(res.admin);
      }
      return res;
    },
    [areaAdmins]
  );

  const switchDemoAdminRole = useCallback((admin: AdminUser) => {
    setActiveAdmin(admin);
  }, []);

  const signOutAdmin = useCallback(() => {
    setActiveAdmin(null);
  }, []);

  const approveMemberApplication = useCallback(
    (memberId: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const target = members.find((m) => m.id === memberId);
      if (!target) return;

      const updated = updateMembershipStatusRecord(target, "ACTIVE");
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );

      setHostels((prev) => {
        const alreadyHasPrimary = prev.some(
          (h) =>
            h.ownerId === target.id &&
            (h.isPrimaryBranch || h.id === `hst-${target.id}`)
        );
        if (alreadyHasPrimary) return prev;
        const now = new Date().toISOString();
        const memId = updated.membershipNumber ?? updated.applicationRef;
        const nameBoardSrc =
          target.documents?.nameBoardPhoto?.previewUrl ?? "/images/post1.jpeg";
        return [
          {
            id: `hst-${target.id}`,
            ownerId: target.id,
            name: target.hostelName,
            bedCapacity: target.bedCapacity,
            district: target.district,
            area: target.area,
            address: target.address,
            pinCode: target.pinCode,
            contactNumber: target.phone,
            additionalInfo: `Primary registered branch (${memId})`,
            buildingPhotoUrl: "/images/tem1.png",
            nameBoardPhotoUrl: nameBoardSrc,
            photos: [
              {
                id: `hst-photo-${target.id}-1`,
                label: "Hostel Name Board",
                fileName:
                  target.documents?.nameBoardPhoto?.fileName ?? "name-board.jpg",
                mimeType:
                  target.documents?.nameBoardPhoto?.mimeType ?? "image/jpeg",
                fileKey: target.documents?.nameBoardPhoto?.fileKey,
                previewUrl: nameBoardSrc,
                uploadedAt: now,
              },
              {
                id: `hst-photo-${target.id}-2`,
                label: "Building Exterior",
                fileName: "building-exterior.png",
                mimeType: "image/png",
                previewUrl: "/images/tem1.png",
                uploadedAt: now,
              },
            ],
            registrationStatus: "APPROVED",
            registeredDate: (updated.approvedAt ?? now).slice(0, 10),
            certificateNumber: buildAreaCertificateNumber(
              memId,
              target.area,
              areas,
              0
            ),
            isPrimaryBranch: true,
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ];
      });

      const approvedMemId = updated.membershipNumber ?? updated.applicationRef;
      const matchingExecs = areaAdmins.filter(
        (e) => e.active && isAreaCoveredByAdmin(target.area, e)
      );
      const today = new Date().toISOString().slice(0, 10);
      const approvalNotifs: MemberNotification[] = [
        {
          id: `notif-approve-${target.id}-${Date.now()}`,
          title: `Membership Approved — ${target.ownerName} (${approvedMemId})`,
          message: `Congratulations ${target.ownerName}! Your TNHOA membership (ID: ${approvedMemId}) for ${target.hostelName} is now ACTIVE. Your Digital Membership Certificate, Common ID Card, and branch management are unlocked.`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "success",
          area: target.area,
          district: target.district,
          targetMemberId: target.id,
          targetRole: "MEMBER",
          category: "MEMBERSHIP",
          memberId: target.id,
          memberName: target.ownerName,
          membershipId: approvedMemId,
          hostelName: target.hostelName,
        },
      ];
      for (const areaExec of matchingExecs) {
        approvalNotifs.push({
          id: `notif-approve-exec-${target.id}-${areaExec.id}-${Date.now()}`,
          title: `Member Approved in ${target.area} — ${target.ownerName} (${approvedMemId})`,
          message: `${target.ownerName} (${approvedMemId} • ${target.hostelName}) has been approved for active TNHOA membership in your area.`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "success",
          area: target.area,
          district: target.district,
          targetAdminId: areaExec.id,
          targetRole: "AREA_EXECUTIVE",
          category: "MEMBERSHIP",
          memberId: target.id,
          memberName: target.ownerName,
          membershipId: approvedMemId,
          hostelName: target.hostelName,
        });
      }
      setNotifications((prev) => [...approvalNotifs, ...prev]);
    },
    [activeAdmin?.role, areaAdmins, areas, members]
  );

  const rejectMemberApplication = useCallback(
    (memberId: string, reason?: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const target = members.find((m) => m.id === memberId);
      if (!target) return;

      const updated = updateMembershipStatusRecord(target, "REJECTED", reason);
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );

      setNotifications((prev) => [
        {
          id: `notif-reject-${target.id}-${Date.now()}`,
          title: `Membership Application Rejected — ${target.ownerName}`,
          message: updated.rejectionReason ?? "Application rejected during verification.",
          timestamp: "Just now",
          notificationDate: new Date().toISOString().slice(0, 10),
          read: false,
          type: "warning",
          area: target.area,
          targetMemberId: target.id,
          targetRole: "MEMBER",
          category: "MEMBERSHIP",
        },
        ...prev,
      ]);
    },
    [activeAdmin?.role, members]
  );

  const suspendMemberAccount = useCallback(
    (memberId: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const updated = updateMembershipStatusRecord(target, "SUSPENDED");
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );
      setNotifications((prev) => [
        {
          id: `notif-suspend-${target.id}-${Date.now()}`,
          title: `Membership Suspended — ${target.ownerName}`,
          message:
            "Your membership status has been marked as Suspended by the State Administration.",
          timestamp: "Just now",
          notificationDate: new Date().toISOString().slice(0, 10),
          read: false,
          type: "warning",
          area: target.area,
          targetMemberId: target.id,
          targetRole: "MEMBER",
          category: "MEMBERSHIP",
        },
        ...prev,
      ]);
    },
    [activeAdmin?.role, members]
  );

  const reinstateMemberAccount = useCallback(
    (memberId: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const updated = updateMembershipStatusRecord(target, "ACTIVE");
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );
    },
    [activeAdmin?.role, members]
  );

  const addDistrict = useCallback((name: string) => {
    const record: DistrictRecord = {
      id: `dist-${name.trim().toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      name: name.trim(),
      state: "Tamil Nadu",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    if (activeAdmin?.role === "ADMIN") return record;
    setDistricts((prev) => [record, ...prev]);
    return record;
  }, [activeAdmin?.role]);

  const addArea = useCallback(
    (districtId: string, name: string, code: string, description?: string) => {
      if (activeAdmin?.role === "ADMIN") return null;
      const district = districts.find((d) => d.id === districtId);
      if (!district) return null;
      const formattedName = name.includes("–")
        ? name.trim()
        : `${district.name} – ${name.trim()}`;
      const record: AreaRecord = {
        id: `area-${Date.now()}`,
        districtId: district.id,
        districtName: district.name,
        name: formattedName,
        code: code.trim().toUpperCase(),
        description: description?.trim(),
      };
      setAreas((prev) => [record, ...prev]);
      return record;
    },
    [activeAdmin?.role, districts]
  );

  const updateArea = useCallback(
    (
      areaId: string,
      updates: { name: string; code: string; description?: string }
    ) => {
      if (activeAdmin?.role === "ADMIN") return;
      setAreas((prev) =>
        prev.map((a) =>
          a.id === areaId
            ? {
                ...a,
                name: updates.name.trim(),
                code: updates.code.trim().toUpperCase(),
                description: updates.description?.trim(),
              }
            : a
        )
      );
    },
    [activeAdmin?.role]
  );

  const syncRolesWithAreaAdmins = useCallback(
    (nextAreaAdmins: AreaAdminAssignment[]) => {
      setMembers((prev) =>
        prev.map((m) => ({
          ...m,
          role: resolveMemberAssociationRole(m, nextAreaAdmins),
        }))
      );
    },
    []
  );

  const addAreaAdmin = useCallback(
    (
      name: string,
      email: string,
      assignedAreasInput: string | string[],
      phone = "+91 98400 00000",
      assignedDistrict?: string,
      photo = "/images/img5.png",
      memberId?: string
    ) => {
      if (activeAdmin?.role === "ADMIN") return;
      const incomingAreas = (
        Array.isArray(assignedAreasInput)
          ? assignedAreasInput
          : [assignedAreasInput]
      )
        .map((s) => s.trim())
        .filter(Boolean);
      if (incomingAreas.length === 0) return;

      const normalizedEmail = email.trim().toLowerCase();
      const matchedExisting = areaAdmins.find(
        (existing) =>
          (memberId && existing.memberId === memberId) ||
          existing.email.trim().toLowerCase() === normalizedEmail
      );

      const mergedAreas = getAdminAssignedAreas({
        assignedArea: incomingAreas[0],
        assignedAreas: matchedExisting
          ? [...getAdminAssignedAreas(matchedExisting), ...incomingAreas]
          : incomingAreas,
      });
      const primaryArea = mergedAreas[0];
      const mergedDistricts = Array.from(
        new Set(
          mergedAreas.map((aName) =>
            resolveDistrictForArea(
              aName,
              areas,
              assignedDistrict ?? "Tamil Nadu"
            )
          )
        )
      );
      const primaryDistrict =
        assignedDistrict ?? mergedDistricts[0] ?? "Chennai";
      const execId = matchedExisting?.id ?? `exec-${Date.now()}`;
      const areasSummary = mergedAreas.join(", ");

      setAreaAdmins((prev) => {
        const updatedRecord: AreaAdminAssignment = {
          id: execId,
          memberId: memberId ?? matchedExisting?.memberId,
          name: name.trim(),
          email: normalizedEmail,
          phone: phone.trim(),
          photo: photo || matchedExisting?.photo || "/images/img5.png",
          assignedDistrict: primaryDistrict,
          assignedDistricts: mergedDistricts,
          assignedArea: primaryArea,
          assignedAreas: mergedAreas,
          active: true,
        };
        const others = prev.filter((existing) => existing.id !== execId);
        const next = [updatedRecord, ...others];
        syncRolesWithAreaAdmins(next);
        return next;
      });

      setActiveAdmin((prev) =>
        prev && prev.id === execId
          ? {
              ...prev,
              assignedDistrict: primaryDistrict,
              assignedDistricts: mergedDistricts,
              assignedArea: primaryArea,
              assignedAreas: mergedAreas,
              title: `Area Executive Admin — ${areasSummary}`,
            }
          : prev
      );

      const matchedMember = members.find(
        (m) =>
          (memberId && m.id === memberId) ||
          m.email.trim().toLowerCase() === normalizedEmail
      );
      if (matchedMember) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === matchedMember.id
              ? {
                  ...m,
                  role: "AREA_ADMIN",
                  subscriptionTier: "ELITE_LIFETIME",
                  subscriptionActivatedAt:
                    m.subscriptionActivatedAt ?? new Date().toISOString(),
                }
              : m
          )
        );
      }

      const today = new Date().toISOString().slice(0, 10);
      const stamp = Date.now();
      const promoNotifs: MemberNotification[] = [
        {
          id: `notif-promo-exec-${execId}-${stamp}`,
          title: `Promoted to Area Executive Admin — ${areasSummary}`,
          message: `Congratulations ${name.trim()}! You have been appointed as Area Executive Admin for ${areasSummary}. You are also eligible for the TNHOA Lifetime Subscription.`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "success",
          area: primaryArea,
          district: primaryDistrict,
          targetAdminId: execId,
          targetRole: "AREA_EXECUTIVE",
          category: "MEMBERSHIP",
          memberId: matchedMember?.id ?? memberId,
          memberName: name.trim(),
          membershipId:
            matchedMember?.membershipNumber ?? matchedMember?.applicationRef,
        },
      ];
      if (matchedMember) {
        promoNotifs.push({
          id: `notif-promo-mem-${matchedMember.id}-${stamp}`,
          title: `Promoted to Area Admin — ${areasSummary}`,
          message: `Congratulations ${matchedMember.ownerName}! You have been promoted to Area Executive Admin for ${areasSummary}. Your common ID Card displays your Area Admin role and Lifetime Subscription eligibility is unlocked.`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "success",
          area: primaryArea,
          district: primaryDistrict,
          targetMemberId: matchedMember.id,
          targetRole: "MEMBER",
          category: "MEMBERSHIP",
          memberId: matchedMember.id,
          memberName: matchedMember.ownerName,
          membershipId:
            matchedMember.membershipNumber ?? matchedMember.applicationRef,
        });
      }
      const adminBroadcasts = createAreaAssignmentAdminNotifications({
        eventId: `assign-${execId}-${stamp}`,
        title: `Area Assignment Update — ${areasSummary}`,
        message: `Super Admin (${activeAdmin?.name ?? "Treasurer"}) assigned ${name.trim()} as Area Executive Admin for ${areasSummary}.`,
        area: primaryArea,
        district: primaryDistrict,
        type: "success",
        memberId: matchedMember?.id ?? memberId,
        memberName: name.trim(),
        membershipId:
          matchedMember?.membershipNumber ?? matchedMember?.applicationRef,
      });
      setNotifications((prev) => [...adminBroadcasts, ...promoNotifs, ...prev]);
    },
    [activeAdmin?.name, activeAdmin?.role, areaAdmins, areas, members, syncRolesWithAreaAdmins]
  );

  const assignAreasToExecutive = useCallback(
    (id: string, nextAreasInput: string[]) => {
      if (activeAdmin?.role === "ADMIN") return;
      const cleanAreas = getAdminAssignedAreas({
        assignedAreas: nextAreasInput,
      });
      if (cleanAreas.length === 0) return;

      const targetExec = areaAdmins.find((a) => a.id === id);
      if (!targetExec) return;

      const mergedDistricts = Array.from(
        new Set(
          cleanAreas.map((aName) =>
            resolveDistrictForArea(aName, areas, targetExec.assignedDistrict)
          )
        )
      );
      const primaryArea = cleanAreas[0];
      const primaryDistrict = mergedDistricts[0] ?? targetExec.assignedDistrict;
      const areasSummary = formatAdminAssignedAreas({
        assignedArea: primaryArea,
        assignedAreas: cleanAreas,
      });

      setAreaAdmins((prev) => {
        const next = prev.map((a) =>
          a.id === id
            ? {
                ...a,
                assignedDistrict: primaryDistrict,
                assignedDistricts: mergedDistricts,
                assignedArea: primaryArea,
                assignedAreas: cleanAreas,
              }
            : a
        );
        syncRolesWithAreaAdmins(next);
        return next;
      });
      setActiveAdmin((prev) =>
        prev && prev.id === id
          ? {
              ...prev,
              assignedDistrict: primaryDistrict,
              assignedDistricts: mergedDistricts,
              assignedArea: primaryArea,
              assignedAreas: cleanAreas,
              title: `Area Executive Admin — ${areasSummary}`,
            }
          : prev
      );

      const stamp = Date.now();
      const execNotif: MemberNotification = {
        id: `notif-multi-assign-exec-${id}-${stamp}`,
        title: `Assigned Areas Updated (${cleanAreas.length})`,
        message: `${targetExec.name}, Super Admin updated your assigned Area Executive zones to: ${areasSummary}.`,
        timestamp: "Just now",
        notificationDate: new Date().toISOString().slice(0, 10),
        read: false,
        type: "info",
        area: primaryArea,
        district: primaryDistrict,
        targetAdminId: id,
        targetRole: "AREA_EXECUTIVE",
        category: "MEMBERSHIP",
        memberId: targetExec.memberId,
        memberName: targetExec.name,
      };
      const adminBroadcasts = createAreaAssignmentAdminNotifications({
        eventId: `multi-assign-${id}-${stamp}`,
        title: `Area Assignment Updated — ${targetExec.name}`,
        message: `Super Admin (${activeAdmin?.name ?? "Treasurer"}) assigned ${cleanAreas.length} area(s) under ${targetExec.name}: ${areasSummary}.`,
        area: primaryArea,
        district: primaryDistrict,
        type: "info",
        memberId: targetExec.memberId,
        memberName: targetExec.name,
      });
      setNotifications((prev) => [execNotif, ...adminBroadcasts, ...prev]);
    },
    [activeAdmin?.name, activeAdmin?.role, areaAdmins, areas, syncRolesWithAreaAdmins]
  );

  const reassignAreaExecutive = useCallback(
    (id: string, assignedDistrict: string, assignedArea: string) => {
      void assignedDistrict;
      assignAreasToExecutive(id, [assignedArea]);
    },
    [assignAreasToExecutive]
  );

  const updateSubscriptionTier = useCallback(
    (
      tier: SubscriptionTier,
      payment?: { paymentRef?: string; amountPaid?: number }
    ) => {
      const nowIso = new Date().toISOString();
      const linkedMember =
        activeMember ??
        (activeAdmin
          ? resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members)
          : null);

      if (linkedMember) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === linkedMember.id
              ? {
                  ...m,
                  subscriptionTier: tier,
                  subscriptionActivatedAt: nowIso,
                  ...(tier === "ELITE_LIFETIME"
                    ? { validityDate: "Lifetime" }
                    : {}),
                  ...(payment?.paymentRef ? { paymentRef: payment.paymentRef } : {}),
                  ...(payment?.amountPaid !== undefined
                    ? { amountPaid: payment.amountPaid }
                    : {}),
                }
              : m
          )
        );

        if (tier === "ELITE_LIFETIME" && payment?.paymentRef) {
          setNotifications((prev) => [
            {
              id: `notif-sub-upgrade-${linkedMember.id}-${Date.now()}`,
              title: "Elite Lifetime Subscription Activated",
              message: `Thank you! Your membership plan has been upgraded to Elite Lifetime Subscription (Ref: ${payment.paymentRef}).`,
              timestamp: "Just now",
              notificationDate: nowIso.slice(0, 10),
              read: false,
              type: "success",
              area: linkedMember.area,
              targetMemberId: linkedMember.id,
              targetRole: "MEMBER",
              category: "MEMBERSHIP",
            },
            ...prev,
          ]);
        }
      }

      if (activeAdmin) {
        setActiveAdmin((prev) =>
          prev
            ? {
                ...prev,
                subscriptionTier: tier,
              }
            : prev
        );
      }
    },
    [activeAdmin, activeMember, areaAdmins, members]
  );

  const removeAreaExecutive = useCallback(
    (id: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const targetExec = areaAdmins.find((a) => a.id === id);
      setAreaAdmins((prev) => {
        const next = prev.filter((a) => a.id !== id);
        syncRolesWithAreaAdmins(next);
        return next;
      });
      if (targetExec) {
        const stamp = Date.now();
        const adminBroadcasts = createAreaAssignmentAdminNotifications({
          eventId: `remove-${id}-${stamp}`,
          title: `Area Assignment Removed — ${targetExec.assignedArea}`,
          message: `Super Admin (${activeAdmin?.name ?? "Treasurer"}) removed ${targetExec.name}'s Area Executive Admin assignment for ${targetExec.assignedArea}.`,
          area: targetExec.assignedArea,
          district: targetExec.assignedDistrict,
          type: "warning",
          memberId: targetExec.memberId,
          memberName: targetExec.name,
        });
        setNotifications((prev) => [...adminBroadcasts, ...prev]);
      }
    },
    [activeAdmin?.name, activeAdmin?.role, areaAdmins, syncRolesWithAreaAdmins]
  );

  const toggleAreaAdmin = useCallback(
    (id: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const targetExec = areaAdmins.find((a) => a.id === id);
      setAreaAdmins((prev) => {
        const next = prev.map((a) =>
          a.id === id ? { ...a, active: !a.active } : a
        );
        syncRolesWithAreaAdmins(next);
        return next;
      });
      if (targetExec) {
        const nextActive = !targetExec.active;
        const stamp = Date.now();
        const execNotif: MemberNotification = {
          id: `notif-toggle-exec-${id}-${stamp}`,
          title: `Area Executive Status ${nextActive ? "Activated" : "Paused"}`,
          message: `Your Area Executive Admin assignment for ${targetExec.assignedArea} has been ${nextActive ? "activated" : "paused"} by Super Admin.`,
          timestamp: "Just now",
          notificationDate: new Date().toISOString().slice(0, 10),
          read: false,
          type: nextActive ? "success" : "warning",
          area: targetExec.assignedArea,
          district: targetExec.assignedDistrict,
          targetAdminId: id,
          targetRole: "AREA_EXECUTIVE",
          category: "MEMBERSHIP",
          memberId: targetExec.memberId,
          memberName: targetExec.name,
        };
        const adminBroadcasts = createAreaAssignmentAdminNotifications({
          eventId: `toggle-${id}-${stamp}`,
          title: `Area Assignment ${nextActive ? "Activated" : "Paused"} — ${targetExec.assignedArea}`,
          message: `Super Admin (${activeAdmin?.name ?? "Treasurer"}) ${nextActive ? "activated" : "paused"} ${targetExec.name}'s Area Executive Admin status for ${targetExec.assignedArea}.`,
          area: targetExec.assignedArea,
          district: targetExec.assignedDistrict,
          type: nextActive ? "success" : "warning",
          memberId: targetExec.memberId,
          memberName: targetExec.name,
        });
        setNotifications((prev) => [execNotif, ...adminBroadcasts, ...prev]);
      }
    },
    [activeAdmin?.name, activeAdmin?.role, areaAdmins, syncRolesWithAreaAdmins]
  );

  const notifyApprovedMembersForMeeting = useCallback(
    (
      meeting: MeetingRecord,
      action: "CREATED" | "UPDATED" | "CANCELLED",
      creator?: { id?: string; role: AdminRole | "HOSTEL_OWNER"; name: string }
    ) => {
      const approvedAreaMembers = filterMembersByArea(
        members,
        meeting.area,
        hostels
      ).filter(isMemberApproved);

      const newNotifs = createMeetingNotificationsForArea(
        meeting,
        action,
        approvedAreaMembers,
        areaAdmins,
        members,
        seedAdminUsers,
        creator
      );

      if (newNotifs.length > 0) {
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          const uniqueNew = newNotifs.filter((n) => !existingIds.has(n.id));
          return [...uniqueNew, ...prev];
        });
        return newNotifs.length;
      }
      return 0;
    },
    [areaAdmins, hostels, members]
  );

  const createMeeting = useCallback(
    (
      input: MeetingFormInput,
      posterTemplate: PosterTemplateId,
      customLogoUrl?: string,
      extra?: {
        startTime?: string;
        endTime?: string;
        imageUrl?: string;
        createdByRole?: AdminRole;
        createdByName?: string;
      }
    ) => {
      const activeMemberExec =
        activeMember &&
        areaAdmins.find(
          (e) =>
            e.active &&
            ((e.memberId && e.memberId === activeMember.id) ||
              e.email.trim().toLowerCase() ===
                activeMember.email.trim().toLowerCase())
        );

      const createdByRole =
        extra?.createdByRole ??
        activeAdmin?.role ??
        (activeMemberExec ? "AREA_ADMIN" : undefined);
      const createdByName =
        extra?.createdByName ?? activeAdmin?.name ?? activeMemberExec?.name;
      const createdById = activeAdmin?.id ?? activeMemberExec?.id;

      if (!createdByRole || !createdByName) return null;

      const created = meetingService.createMeetingRecord(input, {
        posterTemplate,
        customLogoUrl,
        imageUrl: extra?.imageUrl,
        startTime: extra?.startTime,
        endTime: extra?.endTime,
        createdByRole,
        createdByName,
      });
      setMeetings((prev) => [created, ...prev]);
      notifyApprovedMembersForMeeting(created, "CREATED", {
        id: createdById,
        role: createdByRole,
        name: createdByName,
      });
      return created;
    },
    [activeAdmin, activeMember, areaAdmins, notifyApprovedMembersForMeeting]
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
    (
      meetingId: string,
      input: MeetingFormInput,
      posterTemplate: PosterTemplateId,
      customLogoUrl?: string,
      extra?: { startTime?: string; endTime?: string; imageUrl?: string }
    ) => {
      if (activeAdmin?.role === "ADMIN") return;
      const existing = meetings.find((m) => m.id === meetingId);
      if (!existing || isMeetingLockedFromEdits(existing)) return;
      const agenda = input.agendaText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      let updatedMeeting: MeetingRecord | null = null;
      setMeetings((prev) =>
        prev.map((m) => {
          if (m.id !== meetingId) return m;
          updatedMeeting = {
            ...m,
            title: input.title,
            date: input.date,
            startTime: extra?.startTime ?? m.startTime,
            endTime: extra?.endTime ?? m.endTime,
            time: input.time,
            venue: input.venue,
            address: input.address,
            area: input.area,
            description: input.description,
            agenda,
            additionalDetails: input.additionalDetails,
            targetAudience: input.targetAudience ?? m.targetAudience,
            imageUrl: extra?.imageUrl ?? m.imageUrl,
            posterTemplate,
            customLogoUrl: customLogoUrl ?? m.customLogoUrl,
          };
          return updatedMeeting;
        })
      );

      if (updatedMeeting) {
        notifyApprovedMembersForMeeting(updatedMeeting, "UPDATED");
      }
    },
    [activeAdmin?.role, meetings, notifyApprovedMembersForMeeting]
  );

  const cancelMeeting = useCallback(
    (meetingId: string) => {
      if (activeAdmin?.role === "ADMIN") return;
      const existing = meetings.find((m) => m.id === meetingId);
      if (!existing || isMeetingLockedFromEdits(existing)) return;
      const cancelled: MeetingRecord = { ...existing, status: "Cancelled" };
      setMeetings((prev) =>
        prev.map((m) => (m.id === meetingId ? cancelled : m))
      );
      notifyApprovedMembersForMeeting(cancelled, "CANCELLED");
    },
    [activeAdmin?.role, meetings, notifyApprovedMembersForMeeting]
  );

  const updateAttendanceStatus = useCallback(
    (meetingId: string, memberId: string, status: AttendanceStatus) => {
      if (activeAdmin?.role === "ADMIN") return;
      setAttendance((prev) => {
        const exists = prev.some(
          (r) => r.meetingId === meetingId && r.memberId === memberId
        );
        if (exists) {
          return prev.map((r) =>
            r.meetingId === meetingId && r.memberId === memberId
              ? { ...r, status }
              : r
          );
        }
        const member = members.find((m) => m.id === memberId);
        return [
          ...prev,
          {
            meetingId,
            memberId,
            memberName: member?.ownerName ?? "Association Member",
            hostelName: member?.hostelName ?? "Registered Hostel",
            area: member?.area ?? "Chennai",
            status,
          },
        ];
      });
    },
    [activeAdmin?.role, members]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsReadForMember = useCallback(
    (member: MemberAccount) => {
      const assignedAreaExec = areaAdmins.find(
        (e) =>
          e.active &&
          ((e.memberId && e.memberId === member.id) ||
            e.email.trim().toLowerCase() === member.email.trim().toLowerCase())
      );
      setNotifications((prev) => {
        const visibleIds = new Set(
          getScopedMemberNotifications(prev, member, assignedAreaExec).map(
            (n) => n.id
          )
        );
        return prev.map((n) => (visibleIds.has(n.id) ? { ...n, read: true } : n));
      });
    },
    [areaAdmins]
  );

  const markAllNotificationsReadForAdmin = useCallback((admin: AdminUser) => {
    setNotifications((prev) => {
      const visibleIds = new Set(
        getScopedAdminNotifications(prev, admin).map((n) => n.id)
      );
      return prev.map((n) => (visibleIds.has(n.id) ? { ...n, read: true } : n));
    });
  }, []);

  const submitMemberLicense = useCallback(
    (
      memberId: string,
      type: LicenseType,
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
    ): { ok: true; isRenewal: boolean } | { ok: false; error: string } => {
      const target = members.find((m) => m.id === memberId);
      if (!target) {
        return { ok: false, error: "Member record not found." };
      }
      const category = inferHostelCategory(target);
      if (type === "SINGLE_WINDOW" && category !== "WOMENS") {
        return {
          ok: false,
          error: "Single Window License is required only for Women's Hostels.",
        };
      }

      const existing = target.licenses?.[type];
      const hasApprovedHistory =
        existing?.approvalStatus === "APPROVED" ||
        (existing?.history ?? []).some(
          (h) => h.action === "APPROVED" || h.action === "RENEWAL_APPROVED"
        );
      const isRenewal = Boolean(hasApprovedHistory);
      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);

      const newHistoryEntry: LicenseHistoryEntry = {
        id: `hist-${type}-${Date.now()}`,
        action: isRenewal ? "RENEWAL_SUBMITTED" : "UPLOADED",
        licenseNumber: input.licenseNumber.trim(),
        issueDate: input.issueDate,
        expiryDate: input.expiryDate,
        fileName: input.fileName,
        mimeType: input.mimeType,
        fileKey: input.fileKey,
        previewUrl: input.previewUrl,
        uploadedAt: nowIso,
        actorName: target.ownerName,
        actorRole: "MEMBER",
      };

      const nextRecord: HostelLicenseRecord = {
        type,
        label: LICENSE_LABELS[type],
        licenseNumber: input.licenseNumber.trim(),
        issueDate: input.issueDate,
        expiryDate: input.expiryDate,
        fileName: input.fileName,
        fileSize: input.fileSize,
        mimeType: input.mimeType,
        fileKey: input.fileKey,
        previewUrl: input.previewUrl,
        uploadedAt: nowIso,
        approvalStatus: isRenewal
          ? "PENDING_RENEWAL_APPROVAL"
          : "PENDING_APPROVAL",
        isRenewalSubmission: isRenewal,
        approvedByName: existing?.approvedByName,
        approvedByRole: existing?.approvedByRole,
        approvedAt: existing?.approvedAt,
        rejectionReason: undefined,
        history: [newHistoryEntry, ...(existing?.history ?? [])],
      };

      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                licenses: {
                  ...(m.licenses ?? {}),
                  [type]: nextRecord,
                },
              }
            : m
        )
      );

      const matchingExecs = areaAdmins.filter(
        (e) => e.active && isAreaCoveredByAdmin(target.area, e)
      );
      const label = LICENSE_LABELS[type];
      const memberIdDisplay = target.membershipNumber ?? target.applicationRef;
      const isSubmitterAreaAdmin =
        resolveMemberAssociationRole(target, areaAdmins) === "AREA_ADMIN";
      const newAlerts: MemberNotification[] = [];

      if (isRenewal) {
        for (const areaExec of matchingExecs) {
          newAlerts.push({
            id: `notif-lic-ren-exec-${memberId}-${areaExec.id}-${type}-${Date.now()}`,
            title: `Renewal Application Submitted – ${target.hostelName}`,
            message: `${target.ownerName} (${memberIdDisplay}) submitted ${label} renewal (No: ${input.licenseNumber.trim()}, Expiry: ${input.expiryDate}) for ${target.area}. Please review and approve/reject.`,
            timestamp: "Just now",
            notificationDate: today,
            read: false,
            type: "info",
            area: target.area,
            targetAdminId: areaExec.id,
            targetRole: "AREA_EXECUTIVE",
            category: "LICENSE_RENEWAL",
            licenseType: type,
            licenseExpiryDate: input.expiryDate,
          });
        }
        newAlerts.push({
          id: `notif-lic-ren-super-${memberId}-${type}-${Date.now()}`,
          title: `Renewal Application Submitted – ${target.hostelName}`,
          message: `${target.ownerName} (${memberIdDisplay} • ${target.area}) submitted ${label} renewal (No: ${input.licenseNumber.trim()}, Expiry: ${input.expiryDate}). Awaiting Area Executive approval.`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "info",
          area: target.area,
          targetRole: "SUPER_ADMIN",
          category: "LICENSE_RENEWAL",
          licenseType: type,
          licenseExpiryDate: input.expiryDate,
          ...(isSubmitterAreaAdmin
            ? {
                areaAdminName: target.ownerName,
                documentName: label,
                submissionDate: today,
                documentApprovalStatus: "PENDING" as const,
                isRenewalSubmission: true,
              }
            : {}),
        });
      } else {
        for (const areaExec of matchingExecs) {
          newAlerts.push({
            id: `notif-lic-new-exec-${memberId}-${areaExec.id}-${type}-${Date.now()}`,
            title: `First-Time License Submitted – ${target.hostelName}`,
            message: `${target.ownerName} (${memberIdDisplay} • ${target.area}) uploaded first-time ${label} (${input.licenseNumber.trim()}). Awaiting Super Admin review.`,
            timestamp: "Just now",
            notificationDate: today,
            read: false,
            type: "info",
            area: target.area,
            targetAdminId: areaExec.id,
            targetRole: "AREA_EXECUTIVE",
            category: "LICENSE_APPROVAL",
            licenseType: type,
            licenseExpiryDate: input.expiryDate,
          });
        }
        newAlerts.push({
          id: `notif-lic-new-super-${memberId}-${type}-${Date.now()}`,
          title: `First-Time License Submitted – ${target.hostelName}`,
          message: `${target.ownerName} (${memberIdDisplay} • ${target.area}) uploaded first-time ${label} (${input.licenseNumber.trim()}). Super Admin approval required.`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "info",
          area: target.area,
          targetRole: "SUPER_ADMIN",
          category: "LICENSE_APPROVAL",
          licenseType: type,
          licenseExpiryDate: input.expiryDate,
          ...(isSubmitterAreaAdmin
            ? {
                areaAdminName: target.ownerName,
                documentName: label,
                submissionDate: today,
                documentApprovalStatus: "PENDING" as const,
                isRenewalSubmission: false,
              }
            : {}),
        });
      }

      setNotifications((prev) => [...newAlerts, ...prev]);
      return { ok: true, isRenewal };
    },
    [areaAdmins, members]
  );

  const approveFirstTimeLicense = useCallback(
    (
      memberId: string,
      type: LicenseType
    ): { ok: true } | { ok: false; error: string } => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        return {
          ok: false,
          error: "Only Super Admin can approve first-time license submissions.",
        };
      }
      const target = members.find((m) => m.id === memberId);
      const lic = target?.licenses?.[type];
      if (!target || !lic || !lic.fileName) {
        return {
          ok: false,
          error: "Cannot approve a license without an uploaded document.",
        };
      }
      if (lic.approvalStatus !== "PENDING_APPROVAL") {
        return {
          ok: false,
          error:
            "Renewals must be approved by the Area Executive Admin; Super Admin approves first-time uploads only.",
        };
      }

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);
      const approvedEntry: LicenseHistoryEntry = {
        id: `hist-app-${type}-${Date.now()}`,
        action: "APPROVED",
        licenseNumber: lic.licenseNumber ?? "-",
        issueDate: lic.issueDate ?? today,
        expiryDate: lic.expiryDate ?? today,
        fileName: lic.fileName,
        mimeType: lic.mimeType ?? "application/octet-stream",
        fileKey: lic.fileKey,
        previewUrl: lic.previewUrl,
        uploadedAt: lic.uploadedAt ?? nowIso,
        actorName: activeAdmin.name,
        actorRole: "SUPER_ADMIN",
        reviewedAt: nowIso,
      };

      const nextRecord: HostelLicenseRecord = {
        ...lic,
        approvalStatus: "APPROVED",
        isRenewalSubmission: false,
        approvedByName: activeAdmin.name,
        approvedByRole: "SUPER_ADMIN",
        approvedAt: nowIso,
        rejectionReason: undefined,
        history: [approvedEntry, ...lic.history],
      };

      const updatedMember: MemberAccount = {
        ...target,
        licenses: { ...(target.licenses ?? {}), [type]: nextRecord },
      };

      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updatedMember : m))
      );

      setNotifications((prev) => {
        const cleaned = prev.filter(
          (n) =>
            !(
              n.category === "LICENCE_EXPIRY" &&
              n.licenseType === type &&
              n.id.includes(`-${memberId}-${type}-`)
            )
        );
        const expAlerts = build30DayLicenseNotifications(
          [updatedMember],
          areaAdmins,
          cleaned
        );
        const matchingExecs = areaAdmins.filter(
          (e) => e.active && isAreaCoveredByAdmin(target.area, e)
        );
        const memberAlert: MemberNotification = {
          id: `notif-lic-approved-mem-${memberId}-${type}-${Date.now()}`,
          title: `License Approved – ${LICENSE_LABELS[type]}`,
          message: `Your first-time ${LICENSE_LABELS[type]} (${lic.licenseNumber}) has been approved by Super Admin (${activeAdmin.name}).`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "success",
          area: target.area,
          targetMemberId: target.id,
          targetRole: "MEMBER",
          category: "LICENSE_APPROVAL",
          licenseType: type,
          licenseExpiryDate: lic.expiryDate,
        };
        const statusAlerts: MemberNotification[] = [memberAlert];
        for (const areaExec of matchingExecs) {
          statusAlerts.push({
            id: `notif-lic-approved-exec-${memberId}-${areaExec.id}-${type}-${Date.now()}`,
            title: `License Approved – ${target.hostelName}`,
            message: `${LICENSE_LABELS[type]} (${lic.licenseNumber}) for ${target.ownerName} in ${target.area} was approved by Super Admin.`,
            timestamp: "Just now",
            notificationDate: today,
            read: false,
            type: "success",
            area: target.area,
            targetAdminId: areaExec.id,
            targetRole: "AREA_EXECUTIVE",
            category: "LICENSE_APPROVAL",
            licenseType: type,
            licenseExpiryDate: lic.expiryDate,
          });
        }
        return [...statusAlerts, ...expAlerts, ...cleaned];
      });

      return { ok: true };
    },
    [activeAdmin, areaAdmins, members]
  );

  const rejectFirstTimeLicense = useCallback(
    (
      memberId: string,
      type: LicenseType,
      reason: string
    ): { ok: true } | { ok: false; error: string } => {
      if (activeAdmin?.role !== "SUPER_ADMIN") {
        return {
          ok: false,
          error: "Only Super Admin can reject first-time license submissions.",
        };
      }
      const target = members.find((m) => m.id === memberId);
      const lic = target?.licenses?.[type];
      if (!target || !lic || lic.approvalStatus !== "PENDING_APPROVAL") {
        return { ok: false, error: "First-time pending license not found." };
      }

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);
      const cleanReason =
        reason.trim() || "Document verification failed; please re-upload.";
      const rejectedEntry: LicenseHistoryEntry = {
        id: `hist-rej-${type}-${Date.now()}`,
        action: "REJECTED",
        licenseNumber: lic.licenseNumber ?? "-",
        issueDate: lic.issueDate ?? today,
        expiryDate: lic.expiryDate ?? today,
        fileName: lic.fileName ?? "",
        mimeType: lic.mimeType ?? "application/octet-stream",
        previewUrl: lic.previewUrl,
        uploadedAt: lic.uploadedAt ?? nowIso,
        actorName: activeAdmin.name,
        actorRole: "SUPER_ADMIN",
        reviewedAt: nowIso,
        rejectionReason: cleanReason,
      };

      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                licenses: {
                  ...(m.licenses ?? {}),
                  [type]: {
                    ...lic,
                    approvalStatus: "REJECTED",
                    rejectionReason: cleanReason,
                    history: [rejectedEntry, ...lic.history],
                  },
                },
              }
            : m
        )
      );

      const matchingExecs = areaAdmins.filter(
        (e) => e.active && isAreaCoveredByAdmin(target.area, e)
      );
      const rejAlerts: MemberNotification[] = [
        {
          id: `notif-lic-rej-mem-${memberId}-${type}-${Date.now()}`,
          title: `License Rejected – ${LICENSE_LABELS[type]}`,
          message: `Your ${LICENSE_LABELS[type]} was rejected by Super Admin: ${cleanReason}`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "warning",
          area: target.area,
          targetMemberId: target.id,
          targetRole: "MEMBER",
          category: "LICENSE_APPROVAL",
          licenseType: type,
        },
      ];
      for (const areaExec of matchingExecs) {
        rejAlerts.push({
          id: `notif-lic-rej-exec-${memberId}-${areaExec.id}-${type}-${Date.now()}`,
          title: `License Rejected – ${target.hostelName}`,
          message: `Super Admin rejected ${LICENSE_LABELS[type]} for ${target.ownerName} (${target.area}): ${cleanReason}`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "warning",
          area: target.area,
          targetAdminId: areaExec.id,
          targetRole: "AREA_EXECUTIVE",
          category: "LICENSE_APPROVAL",
          licenseType: type,
        });
      }
      setNotifications((prev) => [...rejAlerts, ...prev]);

      return { ok: true };
    },
    [activeAdmin, areaAdmins, members]
  );

  const approveRenewalLicense = useCallback(
    (
      memberId: string,
      type: LicenseType
    ): { ok: true } | { ok: false; error: string } => {
      if (activeAdmin?.role !== "AREA_ADMIN") {
        return {
          ok: false,
          error:
            "Only the member's assigned Area Executive Admin can approve renewal applications.",
        };
      }
      const target = members.find((m) => m.id === memberId);
      const lic = target?.licenses?.[type];
      if (!target || !lic || !lic.fileName) {
        return {
          ok: false,
          error: "Cannot approve renewal without an uploaded license document.",
        };
      }
      if (!isAreaCoveredByAdmin(target.area, activeAdmin)) {
        return {
          ok: false,
          error:
            "Area restriction: You can only approve renewals for members inside your assigned area(s).",
        };
      }
      if (lic.approvalStatus !== "PENDING_RENEWAL_APPROVAL") {
        return {
          ok: false,
          error:
            "This license is not awaiting renewal approval (first-time licenses require Super Admin approval).",
        };
      }

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);
      const approvedEntry: LicenseHistoryEntry = {
        id: `hist-ren-app-${type}-${Date.now()}`,
        action: "RENEWAL_APPROVED",
        licenseNumber: lic.licenseNumber ?? "-",
        issueDate: lic.issueDate ?? today,
        expiryDate: lic.expiryDate ?? today,
        fileName: lic.fileName,
        mimeType: lic.mimeType ?? "application/octet-stream",
        fileKey: lic.fileKey,
        previewUrl: lic.previewUrl,
        uploadedAt: lic.uploadedAt ?? nowIso,
        actorName: activeAdmin.name,
        actorRole: "AREA_EXECUTIVE",
        reviewedAt: nowIso,
      };

      const nextRecord: HostelLicenseRecord = {
        ...lic,
        approvalStatus: "APPROVED",
        isRenewalSubmission: false,
        approvedByName: activeAdmin.name,
        approvedByRole: "AREA_EXECUTIVE",
        approvedAt: nowIso,
        rejectionReason: undefined,
        history: [approvedEntry, ...lic.history],
      };

      const updatedMember: MemberAccount = {
        ...target,
        licenses: { ...(target.licenses ?? {}), [type]: nextRecord },
      };

      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updatedMember : m))
      );

      const label = LICENSE_LABELS[type];
      setNotifications((prev) => {
        const cleaned = prev.filter(
          (n) =>
            !(
              n.category === "LICENCE_EXPIRY" &&
              n.id.includes(`-${memberId}-${type}-`)
            )
        );
        const expAlerts = build30DayLicenseNotifications(
          [updatedMember],
          areaAdmins,
          cleaned
        );
        const alerts: MemberNotification[] = [
          {
            id: `notif-lic-ren-app-mem-${memberId}-${type}-${Date.now()}`,
            title: `Renewal Approved – ${label}`,
            message: `Your renewed ${label} (${lic.licenseNumber}, valid until ${lic.expiryDate}) was approved by Area Executive ${activeAdmin.name}.`,
            timestamp: "Just now",
            notificationDate: today,
            read: false,
            type: "success",
            area: target.area,
            targetMemberId: target.id,
            targetRole: "MEMBER",
            category: "LICENSE_RENEWAL",
            licenseType: type,
            licenseExpiryDate: lic.expiryDate,
          },
          {
            id: `notif-lic-ren-app-exec-${memberId}-${type}-${Date.now()}`,
            title: `Renewal Approved – ${target.hostelName}`,
            message: `You approved ${label} renewal (${lic.licenseNumber}) for ${target.ownerName} (${target.area}).`,
            timestamp: "Just now",
            notificationDate: today,
            read: false,
            type: "success",
            area: target.area,
            targetAdminId: activeAdmin.id,
            targetRole: "AREA_EXECUTIVE",
            category: "LICENSE_RENEWAL",
            licenseType: type,
            licenseExpiryDate: lic.expiryDate,
          },
          {
            id: `notif-lic-ren-app-super-${memberId}-${type}-${Date.now()}`,
            title: `Renewal Approved – ${target.hostelName}`,
            message: `Area Executive ${activeAdmin.name} approved ${label} renewal (${lic.licenseNumber}, Expiry: ${lic.expiryDate}) for ${target.ownerName} in ${target.area}.`,
            timestamp: "Just now",
            notificationDate: today,
            read: false,
            type: "success",
            area: target.area,
            targetRole: "SUPER_ADMIN",
            category: "LICENSE_RENEWAL",
            licenseType: type,
            licenseExpiryDate: lic.expiryDate,
          },
        ];
        return [...alerts, ...expAlerts, ...cleaned];
      });

      return { ok: true };
    },
    [activeAdmin, areaAdmins, members]
  );

  const rejectRenewalLicense = useCallback(
    (
      memberId: string,
      type: LicenseType,
      reason: string
    ): { ok: true } | { ok: false; error: string } => {
      if (activeAdmin?.role !== "AREA_ADMIN") {
        return {
          ok: false,
          error: "Only the assigned Area Executive Admin can reject renewals.",
        };
      }
      const target = members.find((m) => m.id === memberId);
      const lic = target?.licenses?.[type];
      if (!target || !lic || lic.approvalStatus !== "PENDING_RENEWAL_APPROVAL") {
        return { ok: false, error: "Pending renewal application not found." };
      }
      if (!isAreaCoveredByAdmin(target.area, activeAdmin)) {
        return {
          ok: false,
          error:
            "Area restriction: You can only review renewals inside your assigned area(s).",
        };
      }

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);
      const cleanReason =
        reason.trim() || "Renewal certificate requires re-submission.";
      const rejectedEntry: LicenseHistoryEntry = {
        id: `hist-ren-rej-${type}-${Date.now()}`,
        action: "REJECTED",
        licenseNumber: lic.licenseNumber ?? "-",
        issueDate: lic.issueDate ?? today,
        expiryDate: lic.expiryDate ?? today,
        fileName: lic.fileName ?? "",
        mimeType: lic.mimeType ?? "application/octet-stream",
        previewUrl: lic.previewUrl,
        uploadedAt: lic.uploadedAt ?? nowIso,
        actorName: activeAdmin.name,
        actorRole: "AREA_EXECUTIVE",
        reviewedAt: nowIso,
        rejectionReason: cleanReason,
      };

      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                licenses: {
                  ...(m.licenses ?? {}),
                  [type]: {
                    ...lic,
                    approvalStatus: "REJECTED",
                    rejectionReason: cleanReason,
                    history: [rejectedEntry, ...lic.history],
                  },
                },
              }
            : m
        )
      );

      const label = LICENSE_LABELS[type];
      setNotifications((prev) => [
        {
          id: `notif-lic-ren-rej-mem-${memberId}-${type}-${Date.now()}`,
          title: `Renewal Rejected – ${label}`,
          message: `Your ${label} renewal was rejected by Area Executive (${activeAdmin.name}): ${cleanReason}`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "warning",
          area: target.area,
          targetMemberId: target.id,
          targetRole: "MEMBER",
          category: "LICENSE_RENEWAL",
          licenseType: type,
        },
        {
          id: `notif-lic-ren-rej-exec-${memberId}-${type}-${Date.now()}`,
          title: `Renewal Rejected – ${target.hostelName}`,
          message: `You rejected ${label} renewal for ${target.ownerName} (${target.area}): ${cleanReason}`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "warning",
          area: target.area,
          targetAdminId: activeAdmin.id,
          targetRole: "AREA_EXECUTIVE",
          category: "LICENSE_RENEWAL",
          licenseType: type,
        },
        {
          id: `notif-lic-ren-rej-super-${memberId}-${type}-${Date.now()}`,
          title: `Renewal Rejected – ${target.hostelName}`,
          message: `Area Executive ${activeAdmin.name} rejected ${label} renewal for ${target.ownerName} (${target.area}): ${cleanReason}`,
          timestamp: "Just now",
          notificationDate: today,
          read: false,
          type: "warning",
          area: target.area,
          targetRole: "SUPER_ADMIN",
          category: "LICENSE_RENEWAL",
          licenseType: type,
        },
        ...prev,
      ]);

      return { ok: true };
    },
    [activeAdmin, members]
  );

  const ensureStarterDocsForAreaAdmin = useCallback((admin: AdminUser) => {
    if (admin.role !== "AREA_ADMIN") return;
    setAreaAdminDocuments((prev) => {
      const hasOwn = prev.some(
        (d) =>
          d.areaAdminId === admin.id ||
          d.areaAdminEmail.trim().toLowerCase() ===
            admin.email.trim().toLowerCase()
      );
      if (hasOwn) return prev;
      const starter = createStarterAreaAdminDocuments(admin);
      return [...starter, ...prev];
    });
  }, []);

  const uploadAreaAdminDocument = useCallback(
    (
      input: AreaAdminDocUploadInput
    ):
      | { ok: true; doc: AreaAdminDocumentRecord }
      | { ok: false; error: string } => {
      if (!activeAdmin || activeAdmin.role !== "AREA_ADMIN") {
        return {
          ok: false,
          error: "Only signed-in Area Executive Admins can upload My Documents.",
        };
      }
      const created = areaDocumentService.createAreaDocumentRecord(
        activeAdmin,
        input
      );
      setAreaAdminDocuments((prev) => [created, ...prev]);

      const adminNotifs =
        areaDocumentService.buildSubmissionNotificationsForAdmins(
          created,
          false
        );
      setNotifications((prev) => [...adminNotifs, ...prev]);

      return { ok: true, doc: created };
    },
    [activeAdmin]
  );

  const renewAreaAdminDocument = useCallback(
    (
      docId: string,
      input: AreaAdminDocUploadInput
    ):
      | { ok: true; doc: AreaAdminDocumentRecord }
      | { ok: false; error: string } => {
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

      const renewed = areaDocumentService.renewAreaDocumentRecord(
        existing,
        activeAdmin,
        input
      );
      setAreaAdminDocuments((prev) =>
        prev.map((d) => (d.id === docId ? renewed : d))
      );

      const adminNotifs =
        areaDocumentService.buildSubmissionNotificationsForAdmins(
          renewed,
          true
        );
      setNotifications((prev) => [...adminNotifs, ...prev]);

      return { ok: true, doc: renewed };
    },
    [activeAdmin, areaAdminDocuments]
  );

  const approveAreaAdminDocument = useCallback(
    (docId: string): { ok: true } | { ok: false; error: string } => {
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

      const updated = areaDocumentService.reviewAreaDocumentRecord(
        existing,
        activeAdmin,
        "APPROVED"
      );
      setAreaAdminDocuments((prev) =>
        prev.map((d) => (d.id === docId ? updated : d))
      );

      const areaExecAlert =
        areaDocumentService.buildReviewNotificationForAreaAdmin(
          updated,
          activeAdmin.name,
          "APPROVED"
        );
      setNotifications((prev) => [
        areaExecAlert,
        ...prev.map((n) =>
          n.areaAdminDocId === docId
            ? { ...n, documentApprovalStatus: "APPROVED" as const }
            : n
        ),
      ]);

      return { ok: true };
    },
    [activeAdmin, areaAdminDocuments]
  );

  const rejectAreaAdminDocument = useCallback(
    (
      docId: string,
      reason: string
    ): { ok: true } | { ok: false; error: string } => {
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

      const updated = areaDocumentService.reviewAreaDocumentRecord(
        existing,
        activeAdmin,
        "REJECTED",
        reason
      );
      setAreaAdminDocuments((prev) =>
        prev.map((d) => (d.id === docId ? updated : d))
      );

      const areaExecAlert =
        areaDocumentService.buildReviewNotificationForAreaAdmin(
          updated,
          activeAdmin.name,
          "REJECTED"
        );
      setNotifications((prev) => [
        areaExecAlert,
        ...prev.map((n) =>
          n.areaAdminDocId === docId
            ? { ...n, documentApprovalStatus: "REJECTED" as const }
            : n
        ),
      ]);

      return { ok: true };
    },
    [activeAdmin, areaAdminDocuments]
  );

  const resetDemoState = useCallback(() => {
    setMembers(seedDemoMembers);
    setDistricts(seedDistricts);
    setAreas(seedAreas);
    setHostels(seedHostels);
    setMeetings(seedMeetings);
    setAttendance(seedAttendanceRecords);
    setAreaAdmins(seedAreaAdmins);
    setAreaAdminDocuments(mockAreaAdminDocuments);
    setNotifications([
      ...build30DayLicenseNotifications(
        seedDemoMembers,
        seedAreaAdmins,
        seedNotifications
      ),
      ...seedNotifications,
    ]);
    setActiveMemberId(null);
    setActiveApplicationId(null);
    try {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<PortalContextValue>(
    () => ({
      members,
      districts,
      areas,
      activeMember,
      activeApplication,
      hostels,
      activeMemberHostels,
      meetings,
      attendance,
      areaAdmins,
      activeAdmin,
      notifications,
      areaAdminDocuments,
      getDocumentMetaWithMemoryPreview,
      submitRegistrationApplication,
      processDemoPayment,
      signInMember,
      signOutMember,
      updateActiveMemberProfile,
      updateActiveMemberDocuments,
      addHostel,
      updateHostel,
      signInAdmin,
      switchDemoAdminRole,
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
      updateSubscriptionTier,
      createMeeting,
      createOwnerMeeting,
      updateMeeting,
      cancelMeeting,
      updateAttendanceStatus,
      markNotificationRead,
      markAllNotificationsReadForMember,
      markAllNotificationsReadForAdmin,
      submitMemberLicense,
      approveFirstTimeLicense,
      rejectFirstTimeLicense,
      approveRenewalLicense,
      rejectRenewalLicense,
      ensureStarterDocsForAreaAdmin,
      uploadAreaAdminDocument,
      renewAreaAdminDocument,
      approveAreaAdminDocument,
      rejectAreaAdminDocument,
      resetDemoState,
    }),
    [
      members,
      districts,
      areas,
      activeMember,
      activeApplication,
      hostels,
      activeMemberHostels,
      meetings,
      attendance,
      areaAdmins,
      activeAdmin,
      notifications,
      areaAdminDocuments,
      getDocumentMetaWithMemoryPreview,
      submitRegistrationApplication,
      processDemoPayment,
      signInMember,
      signOutMember,
      updateActiveMemberProfile,
      updateActiveMemberDocuments,
      addHostel,
      updateHostel,
      signInAdmin,
      switchDemoAdminRole,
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
      updateSubscriptionTier,
      createMeeting,
      createOwnerMeeting,
      updateMeeting,
      cancelMeeting,
      updateAttendanceStatus,
      markNotificationRead,
      markAllNotificationsReadForMember,
      markAllNotificationsReadForAdmin,
      submitMemberLicense,
      approveFirstTimeLicense,
      rejectFirstTimeLicense,
      approveRenewalLicense,
      rejectRenewalLicense,
      ensureStarterDocsForAreaAdmin,
      uploadAreaAdminDocument,
      renewAreaAdminDocument,
      approveAreaAdminDocument,
      rejectAreaAdminDocument,
      resetDemoState,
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

export { seedAdminUsers };
