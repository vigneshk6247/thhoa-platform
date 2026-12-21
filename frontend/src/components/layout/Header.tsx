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
  const isHome = pathname === "/";

  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const updateNavState = () => {
      setScrolled(window.scrollY > 18);
      if (isHome) {
        const heroEl = document.getElementById("home-hero");
        if (heroEl) {
          setPastHero(heroEl.getBoundingClientRect().bottom <= 84);
        } else {
          setPastHero(window.scrollY > 560);
        }
      } else {
        setPastHero(true);
      }
    };

    const scheduleUpdate = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateNavState);
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [isHome]);

  const isTransparentHero = isHome && !pastHero;

  return (
    <>
      <AnnouncementBar />
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-all duration-300 ease-out",
          isHome && "-mb-20",
          isTransparentHero
            ? "border-b border-white/15 bg-gradient-to-b from-[#0B1728]/55 via-[#0B1728]/30 to-transparent backdrop-blur-[2px]"
            : scrolled
              ? "border-b border-[#E5E7EB] bg-white/95 shadow-md shadow-[#101E32]/6 backdrop-blur-md"
              : "border-b border-[#E5E7EB]/80 bg-white/[0.97]"
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-[1320px] items-center justify-between gap-2 px-3 transition-all duration-300 ease-out sm:gap-4 sm:px-6 lg:px-8",
            isHome ? "h-20" : scrolled ? "h-[72px]" : "h-20"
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
              <div
                className={cn(
                  "shrink-0 transition-all duration-300",
                  isTransparentHero && "rounded-xl bg-white/95 p-0.5 shadow-sm"
                )}
              >
                <Image
                  src={associationConfig.logo.src}
                  alt={associationConfig.logo.alt}
                  width={56}
                  height={56}
                  priority
                  className="h-12 w-12 shrink-0 object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03] sm:h-14 sm:w-14"
                />
              </div>
              <div className="min-w-0">
                <span
                  className={cn(
                    "block font-heading text-sm font-extrabold leading-tight transition-colors sm:text-base",
                    isTransparentHero
                      ? "text-white drop-shadow-sm group-hover:text-[#D6A94F]"
                      : "text-[#101E32] group-hover:text-[#147D78]"
                  )}
                >
                  {associationConfig.shortName}
                </span>
                <span
                  className={cn(
                    "hidden max-w-[230px] truncate text-[11px] font-medium xl:block",
                    isTransparentHero
                      ? "text-white/85 drop-shadow-sm"
                      : "text-[#687586]"
                  )}
                >
                  Tamil Nadu IT Hostel &amp; PG Owners Welfare Association
                </span>
                <span
                  className={cn(
                    "block text-[10px] font-semibold uppercase tracking-wider xl:hidden",
                    isTransparentHero ? "text-[#D6A94F]" : "text-[#147D78]"
                  )}
                >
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
                    isTransparentHero
                      ? isActive
                        ? "text-white drop-shadow-sm"
                        : "text-white/90 hover:bg-white/15 hover:text-white"
                      : isActive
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
                      className={cn(
                        "absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full",
                        isTransparentHero ? "bg-[#D6A94F]" : "bg-[#147D78]"
                      )}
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
              className={cn(
                "hidden items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 xl:inline-flex",
                isTransparentHero
                  ? "border-white/30 bg-white/10 text-white backdrop-blur-sm hover:border-[#D6A94F]/70 hover:bg-white/20"
                  : "border-[#E5E7EB] bg-[#F4F2ED]/70 text-[#172B43] hover:border-[#147D78]/40 hover:bg-[#F4F2ED] hover:shadow-2xs"
              )}
            >
              <Phone
                className={cn(
                  "h-3.5 w-3.5",
                  isTransparentHero ? "text-[#D6A94F]" : "text-[#147D78]"
                )}
              />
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
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-all duration-200 active:scale-95 lg:hidden cursor-pointer",
                isTransparentHero
                  ? "border-white/30 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
                  : "border-[#E5E7EB] bg-white text-[#101E32] hover:bg-[#F4F2ED]"
              )}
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
