"use client";

import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileX,
  History,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import {
  computeLicenseEffectiveStatus,
  computeMemberLicenseStats,
  computeOverallLicenseStatus,
  exportLicensesToExcel,
  filterMembersByLicenseCriteria,
  getDaysRemaining,
  getMemberLicenseRecord,
  getNearestLicenseExpiry,
  getRequiredLicenseTypes,
  inferHostelCategory,
  LICENSE_LABELS,
} from "@/lib/licenseHelpers";
import {
  filterMembersByAreas,
  formatAdminAssignedAreas,
  formatDisplayDate,
  getAdminAssignedAreas,
  isAreaCoveredByAdmin,
} from "@/lib/portalHelpers";
import type {
  HostelCategory,
  HostelLicenseRecord,
  HostelRecord,
  LicenseEffectiveStatus,
  LicenseType,
  MemberAccount,
} from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { LicenseStatusBadge } from "@/components/licenses/LicenseStatusBadge";
import {
  downloadLicenseArtifact,
  LicensePreviewModal,
  openLicenseInNewTab,
} from "@/components/licenses/LicensePreviewModal";
import { ConfirmActionDialog } from "@/components/portal/ConfirmActionDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AdminLicenseWorkspaceProps {
  mode: "SUPER_ADMIN" | "AREA_ADMIN";
}

interface LicenseWorkspaceMember extends MemberAccount {
  licenseHostelId: string;
  workspaceKey: string;
  branchStatus?: HostelRecord["registrationStatus"];
}

