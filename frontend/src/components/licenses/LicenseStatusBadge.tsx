import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileX,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { LICENSE_STATUS_LABELS } from "@/lib/licenseHelpers";
import type { LicenseEffectiveStatus } from "@/types/portal";
import { Badge } from "@/components/ui/badge";

export function LicenseStatusBadge({
  status,
  remainingDays,
}: {
  status: LicenseEffectiveStatus;
  remainingDays?: number | null;
}) {
  const label = LICENSE_STATUS_LABELS[status];

  switch (status) {
    case "APPROVED":
      return (
        <Badge variant="teal">
          <CheckCircle2 className="h-3 w-3" />
          <span>{label}</span>
        </Badge>
      );
    case "EXPIRING_SOON":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800">
          <AlertTriangle className="h-3 w-3" />
          <span>
            {remainingDays !== undefined && remainingDays !== null
              ? `Expiring in ${remainingDays}d`
              : label}
          </span>
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
          <XCircle className="h-3 w-3" />
          <span>{label}</span>
        </span>
      );
    case "PENDING_APPROVAL":
      return (
        <Badge variant="gold">
          <Clock className="h-3 w-3" />
          <span>{label}</span>
        </Badge>
      );
    case "PENDING_RENEWAL_APPROVAL":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
          <RefreshCw className="h-3 w-3" />
          <span>{label}</span>
        </span>
      );
    case "REJECTED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
          <XCircle className="h-3 w-3" />
          <span>{label}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F4F2ED] px-3 py-1 text-xs font-semibold text-[#687586]">
          <FileX className="h-3 w-3" />
          <span>{label}</span>
        </span>
      );
  }
}
