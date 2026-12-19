"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

export function HandshakeBackdrop() {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inView = useInView(stageRef, { amount: 0.1 });
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (reducedMotion) {
      video.pause();
      if (video.readyState >= 1) {
        video.currentTime = 2.0;
      }
      return;
    }

    if (inView) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay may be deferred by browser policy until user interaction
        });
      }
    } else {
      video.pause();
    }
  }, [inView, reducedMotion]);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 z-[2] w-full overflow-hidden sm:w-[76%] md:w-[64%] lg:w-[56%] xl:w-[52%]"
      style={{
        maskImage:
          "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.5) 22%, black 46%, black 88%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.5) 22%, black 46%, black 88%, transparent 100%)",
      }}
    >
      {/* Subtle Ambient Gold & Teal Glow Behind the Video Handshake */}
      <motion.div
        className="absolute top-1/2 left-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-64 sm:w-64"
        style={{
          background:
            "radial-gradient(circle, rgba(214, 169, 79, 0.34) 0%, rgba(20, 125, 120, 0.2) 45%, transparent 72%)",
        }}
        animate={
          inView && !reducedMotion
            ? {
                opacity: [0.4, 0.85, 0.4],
                scale: [0.95, 1.08, 0.95],
              }
            : { opacity: 0.45, scale: 1 }
        }
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Inverted & Gold-Tinted Transparent Video Blend (Black-on-White -> Gold on Navy) */}
      <div className="relative flex h-full w-full items-center justify-center opacity-[0.16] sm:opacity-[0.26] lg:opacity-[0.34]">
        <video
          ref={videoRef}
          src="/images/handshake.mp4"
          autoPlay={!reducedMotion}
          loop
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          className="h-full w-full scale-105 object-cover mix-blend-screen sm:object-contain"
          style={{
            filter:
              "invert(1) brightness(0.84) sepia(0.75) saturate(2.1) hue-rotate(4deg)",
          }}
        />
      </div>
    </div>
  );
}

