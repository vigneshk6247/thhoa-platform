import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { Container } from "./Container";
import { BannerBackdrop } from "./BannerBackdrop";
import { Badge } from "@/components/ui/badge";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  breadcrumbs: BreadcrumbItem[];
  badge?: string;
}

export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  badge,
}: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-[#0B1728] pt-14 pb-16 text-white sm:pt-20 sm:pb-20">
      <BannerBackdrop variant="page" />

      <Container className="relative z-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#D6A94F]"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <span key={crumb.label} className="inline-flex items-center gap-2">
              <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
              {crumb.href && idx !== breadcrumbs.length - 1 ? (
                <Link
                  href={crumb.href}
                  className="transition-colors hover:text-[#D6A94F]"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-[#D6A94F]">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="max-w-3xl">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#D6A94F]">
              <span className="h-px w-6 bg-[#D6A94F]" aria-hidden="true" />
              {eyebrow}
            </span>
            {badge && <Badge variant="lightOutline">{badge}</Badge>}
          </div>
          <h1 className="break-words text-2xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {description}
          </p>
        </div>
      </Container>
    </section>
  );
}
