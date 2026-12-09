"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Save,
  ShieldCheck,
} from "lucide-react";
import type { DocumentKind, UploadedDocumentMeta } from "@/types/portal";
import { isLicenceExpired } from "@/lib/portalHelpers";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function MemberDocumentsPage() {
  const {
    activeMember,
    getDocumentMetaWithMemoryPreview,
    updateActiveMemberDocuments,
  } = usePortal();

  const [draftDocs, setDraftDocs] = useState<
    Partial<Record<DocumentKind, UploadedDocumentMeta>>
  >({});
  const [licenceError, setLicenceError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeMember) return;
    const docs = getDocumentMetaWithMemoryPreview(activeMember);
    Promise.resolve().then(() => setDraftDocs(docs));
  }, [activeMember, getDocumentMetaWithMemoryPreview]);

  const licenceDoc = draftDocs.hostelLicence;
  const expired = isLicenceExpired(licenceDoc?.expiryDate);

  const handleSaveDocuments = () => {
    if (!activeMember) return;
    if (draftDocs.hostelLicence && !draftDocs.hostelLicence.expiryDate) {
      setLicenceError(
        "Please select a renewal / expiry date for your uploaded Hostel Licence."
      );
      toast.error(
        "Please enter the renewal / expiry date for your Hostel Licence."
      );
      return;
    }
    setLicenceError(null);
    updateActiveMemberDocuments(draftDocs);
    toast.success("All document updates and licence renewal date saved.");
  };

  return (
    <MemberShell
      title="Submitted Documents & Licence Management"
      subtitle="Upload, replace, or edit any of your verification documents and set your Hostel Licence renewal date."
    >
      {activeMember && (
        <div className="space-y-6">
          {expired && (
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-red-300 bg-red-50 p-5 text-xs text-red-800">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="font-heading text-sm font-extrabold text-red-900">
                    Please update your Hostel Licence — it has expired (
                    {licenceDoc?.expiryDate})
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Your Hostel Licence renewal date has expired. Upload your
                    renewed licence and select the new renewal date below to notify
                    administration and clear the alert.
                  </p>
                </div>
              </div>
              <Badge variant="goldSolid">Expired • Update Required</Badge>
            </div>
          )}

          <div className="flex items-start gap-3 rounded-2xl border border-[#147D78]/30 bg-white p-5 text-xs text-[#172B43]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p className="leading-relaxed">
              You can replace or upload any missing document after registration
              (including uploading your Hostel Licence if skipped initially).
              When you upload a Hostel Licence, enter its renewal/expiry date so
              you, your Area Executive, and Super Admin stay notified.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <DocumentDropzone
              kind="passportPhoto"
              label="Owner Passport Photo"
              helperText="Clear portrait photograph of the hostel owner"
              required
              value={draftDocs.passportPhoto}
              onChange={(doc) =>
                setDraftDocs((prev) => ({ ...prev, passportPhoto: doc }))
              }
            />

            <DocumentDropzone
              kind="nameBoardPhoto"
              label="Hostel Building Name Board Photo"
              helperText="Exterior building & visible signage photograph"
              required
              value={draftDocs.nameBoardPhoto}
              onChange={(doc) =>
                setDraftDocs((prev) => ({ ...prev, nameBoardPhoto: doc }))
              }
            />

            <DocumentDropzone
              kind="aadhaarCard"
              label="Aadhaar Card"
              helperText="Owner identity verification (JPG, PNG, WEBP, or PDF)"
              required
              acceptPdf
              value={draftDocs.aadhaarCard}
              onChange={(doc) =>
                setDraftDocs((prev) => ({ ...prev, aadhaarCard: doc }))
              }
            />

            <div className="space-y-3">
              <DocumentDropzone
                kind="hostelLicence"
                label="Hostel Licence"
                helperText="Upload or renew your Single Window / Municipal hostel licence"
                acceptPdf
                value={draftDocs.hostelLicence}
                error={licenceError ?? undefined}
                onChange={(doc) => {
                  setLicenceError(null);
                  setDraftDocs((prev) => ({ ...prev, hostelLicence: doc }));
                }}
              />

              {draftDocs.hostelLicence && (
                <div
                  className={`rounded-2xl border p-4 ${
                    expired
                      ? "border-red-300 bg-red-50/70"
                      : "border-[#147D78]/35 bg-[#FAF8F4]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="member-licence-expiry"
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#101E32]"
                    >
                      <CalendarClock className="h-3.5 w-3.5 text-[#147D78]" />
                      <span>Hostel Licence Renewal / Expiry Date *</span>
                    </label>
                    {draftDocs.hostelLicence.expiryDate && (
                      <Badge variant={expired ? "goldSolid" : "teal"}>
                        {expired
                          ? "Expired"
                          : `Valid until ${draftDocs.hostelLicence.expiryDate}`}
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="member-licence-expiry"
                    type="date"
                    className="mt-2"
                    value={draftDocs.hostelLicence.expiryDate ?? ""}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setLicenceError(null);
                      setDraftDocs((prev) => ({
                        ...prev,
                        hostelLicence: prev.hostelLicence
                          ? { ...prev.hostelLicence, expiryDate: nextDate }
                          : undefined,
                      }));
                    }}
                  />
                  <p className="mt-1.5 text-[11px] text-[#687586]">
                    Expiry notifications alert you, your Area Executive Admin, and
                    Super Admin whenever this licence expires.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center gap-2 text-xs text-[#687586]">
              <CheckCircle2 className="h-4 w-4 text-[#147D78]" />
              <span>
                Updated documents become visible immediately in Super Admin&apos;s
                verification view.
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline" size="default">
                <Link href="/member/profile">Edit Profile Details</Link>
              </Button>
              <Button
                type="button"
                variant="gold"
                size="default"
                onClick={handleSaveDocuments}
              >
                <Save className="h-4 w-4" />
                <span>Save All Document Updates</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </MemberShell>
  );
}
