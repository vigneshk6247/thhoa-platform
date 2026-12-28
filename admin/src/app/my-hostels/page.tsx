"use client";

import { Award } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { HostelManagementWorkspace } from "@/components/portal/HostelManagementWorkspace";
import { DigitalCertificate } from "@/components/portal/DigitalCertificate";
import { usePortal } from "@/components/providers/PortalProvider";
import {
  buildAreaCredentialRecords,
  buildAreaCertificateNumber,
  getMemberAllHostels,
  getPrimaryHostelInArea,
  resolveLinkedMemberForAdmin,
} from "@/lib/portalHelpers";
import { Badge } from "@/components/ui/badge";

export default function MyHostelsPage() {
  const { activeAdmin, areaAdmins, areas, hostels, members } = usePortal();
  const linkedMember = resolveLinkedMemberForAdmin(activeAdmin, areaAdmins, members);
  const ownedHostels = hostels.filter(
    (hostel) => hostel.ownerId === activeAdmin?.id,
  );
  const registeredArea = activeAdmin?.registeredArea?.trim() ?? "";
  const registeredAreaRecord = areas.find(
    (area) => area.active !== false && area.name === registeredArea,
  );
  const primaryAdminHostel = registeredAreaRecord
    ? getPrimaryHostelInArea(ownedHostels, registeredArea)
    : undefined;
  const credentials =
    linkedMember && registeredAreaRecord && primaryAdminHostel
      ? buildAreaCredentialRecords(
          linkedMember,
          getMemberAllHostels(linkedMember, hostels),
          areas,
        ).filter(
          (credential) =>
            credential.area === registeredArea &&
            credential.branchName === primaryAdminHostel.name,
        )
      : [];
  const primaryHostelCertificateNumber =
    activeAdmin && registeredAreaRecord
      ? buildAreaCertificateNumber(
          activeAdmin.memberIdNumber ?? activeAdmin.id,
          registeredArea,
          areas,
          0,
        )
      : "";
  const primaryHostelRegisteredAt =
    primaryAdminHostel?.registeredDate ?? primaryAdminHostel?.createdAt ?? "";
  const hostelCertificates =
    activeAdmin &&
    (activeAdmin.role === "ADMIN" || activeAdmin.role === "SUPER_ADMIN") &&
    registeredAreaRecord &&
    primaryAdminHostel
      ? [
          {
            id: primaryAdminHostel.id,
            certificateNumber: primaryHostelCertificateNumber,
            member: {
              id: `${activeAdmin.id}:${primaryAdminHostel.id}`,
              memberIdNumber: activeAdmin.memberIdNumber,
              applicationRef: primaryHostelCertificateNumber,
              membershipNumber: primaryHostelCertificateNumber,
              ownerName: activeAdmin.name,
              ownerPhoto: activeAdmin.photo ?? activeAdmin.profilePhotoUrl,
              phone: activeAdmin.phone ?? "",
              email: activeAdmin.email,
              hostelName: primaryAdminHostel.name,
              hostelCategory: primaryAdminHostel.category,
              bedCapacity: primaryAdminHostel.bedCapacity,
              district: registeredAreaRecord.districtName,
              area: registeredArea,
              address: primaryAdminHostel.address,
              pinCode: primaryAdminHostel.pinCode,
              applicationStatus: "APPROVED" as const,
              paymentStatus: "SUCCESS" as const,
              membershipStatus: "ACTIVE" as const,
              registrationDate: primaryHostelRegisteredAt,
              approvedAt: primaryHostelRegisteredAt,
              documents: {},
            },
          },
        ]
      : [];

  return (
    <AdminShell
      requiredRole={["ADMIN", "SUPER_ADMIN"]}
      title="My Hostels & Certificates"
      subtitle="Register and manage your own hostels, with direct access to your area certificates and no additional approval workflow."
    >
      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#D6A94F]/30 bg-white p-5 sm:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">Self service</p>
            <h2 className="mt-1 font-heading text-xl font-extrabold text-[#101E32]">Your registered locations</h2>
            <p className="mt-1 text-sm text-[#687586]">
              {linkedMember ? `${linkedMember.ownerName} • ${linkedMember.membershipNumber ?? linkedMember.applicationRef}` : "Hostels linked to your administrator account"}
            </p>
          </div>
          <Badge variant="teal">{ownedHostels.length} {ownedHostels.length === 1 ? "hostel" : "hostels"}</Badge>
        </div>

        <HostelManagementWorkspace actor="ADMIN" />

        {linkedMember && credentials.length > 0 && (
          <section className="rounded-3xl border border-[#D6A94F]/30 bg-white p-5 sm:p-7">
            <div className="border-b border-[#E5E7EB] pb-4">
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                <Award className="h-4 w-4 text-[#D6A94F]" /> Direct certificate access
              </p>
              <h2 className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">Area certificates</h2>
              <p className="mt-1 text-xs text-[#687586]">Preview or download your certificates directly from this page.</p>
            </div>
            <div className="mt-4 divide-y divide-[#E5E7EB]">
              {credentials.map((credential) => (
                <div key={credential.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-semibold text-[#101E32]">{credential.area}</p>
                    <p className="mt-1 font-mono text-xs font-bold text-[#147D78]">{credential.certificateNumber}</p>
                    <p className="mt-1 text-xs text-[#687586]">{credential.branchName}</p>
                  </div>
                  <DigitalCertificate
                    member={linkedMember}
                    areaCredential={credential}
                    actionMode="row-actions"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {activeAdmin &&
          (activeAdmin.role === "ADMIN" ||
            activeAdmin.role === "SUPER_ADMIN") && (
            <section className="rounded-3xl border border-[#D6A94F]/30 bg-white p-5 sm:p-7">
              <div className="border-b border-[#E5E7EB] pb-4">
                <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#147D78]">
                  <Award className="h-4 w-4 text-[#D6A94F]" /> Registered area certificates
                </p>
                <h2 className="mt-1 font-heading text-lg font-extrabold text-[#101E32]">
                  Hostel certificates
                </h2>
                <p className="mt-1 text-xs text-[#687586]">
                  Certificates use your validated Registered Area/Zone and are
                  available directly for your own hostels in that area.
                </p>
              </div>
              {!registeredAreaRecord ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                  Select a valid active Registered Area/Zone in your{" "}
                  <a href="/profile" className="font-semibold underline">
                    profile
                  </a>{" "}
                  before generating a hostel certificate.
                </p>
              ) : hostelCertificates.length === 0 ? (
                <p className="mt-4 rounded-xl bg-[#F4F2ED] p-4 text-sm text-[#687586]">
                  No hostels owned by your account are registered in{" "}
                  {registeredArea}.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#E5E7EB]">
                  {hostelCertificates.map((certificate) => (
                    <div
                      key={certificate.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-[#101E32]">
                            {certificate.member.hostelName}
                          </p>
                          <Badge variant="gold">Primary Hostel</Badge>
                        </div>
                        <p className="mt-1 font-mono text-xs font-bold text-[#147D78]">
                          {certificate.certificateNumber}
                        </p>
                        <p className="mt-1 text-xs text-[#687586]">
                          {registeredArea}
                        </p>
                      </div>
                      <DigitalCertificate
                        member={certificate.member}
                        certificateType="hostel"
                        actionMode="row-actions"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
      </div>
    </AdminShell>
  );
}
