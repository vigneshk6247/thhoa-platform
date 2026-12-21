"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { associationConfig } from "@/data/association";
import { Container } from "@/components/shared/Container";

const TNHOA_URL = "https://tnhoa.in/";
const VIDUTHII_URL = "https://viduthii.com/";

export function StatisticsSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="official-digital-partner"
      aria-label="Official Digital Partner — TNHOA and Viduthii"
      className="relative z-20 overflow-hidden border-y border-[#D4AF37]/25 bg-[#FAF9F6] py-8 sm:py-10 lg:py-14"
    >
      <Container>
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative grid min-h-[560px] grid-cols-1 overflow-hidden rounded-[28px] shadow-[0_24px_70px_rgba(8,28,58,0.14)] md:min-h-[420px] md:grid-cols-2 md:rounded-[32px]"
        >
          <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden bg-[#081C3A] px-5 py-10 md:min-h-[420px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 320 420"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.10]"
            >
              <g fill="none" stroke="#D4AF37" strokeWidth="1.2">
                <path d="M-25 360V150l80-58 78 58v210M55 92v268M133 150v210M55 178h78M55 218h78M55 258h78M55 298h78" />
                <path d="M-25 150l80-58 78 58M-25 205l80-58 78 58M14 180v180M95 137v223M8 126l47-34 47 34" />
                <path d="M175 390V238l58-44 78 44v152M233 194v196M311 238v152M233 280h78M233 328h78M233 378h78" />
                <path d="M175 238l58-44 78 44M175 277l58-44 78 44M204 220v170M282 216v174" />
              </g>
            </svg>

            <motion.a
              href={TNHOA_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit the official TNHOA website"
              whileHover={reducedMotion ? undefined : { scale: 1.035 }}
              transition={{ duration: 0.25 }}
              className="relative z-10 flex flex-col items-center text-center"
            >
              <div className="relative h-[168px] w-[168px] sm:h-[188px] sm:w-[188px] md:h-[210px] md:w-[210px]">
                <Image
                  src={associationConfig.logo.src}
                  alt={associationConfig.logo.alt}
                  fill
                  priority
                  sizes="(max-width: 767px) 188px, 210px"
                  className="object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.28)]"
                />
              </div>
              <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.28em] text-[#D4AF37] sm:text-xs">
                Association Partner
              </p>
            </motion.a>
          </div>

          <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden bg-[#FAF9F6] px-5 py-10 md:min-h-[420px]">
            <svg
              aria-hidden="true"
              viewBox="0 0 500 420"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 h-full w-full text-[#7A8190] opacity-[0.15]"
            >
              <g fill="none" stroke="currentColor" strokeWidth="1.15">
                <path d="M20 72l120-46 96 54 108-34 132 66-92 92 92 70-138 88-98-92-116 44-102-84 44-96z" />
                <path d="M140 26l96 54-116 70-100-78M236 80l108-34 32 158-92-4-128-144M344 46l132 66-132 92M344 46l24 158M344 204l132-92v214M476 112l-92 180 92 34M384 292l92 34M384 292l-138-52-124 30-80-40M246 240l-128-90M122 270l124-30M122 314l124-74M122 314l-102-84M122 314l-102 44M122 314l116 56M238 370l-116-56M238 370l146-78" />
                <g fill="#FAF9F6" stroke="currentColor" strokeWidth="1.4">
                  <path d="M140 18c-10 0-18 8-18 18 0 14 18 32 18 32s18-18 18-32c0-10-8-18-18-18zm0 24a7 7 0 110-14 7 7 0 010 14z" />
                  <path d="M344 38c-10 0-18 8-18 18 0 14 18 32 18 32s18-18 18-32c0-10-8-18-18-18zm0 24a7 7 0 110-14 7 7 0 010 14z" />
                  <path d="M384 284c-10 0-18 8-18 18 0 14 18 32 18 32s18-18 18-32c0-10-8-18-18-18zm0 24a7 7 0 110-14 7 7 0 010 14z" />
                  <path d="M122 306c-10 0-18 8-18 18 0 14 18 32 18 32s18-18 18-32c0-10-8-18-18-18zm0 24a7 7 0 110-14 7 7 0 010 14z" />
                </g>
              </g>
            </svg>

            <motion.a
              href={VIDUTHII_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit Viduthii, the Official Digital Partner of TNHOA"
              whileHover={reducedMotion ? undefined : { scale: 1.025 }}
              transition={{ duration: 0.25 }}
              className="relative z-10 flex h-[176px] w-full max-w-[390px] items-center justify-center md:h-[210px]"
            >
              <Image
                src="/images/viduthii-logo1.jpeg"
                alt="Viduthii Official Logo"
                fill
                priority
                sizes="(max-width: 767px) 390px, 390px"
                className="object-contain"
              />
            </motion.a>
          </div>

          <svg
            aria-hidden="true"
            viewBox="0 0 1200 420"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-1/2 top-0 hidden h-full w-full -translate-x-1/2 md:block"
          >
            <defs>
              <linearGradient id="partner-divider-gold-cyan-admin" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#D4AF37" />
                <stop offset="0.48" stopColor="#F2D27A" />
                <stop offset="0.72" stopColor="#D4AF37" />
                <stop offset="1" stopColor="#2FD1C8" />
              </linearGradient>
            </defs>
            <path d="M600 -18 C548 38 704 118 604 210 C504 302 690 356 600 438" fill="none" stroke="#081C3A" strokeOpacity="0.9" strokeWidth="18" />
            <path d="M600 -18 C548 38 704 118 604 210 C504 302 690 356 600 438" fill="none" stroke="url(#partner-divider-gold-cyan-admin)" strokeWidth="2" />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 500 80"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-0 top-[280px] h-20 w-full md:hidden"
          >
            <defs>
              <linearGradient id="partner-divider-mobile-admin" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#D4AF37" />
                <stop offset="0.5" stopColor="#2FD1C8" />
                <stop offset="1" stopColor="#D4AF37" />
              </linearGradient>
            </defs>
            <path d="M-20 40 C130 18 370 62 520 40" fill="none" stroke="#081C3A" strokeWidth="18" />
            <path d="M-20 40 C130 18 370 62 520 40" fill="none" stroke="url(#partner-divider-mobile-admin)" strokeWidth="2" />
          </svg>

          <motion.div
            whileHover={reducedMotion ? undefined : { scale: 1.035 }}
            className="absolute left-1/2 top-[280px] z-30 flex h-[154px] w-[154px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#081C3A] md:top-1/2 md:h-[190px] md:w-[190px]"
          >
            <div aria-hidden="true" className="absolute inset-[8px] rounded-full border-2 border-[#D4AF37]" />
            <div aria-hidden="true" className="absolute inset-[15px] rounded-full border border-[#D4AF37]/80 shadow-[inset_0_0_18px_rgba(212,175,55,0.12)]" />
            {!reducedMotion && <div className="seal-sheen absolute inset-[2px] overflow-hidden rounded-full" aria-hidden="true" />}
            <div className="relative z-10 px-5 text-center font-heading text-[12px] font-black leading-[1.12] tracking-[0.08em] md:text-[17px]">
              <span className="block text-[#D4AF37]">OUR</span>
              <span className="mt-1 block text-[#F2D27A]">OFFICIAL</span>
              <span className="mt-1 block text-white">DIGITAL</span>
              <span className="mt-1 block text-white">PARTNER</span>
            </div>
          </motion.div>
        </motion.div>
      </Container>

      <style jsx>{`
        .seal-sheen { pointer-events: none; }
        .seal-sheen::after {
          content: "";
          position: absolute;
          top: -20%;
          bottom: -20%;
          left: -60%;
          width: 42%;
          transform: rotate(18deg);
          background: linear-gradient(90deg, transparent, rgba(255,248,205,0.34), transparent);
          transition: transform 700ms ease;
        }
        div:hover > .seal-sheen::after { transform: translateX(500%) rotate(18deg); }
        @media (prefers-reduced-motion: reduce) {
          .seal-sheen::after { display: none; }
        }
      `}</style>
    </section>
  );
}
