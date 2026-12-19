import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm text-[#172B43] shadow-2xs transition-colors placeholder:text-[#687586]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] focus-visible:border-[#147D78] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[130px] w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#172B43] shadow-2xs transition-colors placeholder:text-[#687586]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] focus-visible:border-[#147D78] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Input, Textarea };
