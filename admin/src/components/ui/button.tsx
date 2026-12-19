import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#101E32] text-white shadow-sm hover:bg-[#182C45] active:scale-[0.99]",
        teal: "bg-[#147D78] text-white shadow-sm hover:bg-[#106662] active:scale-[0.99]",
        gold: "bg-[#D6A94F] text-[#101E32] shadow-sm hover:bg-[#c89a3e] font-bold active:scale-[0.99]",
        outline:
          "border border-[#101E32]/20 bg-white text-[#172B43] hover:border-[#101E32]/40 hover:bg-[#F4F2ED]",
        outlineLight:
          "border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20",
        ghost: "text-[#172B43] hover:bg-[#101E32]/5",
        link: "text-[#147D78] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2.5",
        sm: "h-9 rounded-md px-3.5 text-xs",
        lg: "h-12 rounded-xl px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
