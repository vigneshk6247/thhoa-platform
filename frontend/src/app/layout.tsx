import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { associationConfig } from "@/data/association";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(associationConfig.siteUrl),
  title: {
    default:
      "TNHOA | Tamil Nadu IT Hostel & PG Owners Welfare Association",
    template: "%s | TNHOA",
  },
  description:
    "Official digital portal for Tamil Nadu IT Hostel & PG Owners Welfare Association (TNHOA), registered under TN Societies Registration Act, 1975 (Reg. No: 404/2020). Uniting 2,000+ members and 10,000+ hostels & PGs.",
  keywords: [
    "TNHOA",
    "Tamil Nadu IT Hostel Owners Association",
    "PG Owners Welfare Association Chennai",
    "Hostel License Tamil Nadu",
    "Single Window System Hostel License",
    "OMR Hostel Association",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: associationConfig.siteUrl,
    siteName: associationConfig.fullName,
    title: "TNHOA | Tamil Nadu IT Hostel & PG Owners Welfare Association",
    description:
      "Building a safer, stronger and more united hostel industry across Tamil Nadu. Representing 2,000+ members and 10,000+ hostels & PGs.",
    images: [
      {
        url: "/images/tamilNadu_Hostel.png",
        width: 800,
        height: 800,
        alt: associationConfig.logo.alt,
      },
    ],
  },
  icons: {
    icon: "/images/tamilNadu_Hostel.png",
    apple: "/images/tamilNadu_Hostel.png",
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: associationConfig.fullName,
    alternateName: associationConfig.shortName,
    url: associationConfig.siteUrl,
    logo: `${associationConfig.siteUrl}${associationConfig.logo.src}`,
    foundingDate: "2020",
    telephone: associationConfig.contact.phone,
    email: associationConfig.contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "No. 43, Annai Indira Nagar, Thoraipakkam",
      addressLocality: "Chennai",
      addressRegion: "Tamil Nadu",
      postalCode: "600097",
      addressCountry: "IN",
    },
    areaServed: associationConfig.activeDistricts,
  };

  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#F4F2ED] text-[#172B43] selection:bg-[#147D78] selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-[#101E32] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        <AppProviders>
          <SiteChrome header={<Header />} footer={<Footer />}>
            {children}
          </SiteChrome>
        </AppProviders>
      </body>
    </html>
  );
}
