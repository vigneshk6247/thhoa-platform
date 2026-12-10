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
  createMeetingNotificationsForArea,
  createRegistrationNotifications,
  filterMembersByArea,
  isLicenceExpired,
  isMemberApproved,
  resolveDistrictForArea,
  updateMembershipStatusRecord,
} from "@/lib/portalHelpers";
import { authService } from "@/services/auth.service";
import { hostelService } from "@/services/hostel.service";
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
  AreaRecord,
  AttendanceRecord,
  AttendanceStatus,
  DistrictRecord,
  DocumentKind,
  HostelLicenseRecord,
  HostelRecord,
  LicenseHistoryEntry,
  LicenseType,
  MeetingRecord,
  MemberAccount,
  MemberNotification,
  OwnerRegistrationDraft,
  PosterTemplateId,
  UploadedDocumentMeta,
} from "@/types/portal";

const LOCAL_STORAGE_KEY = "tnhoa_demo_portal_v2";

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
      buildingPhotoUrl?: string;
      nameBoardPhotoUrl?: string;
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
      logoPreviewUrl?: string;
      buildingPhotoUrl?: string;
      nameBoardPhotoUrl?: string;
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
    assignedArea: string,
    phone?: string,
    assignedDistrict?: string,
    photo?: string
  ) => void;
  reassignAreaExecutive: (
    id: string,
    assignedDistrict: string,
    assignedArea: string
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
      if (Array.isArray(parsed.members) && parsed.members.length > 0) {
        const seedById = new Map(seedDemoMembers.map((s) => [s.id, s]));
        const migrated = parsed.members.map((m) => {
          const seed = seedById.get(m.id);
          if (seed && m.isDemoSeed) {
            return {
              ...m,
              applicationRef: m.applicationRef.startsWith("TNHOA-")
                ? seed.applicationRef
                : m.applicationRef,
              membershipNumber: m.membershipNumber
                ? m.membershipNumber.startsWith("TNHOA-")
                  ? (seed.membershipNumber ?? seed.applicationRef)
                  : m.membershipNumber
                : undefined,
              hostelCategory: m.hostelCategory ?? seed.hostelCategory,
              licenses:
                m.licenses && Object.keys(m.licenses).length > 0
                  ? m.licenses
                  : seed.licenses,
            };
          }
          return m;
        });
        const existingIds = new Set(migrated.map((m) => m.id));
        const missingSeedMembers = seedDemoMembers.filter(
          (seed) => !existingIds.has(seed.id)
        );
        nextMembers = [...migrated, ...missingSeedMembers];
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
        : areaAdmins;
      if (Array.isArray(parsed.areaAdmins)) {
        setAreaAdmins(nextAreaAdmins);
      }
      if (parsed.activeAdmin !== undefined) {
        setActiveAdmin(parsed.activeAdmin);
      }
      const baseNotifs = Array.isArray(parsed.notifications)
        ? parsed.notifications
        : notifications;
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
      const result = await paymentService.simulatePayment(outcome);

      const targetMember = members.find((m) => m.id === activeApplicationId);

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
        buildingPhotoUrl?: string;
        nameBoardPhotoUrl?: string;
      },
      payment?: {
        paymentRef?: string;
        feePaid?: number;
      }
    ) => {
      if (!activeMember || !isMemberApproved(activeMember)) {
        return null;
      }
      const normalizedTargetArea = data.area.trim().toLowerCase();
      const isSameArea =
        normalizedTargetArea === activeMember.area.trim().toLowerCase();
      const alreadyPaidForArea = hostels.some(
        (h) =>
          h.ownerId === activeMember.id &&
          h.area.trim().toLowerCase() === normalizedTargetArea &&
          (Boolean(h.paymentRef) || (h.feePaid ?? 0) > 0)
      );
      const isAreaFreeOrUnlocked = isSameArea || alreadyPaidForArea;

      // Free in member's registered area or any area already paid for; new outside area requires demo payment
      if (!isAreaFreeOrUnlocked && !payment?.paymentRef) {
        return null;
      }

      const resolvedArea = isSameArea ? activeMember.area : data.area.trim();
      const resolvedDistrict = resolveDistrictForArea(
        resolvedArea,
        areas,
        activeMember.district
      );
      const existingAreaHostel = hostels.find(
        (h) =>
          h.ownerId === activeMember.id &&
          h.area.trim().toLowerCase() === normalizedTargetArea &&
          Boolean(h.certificateNumber)
      );
      const distinctExistingAreas = new Set(
        hostels
          .filter((h) => h.ownerId === activeMember.id)
          .map((h) => h.area.trim().toLowerCase())
      );
      distinctExistingAreas.add(activeMember.area.trim().toLowerCase());
      const sequenceIndex = existingAreaHostel
        ? 0
        : isSameArea
          ? 0
          : distinctExistingAreas.size;
      const baseMemNo =
        activeMember.membershipNumber ?? activeMember.applicationRef;
      const certificateNumber =
        existingAreaHostel?.certificateNumber ??
        buildAreaCertificateNumber(baseMemNo, resolvedArea, areas, sequenceIndex);

      const created = hostelService.createHostelRecord(
        activeMember.id,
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
      return created;
    },
    [activeMember, areas, hostels]
  );

  const updateHostel = useCallback(
    (
      hostelId: string,
      data: HostelFormInput,
      media: {
        logoPreviewUrl?: string;
        buildingPhotoUrl?: string;
        nameBoardPhotoUrl?: string;
      }
    ) => {
      setHostels((prev) =>
        prev.map((h) => {
          if (h.id !== hostelId) return h;
          return {
            ...h,
            name: data.name,
            bedCapacity: data.bedCapacity,
            area: h.area,
            address: data.address,
            pinCode: data.pinCode,
            contactNumber: data.contactNumber,
            additionalInfo: data.additionalInfo,
            logoPreviewUrl: media.logoPreviewUrl ?? h.logoPreviewUrl,
            buildingPhotoUrl: media.buildingPhotoUrl ?? h.buildingPhotoUrl,
            nameBoardPhotoUrl: media.nameBoardPhotoUrl ?? h.nameBoardPhotoUrl,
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
      const target = members.find((m) => m.id === memberId);
      if (!target) return;

      const updated = updateMembershipStatusRecord(target, "ACTIVE");
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );

      setHostels((prev) => {
        const alreadyHasHostel = prev.some((h) => h.ownerId === target.id);
        if (alreadyHasHostel) return prev;
        const now = new Date().toISOString();
        return [
          {
            id: `hst-${target.id}`,
            ownerId: target.id,
            name: target.hostelName,
            bedCapacity: target.bedCapacity,
            area: target.area,
            address: target.address,
            pinCode: target.pinCode,
            contactNumber: target.phone,
            additionalInfo: `Primary registered branch (${updated.membershipNumber})`,
            buildingPhotoUrl: "/images/tem1.png",
            nameBoardPhotoUrl: "/images/post1.jpeg",
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ];
      });

      setNotifications((prev) => [
        {
          id: `notif-approve-${target.id}-${Date.now()}`,
          title: `Membership Approved — ${updated.membershipNumber}`,
          message:
            "Your TNHOA membership is now ACTIVE. Your Digital Membership Certificate, Member ID Card, and branch management are unlocked.",
          timestamp: "Just now",
          notificationDate: new Date().toISOString().slice(0, 10),
          read: false,
          type: "success",
          area: target.area,
          targetMemberId: target.id,
        },
        ...prev,
      ]);
    },
    [members]
  );

  const rejectMemberApplication = useCallback(
    (memberId: string, reason?: string) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;

      const updated = updateMembershipStatusRecord(target, "REJECTED", reason);
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );

      setNotifications((prev) => [
        {
          id: `notif-reject-${target.id}-${Date.now()}`,
          title: "Membership Application Rejected",
          message: updated.rejectionReason ?? "Application rejected during verification.",
          timestamp: "Just now",
          notificationDate: new Date().toISOString().slice(0, 10),
          read: false,
          type: "warning",
          area: target.area,
          targetMemberId: target.id,
        },
        ...prev,
      ]);
    },
    [members]
  );

  const suspendMemberAccount = useCallback(
    (memberId: string) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const updated = updateMembershipStatusRecord(target, "SUSPENDED");
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );
      setNotifications((prev) => [
        {
          id: `notif-suspend-${target.id}-${Date.now()}`,
          title: "Membership Suspended",
          message:
            "Your membership status has been marked as Suspended by the State Administration.",
          timestamp: "Just now",
          notificationDate: new Date().toISOString().slice(0, 10),
          read: false,
          type: "warning",
          area: target.area,
          targetMemberId: target.id,
        },
        ...prev,
      ]);
    },
    [members]
  );

  const reinstateMemberAccount = useCallback(
    (memberId: string) => {
      const target = members.find((m) => m.id === memberId);
      if (!target) return;
      const updated = updateMembershipStatusRecord(target, "ACTIVE");
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );
    },
    [members]
  );

  const addDistrict = useCallback((name: string) => {
    const record: DistrictRecord = {
      id: `dist-${name.trim().toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      name: name.trim(),
      state: "Tamil Nadu",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDistricts((prev) => [record, ...prev]);
    return record;
  }, []);

  const addArea = useCallback(
    (districtId: string, name: string, code: string, description?: string) => {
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
    [districts]
  );

  const updateArea = useCallback(
    (
      areaId: string,
      updates: { name: string; code: string; description?: string }
    ) => {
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
    []
  );

  const addAreaAdmin = useCallback(
    (
      name: string,
      email: string,
      assignedArea: string,
      phone = "+91 98400 00000",
      assignedDistrict?: string,
      photo = "/images/img5.png"
    ) => {
      const matchedArea = areas.find((a) => a.name === assignedArea);
      const district =
        assignedDistrict ?? matchedArea?.districtName ?? "Chennai";
      const normalizedEmail = email.trim().toLowerCase();
      setAreaAdmins((prev) => [
        {
          id: `exec-${Date.now()}`,
          name: name.trim(),
          email: normalizedEmail,
          phone: phone.trim(),
          photo,
          assignedDistrict: district,
          assignedArea,
          active: true,
        },
        ...prev.filter(
          (existing) =>
            existing.assignedArea !== assignedArea &&
            existing.email.trim().toLowerCase() !== normalizedEmail
        ),
      ]);
    },
    [areas]
  );

  const reassignAreaExecutive = useCallback(
    (id: string, assignedDistrict: string, assignedArea: string) => {
      setAreaAdmins((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, assignedDistrict, assignedArea }
            : a
        )
      );
      setActiveAdmin((prev) =>
        prev && prev.id === id
          ? {
              ...prev,
              assignedDistrict,
              assignedArea,
              title: `Area Executive Admin — ${assignedArea}`,
            }
          : prev
      );
    },
    []
  );

  const removeAreaExecutive = useCallback((id: string) => {
    setAreaAdmins((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const toggleAreaAdmin = useCallback((id: string) => {
    setAreaAdmins((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
    );
  }, []);

  const notifyApprovedMembersForMeeting = useCallback(
    (meeting: MeetingRecord, action: "CREATED" | "UPDATED" | "CANCELLED") => {
      const approvedAreaMembers = filterMembersByArea(
        members,
        meeting.area
      ).filter(isMemberApproved);

      const newNotifs = createMeetingNotificationsForArea(
        meeting,
        action,
        approvedAreaMembers,
        areaAdmins,
        members
      );

      if (newNotifs.length > 0) {
        setNotifications((prev) => [...newNotifs, ...prev]);
      }
      return newNotifs.length;
    },
    [areaAdmins, members]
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
            e.email.trim().toLowerCase() ===
              activeMember.email.trim().toLowerCase()
        );

      const createdByRole =
        extra?.createdByRole ??
        activeAdmin?.role ??
        (activeMemberExec ? "AREA_ADMIN" : undefined);
      const createdByName =
        extra?.createdByName ?? activeAdmin?.name ?? activeMemberExec?.name;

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
      notifyApprovedMembersForMeeting(created, "CREATED");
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
    [notifyApprovedMembersForMeeting]
  );

  const cancelMeeting = useCallback(
    (meetingId: string) => {
      const existing = meetings.find((m) => m.id === meetingId);
      if (!existing) return;
      const cancelled: MeetingRecord = { ...existing, status: "Cancelled" };
      setMeetings((prev) =>
        prev.map((m) => (m.id === meetingId ? cancelled : m))
      );
      notifyApprovedMembersForMeeting(cancelled, "CANCELLED");
    },
    [meetings, notifyApprovedMembersForMeeting]
  );

  const updateAttendanceStatus = useCallback(
    (meetingId: string, memberId: string, status: AttendanceStatus) => {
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
    [members]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsReadForMember = useCallback(
    (member: MemberAccount) => {
      setNotifications((prev) =>
        prev.map((n) => {
          const belongsToMember =
            n.targetMemberId === member.id ||
            (!n.targetMemberId && n.area === member.area);
          return belongsToMember ? { ...n, read: true } : n;
        })
      );
    },
    []
  );

  const markAllNotificationsReadForAdmin = useCallback((admin: AdminUser) => {
    const normalizedArea = admin.assignedArea.trim().toLowerCase();
    setNotifications((prev) =>
      prev.map((n) => {
        if (admin.role === "SUPER_ADMIN") {
          const isSuper =
            n.targetRole !== "MEMBER" && n.targetRole !== "AREA_EXECUTIVE";
          return isSuper ? { ...n, read: true } : n;
        }
        if (n.targetRole === "MEMBER" || n.targetRole === "SUPER_ADMIN") {
          return n;
        }
        const belongsToArea =
          n.targetAdminId === admin.id ||
          (n.area ?? "").trim().toLowerCase() === normalizedArea ||
          (n.category !== "REGISTRATION" && n.area === "All Tamil Nadu");
        return belongsToArea ? { ...n, read: true } : n;
      })
    );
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

      const areaExec = areaAdmins.find(
        (e) =>
          e.active &&
          e.assignedArea.trim().toLowerCase() ===
            target.area.trim().toLowerCase()
      );
      const label = LICENSE_LABELS[type];
      const memberIdDisplay = target.membershipNumber ?? target.applicationRef;
      const newAlerts: MemberNotification[] = [];

      if (isRenewal) {
        if (areaExec) {
          newAlerts.push({
            id: `notif-lic-ren-exec-${memberId}-${type}-${Date.now()}`,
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
        });
      } else {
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
        return [memberAlert, ...expAlerts, ...cleaned];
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

      setNotifications((prev) => [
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
        ...prev,
      ]);

      return { ok: true };
    },
    [activeAdmin, members]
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
      if (
        target.area.trim().toLowerCase() !==
        activeAdmin.assignedArea.trim().toLowerCase()
      ) {
        return {
          ok: false,
          error:
            "Area restriction: You can only approve renewals for members inside your assigned area.",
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
      if (
        target.area.trim().toLowerCase() !==
        activeAdmin.assignedArea.trim().toLowerCase()
      ) {
        return {
          ok: false,
          error:
            "Area restriction: You can only review renewals inside your assigned area.",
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

  const resetDemoState = useCallback(() => {
    setMembers(seedDemoMembers);
    setDistricts(seedDistricts);
    setAreas(seedAreas);
    setHostels(seedHostels);
    setMeetings(seedMeetings);
    setAttendance(seedAttendanceRecords);
    setAreaAdmins(seedAreaAdmins);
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
      submitMemberLicense,
      approveFirstTimeLicense,
      rejectFirstTimeLicense,
      approveRenewalLicense,
      rejectRenewalLicense,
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
      submitMemberLicense,
      approveFirstTimeLicense,
      rejectFirstTimeLicense,
      approveRenewalLicense,
      rejectRenewalLicense,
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