const STATUS_FILTER_OPTIONS: {
  value: "ALL" | LicenseEffectiveStatus;
  label: string;
}[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "EXPIRED", label: "Expired" },
  { value: "EXPIRING_SOON", label: "Expiring Within 30 Days" },
  { value: "NOT_UPLOADED", label: "Not Uploaded" },
  { value: "PENDING_APPROVAL", label: "Pending Approval" },
  { value: "PENDING_RENEWAL_APPROVAL", label: "Pending Renewal Approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export function AdminLicenseWorkspace({ mode }: AdminLicenseWorkspaceProps) {
  const {
    activeAdmin,
    members,
    hostels,
    districts,
    areas,
    approveFirstTimeLicense,
    rejectFirstTimeLicense,
    approveRenewalLicense,
    rejectRenewalLicense,
    refreshCurrentSession,
  } = usePortal();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const assignedAreas = useMemo(
    () => getAdminAssignedAreas(activeAdmin),
    [activeAdmin]
  );
  const assignedArea =
    formatAdminAssignedAreas(activeAdmin) || (activeAdmin?.assignedArea ?? "");
  const isReadOnlyAdmin = activeAdmin?.role === "ADMIN";
  const scopedMembers = useMemo(
    () =>
      mode === "AREA_ADMIN"
        ? filterMembersByAreas(members, assignedAreas, hostels)
        : members,
    [mode, members, hostels, assignedAreas]
  );
  const reviewMembers = useMemo<LicenseWorkspaceMember[]>(
    () =>
      scopedMembers.flatMap<LicenseWorkspaceMember>((member) => {
        const ownerId = member.backendUserId ?? member.id;
        const ownedHostels = hostels.filter(
          (hostel) => hostel.ownerId === ownerId
        );
        if (ownedHostels.length === 0) {
          return [
            {
              ...member,
              hostelName: member.hostelName,
              hostelCategory: member.hostelCategory,
              bedCapacity: member.bedCapacity,
              district: member.district,
              area: member.area,
              address: member.address,
              pinCode: member.pinCode,
              licenses: {},
              licenseHostelId: "",
              workspaceKey: `${member.id}:unregistered`,
              branchStatus: undefined,
            },
          ];
        }
        return ownedHostels.map((hostel) => ({
          ...member,
          hostelName: hostel.name,
          hostelCategory: hostel.category ?? member.hostelCategory,
          bedCapacity: hostel.bedCapacity,
          district: hostel.district ?? member.district,
          area: hostel.area,
          address: hostel.address,
          pinCode: hostel.pinCode,
          licenses:
            hostel.licenses ??
            (hostel.isPrimaryBranch ? member.licenses : {}),
          licenseHostelId: hostel.id,
          workspaceKey: hostel.id,
          branchStatus: hostel.registrationStatus,
        }));
      }),
    [scopedMembers, hostels]
  );

  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | HostelCategory>(
    "ALL"
  );
  const [licenseTypeFilter, setLicenseTypeFilter] = useState<
    "ALL" | LicenseType
  >("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | LicenseEffectiveStatus
  >("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [previewLicense, setPreviewLicense] =
    useState<HostelLicenseRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{
    member: MemberAccount;
    type: LicenseType;
    hostelId: string;
    isRenewal: boolean;
  } | null>(null);

  const stats = useMemo(
    () => computeMemberLicenseStats(reviewMembers),
    [reviewMembers]
  );

  const filteredMembers = useMemo(
    () =>
      filterMembersByLicenseCriteria(reviewMembers, {
        search,
        district: mode === "SUPER_ADMIN" ? districtFilter : "All",
        area: mode === "SUPER_ADMIN" ? areaFilter : "All",
        hostelCategory: categoryFilter,
        licenseType: licenseTypeFilter,
        status: statusFilter,
      }),
    [
      reviewMembers,
      search,
      mode,
      districtFilter,
      areaFilter,
      categoryFilter,
      licenseTypeFilter,
      statusFilter,
    ]
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredMembers.length / pageSize))
  );
  const pageMembers = filteredMembers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const selectedMember = useMemo(
    () =>
      reviewMembers.find((member) => member.workspaceKey === selectedMemberId) ??
      null,
    [reviewMembers, selectedMemberId]
  );

  const availableAreas = useMemo(() => {
    if (districtFilter === "All") return areas;
    return areas.filter(
      (a) => a.districtName.toLowerCase() === districtFilter.toLowerCase()
    );
  }, [areas, districtFilter]);

  const handleExportExcel = () => {
    if (filteredMembers.length === 0) {
      toast.info("No matching license records to export for the current filters.");
      return;
    }
    const slug =
      mode === "AREA_ADMIN"
        ? `tnhoa-${assignedArea.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-licenses`
        : "tnhoa-statewide-licenses";
    const { exportedCount, filename } = exportLicensesToExcel(
      filteredMembers,
      slug
    );
    toast.success(
      `Exported ${exportedCount} filtered license record(s) to ${filename}.`
    );
  };

  const resetFilters = () => {
    setPage(1);
    setSearch("");
    setDistrictFilter("All");
    setAreaFilter("All");
    setCategoryFilter("ALL");
    setLicenseTypeFilter("ALL");
    setStatusFilter("ALL");
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshCurrentSession();
      toast.success("License records refreshed.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not refresh license records."
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* License Summary Stats Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Approved Licenses</span>
            <CheckCircle2 className="h-4 w-4 text-[#147D78]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#147D78]">
            {stats.approvedLicenses}
          </p>
          <p className="text-[11px] text-[#687586]">
            of {stats.totalLicenses} total required
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Expiring &le; 30 Days</span>
            <AlertTriangle className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-orange-700">
            {stats.expiringWithin30Days}
          </p>
          <p className="text-[11px] text-[#687586]">30-day expiry window</p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>Expired Licenses</span>
            <XCircle className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-red-700">
            {stats.expiredLicenses}
          </p>
          <p className="text-[11px] text-[#687586]">Immediate renewal needed</p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#687586]">
            <span>
              {mode === "AREA_ADMIN"
                ? "Pending Renewals"
                : "Pending 1st-Time / Renewals"}
            </span>
            <Clock className="h-4 w-4 text-[#D6A94F]" />
          </div>
          <p className="mt-2 font-heading text-2xl font-extrabold text-[#101E32]">
            {mode === "AREA_ADMIN"
              ? stats.pendingRenewalApprovals
              : `${stats.pendingFirstTimeApprovals} / ${stats.pendingRenewalApprovals}`}
          </p>
          <p className="text-[11px] text-[#687586]">
            Not Uploaded: {stats.notUploadedLicenses}
          </p>
        </div>
      </div>

      {/* Permission Rule Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#147D78]/35 bg-white px-5 py-3.5 text-xs text-[#172B43]">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#147D78]" />
          <span>
            {mode === "SUPER_ADMIN" ? (
              <>
                <strong className="text-[#101E32]">Super Admin Authority:</strong>{" "}
                You review and approve/reject <strong>first-time license submissions</strong>.{" "}
                Renewal approvals are handled strictly by the assigned{" "}
                <strong>Area Executive Admin</strong>.
              </>
            ) : (
              <>
                <strong className="text-[#101E32]">
                  Area Executive Authority ({assignedArea}):
                </strong>{" "}
                Scoped strictly to <strong>{assignedArea}</strong>. You review and
                approve/reject <strong>license renewal applications</strong>. First-time
                submissions require Super Admin approval.
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh Licenses</span>
          </Button>
          <Button
            type="button"
            variant="teal"
            size="sm"
            onClick={handleExportExcel}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download Excel (.xlsx)</span>
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search member ID, owner, hostel, phone, area..."
              className="pl-10"
            />
          </div>

          {mode === "SUPER_ADMIN" && (
            <>
              <select
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setAreaFilter("All");
                  setPage(1);
                }}
                aria-label="Filter by district"
                className="flex h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
              >
                <option value="All">All Districts</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={areaFilter}
                onChange={(e) => {
                  setAreaFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by area"
                className="flex h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
              >
                <option value="All">All Areas</option>
                {availableAreas.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </>
          )}

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as "ALL" | HostelCategory);
              setPage(1);
            }}
            aria-label="Filter by hostel category"
            className="flex h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
          >
            <option value="ALL">All Hostel Categories</option>
            <option value="MENS">Men&apos;s Hostel (4 Licenses)</option>
            <option value="WOMENS">Women&apos;s Hostel (5 Licenses)</option>
          </select>

          <select
            value={licenseTypeFilter}
            onChange={(e) => {
              setLicenseTypeFilter(e.target.value as "ALL" | LicenseType);
              setPage(1);
            }}
            aria-label="Filter by license type"
            className="flex h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
          >
            <option value="ALL">All License Types</option>
            <option value="FSSAI">FSSAI License</option>
            <option value="BUILDING_STABILITY">
              Building Stability Certificate
            </option>
            <option value="FIRE_SAFETY">Fire &amp; Safety Certificate</option>
            <option value="SANITARY">Sanitary Certificate</option>
            <option value="SINGLE_WINDOW">
              Single Window License (Women&apos;s)
            </option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | LicenseEffectiveStatus);
              setPage(1);
            }}
            aria-label="Filter by license status"
            className="flex h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101E32]"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between gap-2 text-xs text-[#687586]">
            <span>
              Showing <strong className="text-[#101E32]">{filteredMembers.length}</strong>{" "}
              record(s)
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#147D78] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Quick Status Filter Pills */}
        <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setStatusFilter(opt.value);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === opt.value
                  ? "bg-[#101E32] text-white"
                  : "border border-[#E5E7EB] bg-[#F4F2ED]/60 text-[#687586] hover:text-[#101E32]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* License Records Table */}
      {filteredMembers.length === 0 ? (
        <EmptyState
          title="No matching license records"
          description="Try clearing or adjusting your district, area, category, license type, or status filters."
          actionLabel="Clear Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[#E5E7EB] bg-white shadow-2xs">
          <table className="w-full min-w-[1180px] text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F4F2ED]/80 text-[#101E32]">
              <tr>
                <th className="px-4 py-3.5 font-heading font-bold">
                  Member / Centre
                </th>
                <th className="px-3 py-3.5 font-heading font-bold">
                  Category &amp; Area
                </th>
                <th className="px-3 py-3.5 font-heading font-bold">FSSAI</th>
                <th className="px-3 py-3.5 font-heading font-bold">
                  Building Stability
                </th>
                <th className="px-3 py-3.5 font-heading font-bold">
                  Fire &amp; Safety
                </th>
                <th className="px-3 py-3.5 font-heading font-bold">Sanitary</th>
                <th className="px-3 py-3.5 font-heading font-bold">
                  Single Window
                </th>
                <th className="px-3 py-3.5 font-heading font-bold">
                  Nearest Expiry
                </th>
                <th className="px-3 py-3.5 font-heading font-bold">Overall</th>
                <th className="px-4 py-3.5 font-heading font-bold text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {pageMembers.map((member) => {
                const category = inferHostelCategory(member);
                const membershipId =
                  member.membershipNumber ?? member.applicationRef;
                const nearestExpiry = getNearestLicenseExpiry(member);
                const overall = computeOverallLicenseStatus(member);

                const renderCellBadge = (type: LicenseType) => {
                  if (type === "SINGLE_WINDOW" && category === "MENS") {
                    return (
                      <span className="text-[11px] font-medium text-[#687586]">
                        N/A (Men&apos;s)
                      </span>
                    );
                  }
                  const lic = member.licenses?.[type];
                  const eff = computeLicenseEffectiveStatus(lic);
                  const rem = getDaysRemaining(lic?.expiryDate);
                  return <LicenseStatusBadge status={eff} remainingDays={rem} />;
                };

                return (
                  <tr
                    key={member.workspaceKey}
                    className="transition-colors hover:bg-[#F4F2ED]/45"
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-heading text-xs font-extrabold text-[#147D78]">
                        {membershipId}
                      </p>
                      <p className="mt-0.5 font-bold text-[#101E32]">
                        {member.ownerName}
                      </p>
                      <p className="inline-flex items-center gap-1 text-[#687586]">
                        <Building2 className="h-3 w-3" />
                        <span>{member.hostelName}</span>
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge
                        variant={category === "WOMENS" ? "goldSolid" : "muted"}
                      >
                        {category === "WOMENS" ? "Women's" : "Men's"}
                      </Badge>
                      <p className="mt-1 font-semibold text-[#101E32]">
                        {member.district}
                      </p>
                      <p className="text-[11px] text-[#687586]">{member.area}</p>
                      {member.branchStatus === "PENDING_VERIFICATION" && (
                        <Badge variant="goldSolid" className="mt-1">
                          Branch pending Super Admin approval
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-3.5">{renderCellBadge("FSSAI")}</td>
                    <td className="px-3 py-3.5">
                      {renderCellBadge("BUILDING_STABILITY")}
                    </td>
                    <td className="px-3 py-3.5">
                      {renderCellBadge("FIRE_SAFETY")}
                    </td>
                    <td className="px-3 py-3.5">{renderCellBadge("SANITARY")}</td>
                    <td className="px-3 py-3.5">
                      {renderCellBadge("SINGLE_WINDOW")}
                    </td>
                    <td className="px-3 py-3.5 font-semibold text-[#101E32]">
                      {nearestExpiry ?? "-"}
                    </td>
                    <td className="px-3 py-3.5">
                      <LicenseStatusBadge status={overall} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedMemberId(member.workspaceKey)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {filteredMembers.length > 0 && (
        <PaginationControls
          page={currentPage}
          pageSize={pageSize}
          total={filteredMembers.length}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}

      {/* Inspect Member Licenses & Approval Modal */}
      <Dialog.Root
        open={Boolean(selectedMember)}
        onOpenChange={(open) => !open && setSelectedMemberId(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/80 backdrop-blur-xs" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[95vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            {selectedMember && (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Dialog.Title className="font-heading text-xl font-extrabold text-[#101E32]">
                        {selectedMember.ownerName} — {selectedMember.hostelName}
                      </Dialog.Title>
                      <Badge
                        variant={
                          inferHostelCategory(selectedMember) === "WOMENS"
                            ? "goldSolid"
                            : "teal"
                        }
                      >
                        {inferHostelCategory(selectedMember) === "WOMENS"
                          ? "Women's Hostel (5 Licenses)"
                          : "Men's Hostel (4 Licenses)"}
                      </Badge>
                      {selectedMember.branchStatus === "PENDING_VERIFICATION" && (
                        <Badge variant="goldSolid">
                          Hostel branch awaiting approval
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#687586]">
                      ID:{" "}
                      <strong>
                        {selectedMember.membershipNumber ??
                          selectedMember.applicationRef}
                      </strong>{" "}
                      • {selectedMember.district} — {selectedMember.area} •{" "}
                      {selectedMember.phone}
                    </p>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close license inspection dialog"
                      className="rounded-lg p-1.5 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </Dialog.Close>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {getRequiredLicenseTypes(
                    inferHostelCategory(selectedMember)
                  ).map((type) => {
                    const rec = getMemberLicenseRecord(selectedMember, type);
                    const eff = computeLicenseEffectiveStatus(rec);
                    const rem = getDaysRemaining(rec.expiryDate);

                    const canSuperApproveFirstTime =
                      mode === "SUPER_ADMIN" &&
                      !isReadOnlyAdmin &&
                      Boolean(selectedMember.licenseHostelId) &&
                      eff === "PENDING_APPROVAL";
                    const canAreaApproveRenewal =
                      mode === "AREA_ADMIN" &&
                      Boolean(selectedMember.licenseHostelId) &&
                      eff === "PENDING_RENEWAL_APPROVAL" &&
                      isAreaCoveredByAdmin(selectedMember.area, activeAdmin);

                    return (
                      <div
                        key={type}
                        className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 space-y-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-heading text-sm font-extrabold text-[#101E32]">
                              {LICENSE_LABELS[type]}
                            </h3>
                            <LicenseStatusBadge status={eff} remainingDays={rem} />
                          </div>

                          {rec.fileName ? (
                            <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#E5E7EB] bg-white p-3 text-xs">
                              <div>
                                <dt className="text-[#687586]">License No.</dt>
                                <dd className="font-bold text-[#101E32]">
                                  {rec.licenseNumber || "-"}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#687586]">Issue Date</dt>
                                <dd className="font-semibold text-[#101E32]">
                                  {formatDisplayDate(rec.issueDate) || rec.issueDate || "-"}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#687586]">Expiry Date</dt>
                                <dd className="font-bold text-[#147D78]">
                                  {formatDisplayDate(rec.expiryDate) || rec.expiryDate || "-"}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#687586]">File</dt>
                                <dd className="truncate font-semibold text-[#101E32]">
                                  {rec.fileName}
                                </dd>
                              </div>
                            </dl>
                          ) : (
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-[#E5E7EB] bg-white p-3 text-xs text-[#687586]">
                              <FileX className="h-4 w-4" />
                              <span>Document not uploaded yet</span>
                            </div>
                          )}

                          {rec.approvedByName && (
                            <p className="mt-2 text-[11px] font-medium text-[#147D78]">
                              Approved by {rec.approvedByName} (
                              {rec.approvedByRole === "AREA_EXECUTIVE"
                                ? "Area Executive"
                                : "Super Admin"}
                              )
                            </p>
                          )}

                          {rec.rejectionReason && (
                            <p className="mt-2 rounded-lg bg-red-50 p-2 text-[11px] text-red-700">
                              <strong>Rejection Reason:</strong>{" "}
                              {rec.rejectionReason}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2.5 border-t border-[#E5E7EB] pt-3">
                          {rec.fileName && (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setPreviewLicense(rec)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Preview Document</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => downloadLicenseArtifact(rec)}
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>Download Original</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => openLicenseInNewTab(rec)}
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Open Tab</span>
                              </Button>
                            </div>
                          )}

                          {/* First-time Super Admin Actions */}
                          {canSuperApproveFirstTime && (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="teal"
                                size="sm"
                                onClick={async () => {
                                  const res = await approveFirstTimeLicense(
                                    selectedMember.id,
                                    type,
                                    selectedMember.licenseHostelId
                                  );
                                  if (res.ok) {
                                    toast.success(
                                      `Approved first-time ${LICENSE_LABELS[type]} for ${selectedMember.ownerName}.`
                                    );
                                  } else {
                                    toast.error(res.error);
                                  }
                                }}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Approve First-Time</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:bg-red-50"
                                onClick={() =>
                                  setRejectTarget({
                                    member: selectedMember,
                                    type,
                                    hostelId: selectedMember.licenseHostelId,
                                    isRenewal: false,
                                  })
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject</span>
                              </Button>
                            </div>
                          )}

                          {/* Area Executive Cannot Approve First-Time */}
                          {mode === "AREA_ADMIN" && eff === "PENDING_APPROVAL" && (
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                              <Lock className="h-3.5 w-3.5" />
                              First-time submission — Super Admin approval only
                            </p>
                          )}

                          {/* Renewal Area Executive Actions */}
                          {canAreaApproveRenewal && (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="gold"
                                size="sm"
                                onClick={async () => {
                                  const res = await approveRenewalLicense(
                                    selectedMember.id,
                                    type,
                                    selectedMember.licenseHostelId
                                  );
                                  if (res.ok) {
                                    toast.success(
                                      `Approved ${LICENSE_LABELS[type]} renewal for ${selectedMember.ownerName}. Expiry alerts refreshed.`
                                    );
                                  } else {
                                    toast.error(res.error);
                                  }
                                }}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>Approve Renewal</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:bg-red-50"
                                onClick={() =>
                                  setRejectTarget({
                                    member: selectedMember,
                                    type,
                                    hostelId: selectedMember.licenseHostelId,
                                    isRenewal: true,
                                  })
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject Renewal</span>
                              </Button>
                            </div>
                          )}

                          {/* Super Admin Cannot Override Area Executive Renewal */}
                          {mode === "SUPER_ADMIN" &&
                            eff === "PENDING_RENEWAL_APPROVAL" && (
                              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-800">
                                <Lock className="h-3.5 w-3.5" />
                                Renewal review assigned strictly to Area Executive
                                Admin
                              </p>
                            )}

                          {rec.history.length > 0 && (
                            <div className="rounded-xl border border-[#E5E7EB] bg-white p-2.5 text-[11px] text-[#687586] space-y-1">
                              <p className="inline-flex items-center gap-1 font-bold text-[#101E32]">
                                <History className="h-3 w-3 text-[#147D78]" />
                                History ({rec.history.length})
                              </p>
                              {rec.history.slice(0, 3).map((h) => (
                                <p key={h.id} className="truncate">
                                  {h.action.replace(/_/g, " ")} • {h.licenseNumber}{" "}
                                  (Exp: {formatDisplayDate(h.expiryDate) || h.expiryDate}) — {h.actorName}
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <LicensePreviewModal
        open={Boolean(previewLicense)}
        onOpenChange={(open) => !open && setPreviewLicense(null)}
        license={previewLicense}
        ownerName={selectedMember?.ownerName}
        hostelName={selectedMember?.hostelName}
      />

      <ConfirmActionDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title={
          rejectTarget?.isRenewal
            ? "Reject License Renewal Application"
            : "Reject First-Time License Submission"
        }
        description={
          rejectTarget
            ? `Provide a clear reason for rejecting ${rejectTarget.member.ownerName}'s ${LICENSE_LABELS[rejectTarget.type]}.`
            : ""
        }
        confirmLabel="Confirm Rejection"
        confirmVariant="default"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g., Document scan is unclear or expired date does not match certificate."
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          const res = rejectTarget.isRenewal
            ? await rejectRenewalLicense(
                rejectTarget.member.id,
                rejectTarget.type,
                rejectTarget.hostelId,
                reason ?? ""
              )
            : await rejectFirstTimeLicense(
                rejectTarget.member.id,
                rejectTarget.type,
                rejectTarget.hostelId,
                reason ?? ""
              );
          if (res.ok) {
            toast.info(
              `Rejected ${LICENSE_LABELS[rejectTarget.type]} for ${rejectTarget.member.ownerName}.`
            );
          } else {
            toast.error(res.error);
          }
          setRejectTarget(null);
        }}
      />
    </div>
  );
}
