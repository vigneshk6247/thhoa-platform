import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[#101E32]/15 bg-[#101E32] text-white",
        teal: "border-[#147D78]/25 bg-[#147D78]/10 text-[#147D78]",
        gold: "border-[#D6A94F]/40 bg-[#D6A94F]/15 text-[#936c1f]",
        goldSolid: "border-[#D6A94F] bg-[#D6A94F] text-[#101E32]",
        navyOutline:
          "border-[#101E32]/20 bg-white/80 text-[#172B43]",
        lightOutline:
          "border-white/25 bg-white/10 text-white backdrop-blur-sm",
        muted: "border-[#E5E7EB] bg-[#F4F2ED] text-[#687586]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
