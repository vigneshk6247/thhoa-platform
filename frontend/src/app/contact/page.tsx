import type { Metadata } from "next";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { formatPhoneHref } from "@/lib/utils";
import { Container } from "@/components/shared/Container";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact the Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA) registered office in Thoraipakkam, Chennai. Helpline: +91 99400 96721.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const cards = [
    {
      title: "Member Support Helpline",
      value: associationConfig.contact.phone,
      sub: "Direct voice assistance during office hours",
      href: formatPhoneHref(associationConfig.contact.phone),
      icon: Phone,
    },
    {
      title: "Official Email",
      value: associationConfig.contact.email,
      sub: "Circulars, membership & licensing queries",
      href: `mailto:${associationConfig.contact.email}`,
      icon: Mail,
    },
    {
      title: "Office Hours",
      value: associationConfig.contact.officeHours,
      sub: "Registered Office & Helpline Schedule",
      icon: Clock,
    },
    {
      title: "Registered Office",
      value: `${associationConfig.contact.addressLine1} ${associationConfig.contact.addressLine2}`,
      sub: "Chennai, Tamil Nadu",
      href: associationConfig.contact.googleMapsLink,
      external: true,
      icon: MapPin,
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Get in Touch"
        title="Contact TNHOA Office & Member Support"
        description="Reach our registered office in Thoraipakkam, Chennai for member support, licensing guidance, or association enquiries."
        breadcrumbs={[{ label: "Contact Us" }]}
      />

      <section className="bg-[#F4F2ED] py-16 sm:py-20">
        <Container>
          {/* Contact Info Grid */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs sm:rounded-3xl sm:p-6"
                >
                  <div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101E32] text-[#D6A94F]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#147D78]">
                      {card.title}
                    </p>
                    {card.href ? (
                      <a
                        href={card.href}
                        target={card.external ? "_blank" : undefined}
                        rel={card.external ? "noopener noreferrer" : undefined}
                        className="mt-2 block break-words font-heading text-base font-bold text-[#101E32] hover:text-[#147D78]"
                      >
                        {card.value}
                        {card.external && (
                          <ArrowUpRight className="ml-1 inline h-4 w-4 text-[#147D78]" />
                        )}
                      </a>
                    ) : (
                      <p className="mt-2 font-heading text-base font-bold text-[#101E32]">
                        {card.value}
                      </p>
                    )}
                  </div>
                  <p className="mt-3 text-xs text-[#687586]">{card.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Form + Map Split */}
          <div className="mt-12 grid gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <SectionHeading
                eyebrow="Enquiry Form"
                title="Send an Enquiry"
                description="Use the form below to validate your enquiry details, or connect instantly via phone or WhatsApp."
                className="mb-6"
              />
              <ContactForm />
            </div>

            <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
              <div className="min-w-0 rounded-2xl bg-[#101E32] p-4 text-white shadow-lg sm:rounded-3xl sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#147D78] text-white">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-extrabold">
                      Direct WhatsApp Contact
                    </h2>
                    <p className="text-xs text-slate-300">
                      Connect with the TNHOA Member Support Desk
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  For prompt assistance with membership queries, zonal office
                  contacts, or compliance questions during office hours (
                  {associationConfig.contact.officeHours}).
                </p>
                <a
                  href={associationConfig.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D6A94F] px-3 py-3 text-center text-sm font-bold text-[#101E32] transition-colors hover:bg-[#c89a3e] sm:px-5"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat on WhatsApp ({associationConfig.contact.phone})</span>
                </a>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm flex-1 min-h-[340px] flex flex-col sm:rounded-3xl">
                <div className="border-b border-[#E5E7EB] px-3 py-3 flex items-center justify-between gap-2 sm:px-6 sm:py-4">
                  <div>
                    <h2 className="font-heading text-sm font-bold text-[#101E32]">
                      Registered Office Location
                    </h2>
                    <p className="text-xs text-[#687586]">
                      Thoraipakkam, Chennai – 600097
                    </p>
                  </div>
                  <a
                    href={associationConfig.contact.googleMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#147D78] hover:underline"
                  >
                    <span>Open Map</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
                <iframe
                  title="TNHOA Registered Office Location Map"
                  src={associationConfig.contact.googleMapsEmbedUrl}
                  className="h-[340px] w-full flex-1 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
