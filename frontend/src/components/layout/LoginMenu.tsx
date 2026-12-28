"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogIn, Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_LOGIN_HREF, MEMBER_LOGIN_HREF } from "@/data/navigation";

interface LoginMenuProps {
  mobile?: boolean;
  transparent?: boolean;
  onNavigate?: () => void;
}

export function LoginMenu({
  mobile = false,
  transparent = false,
  onNavigate,
}: LoginMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = mobile ? "mobile-login-options" : "desktop-login-options";

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
    onNavigate?.();
  };

  return (
    <div ref={rootRef} className={cn("relative", mobile && "w-full")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] focus-visible:ring-offset-2",
          mobile
            ? "w-full justify-between border-[#E5E7EB] bg-white text-[#172B43] hover:bg-[#F4F2ED]"
            : transparent
              ? "border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
              : "border-[#101E32]/20 bg-white text-[#172B43] hover:bg-[#F4F2ED]",
        )}
      >
        <span className="inline-flex items-center gap-2">
          <LogIn className="h-4 w-4" />
          Login
        </span>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          id={menuId}
          className={cn(
            "z-50 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-xl",
            mobile ? "mt-2 grid gap-1" : "absolute right-0 top-full mt-2 w-34",
          )}
        >
          <Link
            href={MEMBER_LOGIN_HREF}
            onClick={closeMenu}
            className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#172B43] transition-colors hover:bg-[#F5E6BD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]"
          >
            <Users className="h-4 w-4 text-[#147D78]" />
            Member
          </Link>
          <a
            href={ADMIN_LOGIN_HREF}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeMenu}
            className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#172B43] transition-colors hover:bg-[#F5E6BD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]"
          >
            <Shield className="h-4 w-4 text-[#D6A94F]" />
            Admin
          </a>
        </div>
      )}
    </div>
  );
}
