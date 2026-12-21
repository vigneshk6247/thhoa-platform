import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import {
  BECOME_A_MEMBER_HREF,
  footerGovernanceLinks,
  footerQuickLinks,
} from "@/data/navigation";
import { formatPhoneHref } from "@/lib/utils";
import { Container } from "@/components/shared/Container";
import { StaggerGroup, StaggerItem } from "@/components/home/HomeMotion";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#101E32] text-slate-300">
      <Container className="py-10 sm:py-12 lg:py-16">
        <StaggerGroup className="grid min-w-0 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12" staggerDelay={0.08}>
          <StaggerItem className="min-w-0 space-y-5 lg:col-span-4">
            <Link href="/" className="group inline-flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm transition-transform duration-300 group-hover:scale-105">
                <Image
                  src={associationConfig.logo.src}
                  alt={associationConfig.logo.alt}
                  width={52}
                  height={52}
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <span className="block font-heading text-base font-extrabold text-white transition-colors group-hover:text-[#D6A94F]">
                  {associationConfig.shortName}
                </span>
                <span className="block text-xs font-medium text-[#D6A94F]">
                  Est. {associationConfig.establishedYear} • Reg. No:{" "}
                  {associationConfig.registrationNumber}
                </span>
              </div>
            </Link>

            <p className="text-sm leading-relaxed text-slate-300">
              {associationConfig.fullName} — legally registered under the{" "}
              {associationConfig.registrationAct}, uniting hostel and PG owners
              for safe, compliant, and transparent operations across Tamil Nadu.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={BECOME_A_MEMBER_HREF}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D6A94F] px-4 py-2 text-xs font-bold text-[#101E32] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#c89a3e] hover:shadow-md active:scale-[0.98]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Become a Member</span>
              </Link>
              <a
                href={associationConfig.contact.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4 text-[#147D78]" />
                <span>WhatsApp Helpline</span>
              </a>
            </div>
          </StaggerItem>

          <StaggerItem className="grid min-w-0 gap-8 sm:grid-cols-2 lg:col-span-4">
            <div>
              <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {footerQuickLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-block text-slate-300 transition-all duration-200 hover:translate-x-1 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
                Governance &amp; Support
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {footerGovernanceLinks.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="inline-block text-slate-300 transition-all duration-200 hover:translate-x-1 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </StaggerItem>

          <StaggerItem className="min-w-0 lg:col-span-4">
            <h3 className="font-heading text-xs font-bold uppercase tracking-[0.16em] text-[#D6A94F]">
              Registered Office &amp; Helpline
            </h3>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                <a
                  href={associationConfig.contact.googleMapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group leading-relaxed text-slate-300 transition-colors hover:text-white"
                >
                  {associationConfig.contact.addressLine1}{" "}
                  {associationConfig.contact.addressLine2}
                  <ArrowUpRight className="ml-1 inline h-3.5 w-3.5 text-[#D6A94F] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-[#147D78]" />
                <a
                  href={formatPhoneHref(associationConfig.contact.phone)}
                  className="font-semibold text-white transition-colors hover:text-[#D6A94F]"
                >
                  {associationConfig.contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#147D78]" />
                <a
                  href={`mailto:${associationConfig.contact.email}`}
                  className="break-all text-slate-300 transition-colors hover:text-white"
                >
                  {associationConfig.contact.email}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-[#147D78]" />
                <span>Office Hours: {associationConfig.contact.officeHours}</span>
              </li>
            </ul>
          </StaggerItem>
        </StaggerGroup>
      </Container>

      <div className="border-t border-white/10 bg-[#0b1625]">
        <Container className="flex flex-col items-center justify-between gap-4 py-6 text-xs text-slate-400 sm:flex-row">
          <p className="text-center sm:text-left">
            © 2026 {associationConfig.fullName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/regulations"
              className="transition-colors hover:text-white"
            >
              Rules &amp; Regulations
            </Link>
            <Link
              href="/regulations#disciplinary-authority"
              className="transition-colors hover:text-white"
            >
              Privacy &amp; Compliance Notice
            </Link>
            <Link
              href="/contact"
              className="transition-colors hover:text-white"
            >
              Member Support
            </Link>
          </div>
        </Container>
      </div>
    </footer>
  );
}
