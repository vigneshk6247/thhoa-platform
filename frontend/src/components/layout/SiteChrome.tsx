
"use client";

import { usePathname } from "next/navigation";
import { BrandPageLoader } from "@/components/shared/BrandPageLoader";

interface SiteChromeProps {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}

export function SiteChrome({
  header,
  footer,
  children,
}: SiteChromeProps) {
  const pathname = usePathname();

  // Match complete route segments instead of partial route names.
  const isStandalonePanel =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/member" ||
    pathname.startsWith("/member/");

  if (isStandalonePanel) {
    return (
      <main
        id="main-content"
        className="min-h-screen flex-1 bg-[#F4F2ED]"
      >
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
