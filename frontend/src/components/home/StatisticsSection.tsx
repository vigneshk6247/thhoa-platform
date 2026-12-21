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
      className="relative z-20 overflow-hidden border-y border-[#D4AF37]/25 bg-[#FAF9F6] py-5 sm:py-6 lg:py-8"
    >
      <Container>
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative isolate h-[180px] w-full overflow-hidden rounded-[16px] bg-[#081C3A] shadow-[0_12px_32px_rgba(8,28,58,0.12)] sm:h-[220px] md:h-[340px] md:rounded-[28px]"
        >
          <Image
            src="/images/partner-bg.jpeg"
            alt=""
            fill
            priority
            sizes="(max-width: 767px) 100vw, 1320px"
            className="object-cover object-center"
            aria-hidden="true"
          />

          <div className="relative z-10 grid h-full w-full grid-cols-2">
            <div className="flex h-full min-w-0 items-center justify-center px-1 py-3 sm:px-3">
              <motion.a
                href={TNHOA_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit the official TNHOA website"
                whileHover={reducedMotion ? undefined : { scale: 1.035 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-4"
              >
                <div className="relative h-[72px] w-[72px] sm:h-[112px] sm:w-[112px] md:h-[190px] md:w-[190px]">
                  <Image
                    src={associationConfig.logo.src}
                    alt={associationConfig.logo.alt}
                    fill
                    sizes="(max-width: 639px) 72px, (max-width: 767px) 112px, 190px"
                    className="object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.28)]"
                  />
                </div>
              </motion.a>
            </div>

            <div className="flex h-full min-w-0 items-center justify-center px-1 py-3 sm:px-3">
              <motion.a
                href={VIDUTHII_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Viduthii, the official digital partner of TNHOA"
                whileHover={reducedMotion ? undefined : { scale: 1.025 }}
                transition={{ duration: 0.25 }}
                className="relative flex h-[82px] w-full max-w-[150px] items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#147D78] focus-visible:ring-offset-4 sm:h-[128px] sm:max-w-[240px] md:h-[220px] md:max-w-[470px]"
              >
                <Image
                  src="/images/viduthii-logo1.png"
                  alt="Viduthii Official Logo"
                  fill
                  sizes="(max-width: 639px) 150px, (max-width: 767px) 240px, 470px"
                  className="object-contain"
                />
              </motion.a>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
