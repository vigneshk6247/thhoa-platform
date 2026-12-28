"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useLenis } from "lenis/react";
import { ArrowRight, Phone, ShieldCheck, X } from "lucide-react";
import { associationConfig } from "@/data/association";
import { BECOME_A_MEMBER_HREF, mainNavigation } from "@/data/navigation";
import { cn, formatPhoneHref } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LoginMenu } from "@/components/layout/LoginMenu";

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  pathname: string;
}

export function MobileNavigation({
  isOpen,
  onClose,
  pathname,
}: MobileNavigationProps) {
  const lenis = useLenis();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    lenis?.stop();
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      lenis?.start();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, lenis]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#101E32]/65 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.nav
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
              <Link
                href="/"
                onClick={onClose}
                className="flex items-center gap-3"
              >
                <Image
                  src={associationConfig.logo.src}
                  alt={associationConfig.logo.alt}
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-lg object-contain"
                />
                <div>
                  <span className="block font-heading text-sm font-extrabold text-[#101E32]">
                    {associationConfig.shortName}
                  </span>
                  <span className="block text-[11px] font-medium text-[#687586]">
                    Reg. No: {associationConfig.registrationNumber}
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#172B43] hover:bg-[#F4F2ED] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div data-lenis-prevent className="flex-1 overflow-y-auto px-5 py-6">
              <div className="space-y-1.5">
                {mainNavigation.map((item, idx) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <motion.div
                      key={item.href}
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: 0.05 + idx * 0.03,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className={cn(
                          "flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold transition-all duration-200",
                          isActive
                            ? "bg-[#101E32] text-white"
                            : "text-[#172B43] hover:bg-[#F4F2ED] hover:translate-x-0.5"
                        )}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="h-2 w-2 rounded-full bg-[#D6A94F]" />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-[#E5E7EB] pt-5">
                <p className="mb-2.5 px-2 text-xs font-bold uppercase tracking-wider text-[#687586]">
                  Governance & Leadership
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/committee"
                    onClick={onClose}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]/60 px-3.5 py-2.5 text-sm font-medium text-[#172B43] hover:border-[#147D78]"
                  >
                    Committee
                  </Link>
                  <Link
                    href="/regulations"
                    onClick={onClose}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F4F2ED]/60 px-3.5 py-2.5 text-sm font-medium text-[#172B43] hover:border-[#147D78]"
                  >
                    Regulations
                  </Link>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] bg-[#F4F2ED] p-5 space-y-3">
              <LoginMenu mobile onNavigate={onClose} />
              <a
                href={formatPhoneHref(associationConfig.contact.phone)}
                className="flex items-center gap-3 rounded-xl bg-white p-3 text-sm font-semibold text-[#101E32] shadow-2xs"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#147D78]/10 text-[#147D78]">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <span className="block text-[11px] font-medium text-[#687586]">
                    Member Helpline
                  </span>
                  <span>{associationConfig.contact.phone}</span>
                </div>
              </a>

              <Button asChild variant="gold" size="lg" className="w-full">
                <Link href={BECOME_A_MEMBER_HREF} onClick={onClose}>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Become a Member</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
