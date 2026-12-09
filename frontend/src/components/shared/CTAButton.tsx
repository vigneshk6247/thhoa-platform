import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CTAButtonProps extends Omit<ButtonProps, "asChild"> {
  href: string;
  children: React.ReactNode;
  showArrow?: boolean;
}

export function CTAButton({
  href,
  children,
  showArrow = true,
  variant = "gold",
  size = "default",
  className,
  ...props
}: CTAButtonProps) {
  return (
    <Button
      asChild
      variant={variant}
      size={size}
      className={cn("group", className)}
      {...props}
    >
      <Link href={href}>
        <span>{children}</span>
        {showArrow && (
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        )}
      </Link>
    </Button>
  );
}
