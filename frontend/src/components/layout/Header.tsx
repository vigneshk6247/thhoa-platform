"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Menu, Phone } from "lucide-react";
import { associationConfig } from "@/data/association";
import { BECOME_A_MEMBER_HREF, mainNavigation } from "@/data/navigation";
import { cn, formatPhoneHref } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MagneticWrap } from "@/components/home/HomeMotion";
import { AnnouncementBar } from "./AnnouncementBar";
import { MobileNavigation } from "./MobileNavigation";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <AnnouncementBar />
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-all duration-300 ease-out",
          scrolled
            ? "border-b border-[#E5E7EB] bg-white shadow-md shadow-[#101E32]/6"
            : "border-b border-[#E5E7EB]/80 bg-white/[0.97]"
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 transition-all duration-300 ease-out sm:px-6 lg:px-8",
            scrolled ? "h-[72px]" : "h-20"
          )}
        >
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href="/"
              className="group flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]"
            >
              <Image
                src={associationConfig.logo.src}
                alt={associationConfig.logo.alt}
                width={56}
                height={56}
                priority
                className="h-12 w-12 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03] sm:h-14 sm:w-14"
              />
              <div className="min-w-0">
                <span className="block font-heading text-sm font-extrabold leading-tight text-[#101E32] transition-colors group-hover:text-[#147D78] sm:text-base">
                  {associationConfig.shortName}
                </span>
                <span className="hidden max-w-[230px] truncate text-[11px] font-medium text-[#687586] xl:block">
                  Tamil Nadu IT Hostel &amp; PG Owners Welfare Association
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#147D78] xl:hidden">
                  Est. {associationConfig.establishedYear} • Reg.{" "}
                  {associationConfig.registrationNumber}
                </span>
              </div>
            </Link>
          </motion.div>

          <nav
            aria-label="Main Navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {mainNavigation.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78]",
                    isActive
                      ? "text-[#101E32]"
                      : "text-[#687586] hover:bg-[#F4F2ED]/80 hover:text-[#101E32]"
                  )}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <motion.span
                      layoutId="header-nav-underline"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      aria-hidden="true"
                      className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#147D78]"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 -bottom-0.5 h-0.5 origin-left scale-x-0 rounded-full bg-[#D6A94F] transition-transform duration-300 ease-out group-hover:scale-x-100"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={formatPhoneHref(associationConfig.contact.phone)}
              className="hidden items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F4F2ED]/70 px-3 py-2 text-xs font-semibold text-[#172B43] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#147D78]/40 hover:bg-[#F4F2ED] hover:shadow-2xs xl:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[#147D78]" />
              <span>{associationConfig.contact.phone}</span>
            </a>

            <MagneticWrap strength={5} className="hidden sm:inline-block">
              <Button
                asChild
                variant="gold"
                size="default"
                className="group hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
              >
                <Link href={BECOME_A_MEMBER_HREF}>
                  <span>Become a Member</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#101E32] transition-all duration-200 hover:bg-[#F4F2ED] active:scale-95 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <MobileNavigation
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        pathname={pathname}
      />
    </>
  );
}
