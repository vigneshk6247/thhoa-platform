"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, useLenis } from "lenis/react";
import "lenis/dist/lenis.css";

function LenisRouteReset() {
  const pathname = usePathname();
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    if (typeof window !== "undefined" && window.location.hash) return;
    lenis.scrollTo(0, { immediate: true });
  }, [pathname, lenis]);

  return null;
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      root
      // options={{
      //   lerp: 0.09,
      //   duration: 1.15,
      //   smoothWheel: true,
      //   autoRaf: true,
      //   anchors: {
      //     offset: -92,
      //   },
      //   allowNestedScroll: true,
      // }}
      options={{
        duration: 1.5,
        wheelMultiplier: 0.85,
        smoothWheel: true,
        autoRaf: true,
        anchors: { offset: -92 },
        allowNestedScroll: true,
      }}
    >
      <LenisRouteReset />
      {children}
    </ReactLenis>
  );
}
