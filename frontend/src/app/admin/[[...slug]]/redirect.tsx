"use client";

import { useEffect } from "react";

export function AdminLegacyRedirect() {
  useEffect(() => {
    const adminOrigin = (
      process.env.NEXT_PUBLIC_ADMIN_URL ?? "https://admin.tnhoa.in"
    ).replace(/\/+$/, "");
    window.location.replace(
      `${adminOrigin}${window.location.pathname}${window.location.search}${window.location.hash}`
    );
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101E32] px-6 text-center text-white">
      <p className="text-sm font-semibold">Redirecting to the TNHOA Admin Panel...</p>
    </main>
  );
}
