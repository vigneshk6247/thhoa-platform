"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant?: "default" | "teal" | "gold" | "outline";
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => void | Promise<void>;
}

export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  confirmVariant = "default",
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Enter reason...",
  onConfirm,
}: ConfirmActionDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    if (requireReason && reason.trim().length < 5) {
      setError("Please enter a clear reason (at least 5 characters).");
      return;
    }
    setConfirming(true);
    setError(null);
    try {
      await onConfirm(reason.trim() || undefined);
      setReason("");
      onOpenChange(false);
    } catch (confirmError) {
      setError(
        confirmError instanceof Error
          ? confirmError.message
          : "The action could not be completed."
      );
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setError(null);
        }
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0B1728]/75 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D6A94F]/15 text-[#936c1f]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <Dialog.Title className="font-heading text-lg font-extrabold text-[#101E32]">
                {title}
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close dialog"
                className="rounded-lg p-1 text-[#687586] hover:bg-[#F4F2ED] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="mt-3 text-sm leading-relaxed text-[#687586]">
            {description}
          </Dialog.Description>

          {requireReason && (
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#101E32]">
                {reasonLabel} *
              </label>
              <Textarea
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (e.target.value.trim().length >= 5) setError(null);
                }}
                placeholder={reasonPlaceholder}
              />
              {error && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
              )}
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Dialog.Close>
            <Button
              type="button"
              variant={confirmVariant}
              size="sm"
              disabled={confirming}
              onClick={handleConfirm}
            >
              {confirming ? "Processing..." : confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
