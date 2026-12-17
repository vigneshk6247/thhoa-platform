"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Save, ShieldCheck } from "lucide-react";
import type { DocumentKind, UploadedDocumentMeta } from "@/types/portal";
import { usePortal } from "@/components/providers/PortalProvider";
import { MemberShell } from "@/components/member/MemberShell";
import { DocumentDropzone } from "@/components/membership/DocumentDropzone";
import { MemberLicenseSection } from "@/components/licenses/MemberLicenseSection";
import { Button } from "@/components/ui/button";

export default function MemberDocumentsPage() {
  const {
    activeMember,
    getDocumentMetaWithMemoryPreview,
    updateActiveMemberDocuments,
  } = usePortal();

  const [draftDocs, setDraftDocs] = useState<
    Partial<Record<DocumentKind, UploadedDocumentMeta>>
  >({});

  useEffect(() => {
    if (!activeMember) return;
    const docs = getDocumentMetaWithMemoryPreview(activeMember);
    Promise.resolve().then(() => setDraftDocs(docs));
  }, [activeMember, getDocumentMetaWithMemoryPreview]);

  const handleSaveDocuments = async () => {
    if (!activeMember) return;
    const { hostelLicence: _omitOrdinary, ...verificationDocs } = draftDocs;
    void _omitOrdinary;
    try {
      await updateActiveMemberDocuments(verificationDocs);
      toast.success("Verification document updates saved.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save documents."
      );
    }
  };

  return (
    <MemberShell
      title="Submitted Documents & Statutory Licenses"
      subtitle="Manage your identity verification files and statutory hostel licenses (upload, preview, renew, and download)."
    >
      {activeMember && (
        <div className="min-w-0 space-y-6">
          <div className="flex items-start gap-3 rounded-2xl border border-[#147D78]/30 bg-white p-5 text-xs text-[#172B43]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
            <p className="leading-relaxed">
              Manage your owner verification files below along with your
              hostel&apos;s category-specific statutory licenses (FSSAI, Building
              Stability, Fire &amp; Safety, Sanitary, and Women&apos;s Hostel
              Single Window License).
            </p>
          </div>

          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                Owner &amp; Hostel Verification Documents
              </h2>
              <p className="mt-0.5 text-xs text-[#687586]">
                Upload or replace required owner portrait, building name board,
                and Aadhaar identity documents.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
            </div>

            <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs text-[#687586]">
                <CheckCircle2 className="h-4 w-4 text-[#147D78]" />
                <span>
                  Updated verification documents become visible in Super
                  Admin&apos;s review panel.
                </span>
              </div>
              <Button
                type="button"
                variant="gold"
                size="default"
                onClick={handleSaveDocuments}
                className="w-full sm:w-auto"
              >
                <Save className="h-4 w-4" />
                <span>Save Verification Documents</span>
              </Button>
            </div>
          </div>

          {/* Statutory Licenses Section */}
          <MemberLicenseSection member={activeMember} />
        </div>
      )}
    </MemberShell>
  );
}
