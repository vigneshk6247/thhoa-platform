"use client";

import { usePathname } from "next/navigation";
import { BrandPageLoader } from "@/components/shared/BrandPageLoader";

interface SiteChromeProps {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Separates standalone portal panels (/admin/* and /member/*) from the
 * public TNHOA website chrome so dashboards render with their own dedicated UI.
 */
export function SiteChrome({ header, footer, children }: SiteChromeProps) {
  const pathname = usePathname();
  const isStandalonePanel =
    pathname.startsWith("/admin") || pathname.startsWith("/member");

  if (isStandalonePanel) {
    return (
      <main id="main-content" className="flex-1 min-h-screen bg-[#F4F2ED]">
        {children}
      </main>
    );
  }

  return (
    <>
      <BrandPageLoader />
      {header}
      <main id="main-content" className="flex-1">
        {children}
      </main>
      {footer}
    </>
  );
}
