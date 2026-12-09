"use client";

import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { PortalProvider } from "./PortalProvider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        <PortalProvider>
          {children}
          <Toaster
            position="bottom-right"
            richColors
            toastOptions={{
              style: {
                fontFamily: "var(--font-inter), sans-serif",
              },
            }}
          />
        </PortalProvider>
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
