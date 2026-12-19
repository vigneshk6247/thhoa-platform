import { CheckCircle2, Clock, PauseCircle, XCircle } from "lucide-react";
import type { MembershipStatus } from "@/types/portal";
import { Badge } from "@/components/ui/badge";

export function MembershipStatusBadge({
  status,
}: {
  status: MembershipStatus;
}) {
  if (status === "ACTIVE" || status === "APPROVED") {
    return (
      <Badge variant="teal">
        <CheckCircle2 className="h-3 w-3" />
        <span>Approved</span>
      </Badge>
    );
  }

  if (status === "REJECTED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
        <XCircle className="h-3 w-3" />
        <span>Rejected</span>
      </span>
    );
  }

  if (status === "SUSPENDED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
        <PauseCircle className="h-3 w-3" />
        <span>Suspended</span>
      </span>
    );
  }

  return (
    <Badge variant="gold">
      <Clock className="h-3 w-3" />
      <span>Pending</span>
    </Badge>
  );
}
