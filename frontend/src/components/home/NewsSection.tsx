import Link from "next/link";
import { ArrowRight, Clock, FileText } from "lucide-react";
import { newsArticles } from "@/data/news";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function NewsSection() {
  const featured = newsArticles.find((n) => n.featured) ?? newsArticles[0];
  const recent = newsArticles.filter((n) => n.id !== featured.id).slice(0, 3);

  return (
    <section className="bg-[#F4F2ED] py-20 sm:py-24">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="News, Circulars & Updates"
            title="Policy Milestones & Member Bulletins"
            description="Official policy achievements alongside sample circular and advisory previews for Tamil Nadu hostel & PG owners."
          />
          <Button asChild variant="outline" size="default">
            <Link href="/news">
              <span>All News &amp; Circulars</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Featured Article */}
          <AnimatedSection className="lg:col-span-6">
            <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm transition-all hover:shadow-xl">
              <Link
                href={`/news/${featured.slug}`}
                className="relative aspect-[16/10] overflow-hidden bg-[#182C45]"
              >
                <SafeImage
                  src={featured.coverImage}
                  alt={featured.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <Badge variant="goldSolid">Featured</Badge>
                  <Badge variant="default">{featured.category}</Badge>
                </div>
              </Link>

              <div className="flex flex-1 flex-col justify-between p-7">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#687586]">
                    <span>{featured.publishedLabel}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#147D78]" />
                      {featured.readingTime}
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-2xl font-extrabold leading-snug text-[#101E32] transition-colors group-hover:text-[#147D78]">
                    <Link href={`/news/${featured.slug}`}>
                      {featured.title}
                    </Link>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#687586]">
                    {featured.excerpt}
                  </p>
                </div>

                <div className="mt-6 border-t border-[#E5E7EB] pt-4">
                  <Link
                    href={`/news/${featured.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#147D78] transition-colors hover:text-[#101E32]"
                  >
                    <span>Read Full Bulletin</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          </AnimatedSection>

          {/* Recent Articles */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-6">
            {recent.map((article, idx) => (
              <AnimatedSection key={article.id} delay={idx * 0.06}>
                <article className="group flex flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all hover:border-[#147D78]/40 hover:shadow-md sm:flex-row sm:items-center">
                  <Link
                    href={`/news/${article.slug}`}
                    className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-[#182C45] sm:h-28 sm:w-36"
                  >
                    <SafeImage
                      src={article.coverImage}
                      alt={article.title}
                      fill
                      sizes="160px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <Badge variant="teal" className="px-2.5 py-0.5 text-[10px]">
                        {article.category}
                      </Badge>
                      {article.isSampleContent && (
                        <Badge variant="muted" className="px-2 py-0.5 text-[10px]">
                          Sample Preview
                        </Badge>
                      )}
                      <span className="text-[#687586]">{article.readingTime}</span>
                    </div>
                    <h3 className="mt-2 font-heading text-base font-bold leading-snug text-[#101E32] transition-colors group-hover:text-[#147D78]">
                      <Link href={`/news/${article.slug}`}>
                        {article.title}
                      </Link>
                    </h3>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-[#687586]">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5 text-[#147D78]" />
                        {article.publishedLabel}
                      </span>
                      <Link
                        href={`/news/${article.slug}`}
                        className="font-bold text-[#147D78] hover:underline"
                      >
                        Read More
                      </Link>
                    </div>
                  </div>
                </article>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
