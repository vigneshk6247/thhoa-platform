import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  UserCheck,
} from "lucide-react";
import { associationConfig } from "@/data/association";
import { tnhoaService } from "@/services/api";
import { Container } from "@/components/shared/Container";
import { BannerBackdrop } from "@/components/shared/BannerBackdrop";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { ReadingProgressBar } from "@/components/news/ReadingProgressBar";
import { ShareArticleButton } from "@/components/news/ShareArticleButton";
import { CTASection } from "@/components/home/CTASection";

export async function generateStaticParams() {
  const articles = await tnhoaService.getNews();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await tnhoaService.getNewsBySlug(slug);
  if (!article) {
    return { title: "Bulletin Not Found" };
  }

  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/news/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.excerpt,
      publishedTime: article.publishedISO,
      images: [{ url: article.coverImage, alt: article.title }],
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allArticles = await tnhoaService.getNews();
  const article = allArticles.find((a) => a.slug === slug);

  if (!article) {
    notFound();
  }

  const related = allArticles.filter((a) => a.id !== article.id).slice(0, 2);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedISO,
    author: {
      "@type": "Organization",
      name: article.author,
    },
    publisher: {
      "@type": "Organization",
      name: associationConfig.fullName,
      logo: {
        "@type": "ImageObject",
        url: `${associationConfig.siteUrl}${associationConfig.logo.src}`,
      },
    },
  };

  return (
    <>
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <article className="bg-[#F4F2ED] pb-16">
        {/* Header Banner */}
        <header className="relative overflow-hidden bg-[#0B1728] pt-12 pb-16 text-white sm:pt-16 sm:pb-20">
          <BannerBackdrop variant="article" />
          <Container className="relative z-10 max-w-4xl">
            <Link
              href="/news"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 transition-colors hover:text-[#D6A94F]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to All News &amp; Circulars</span>
            </Link>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Badge variant="goldSolid">{article.category}</Badge>
              {article.isSampleContent && (
                <Badge variant="lightOutline">Sample Bulletin Preview</Badge>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                <Clock className="h-3.5 w-3.5 text-[#D6A94F]" />
                {article.readingTime}
              </span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-[2.75rem]">
              {article.title}
            </h1>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <UserCheck className="h-4 w-4 text-[#147D78]" />
                  {article.author}
                </span>
                <span>•</span>
                <span>{article.publishedLabel}</span>
              </div>
              <ShareArticleButton title={article.title} />
            </div>
          </Container>
        </header>

        {/* Body */}
        <Container className="relative z-10 max-w-4xl -mt-8">
          <div className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xl">
            <div className="relative aspect-[16/9] w-full bg-[#182C45]">
              <SafeImage
                src={article.coverImage}
                alt={article.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
              />
            </div>

            <div className="p-7 sm:p-12">
              {article.isSampleContent && (
                <div className="mb-8 flex items-start gap-3 rounded-2xl border border-[#D6A94F]/40 bg-[#D6A94F]/10 p-4 text-xs text-[#172B43]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#936c1f]" />
                  <p>
                    This article is a sample bulletin compiled from published
                    TNHOA bylaws and documentation. Verify official notices with
                    association Office Bearers.
                  </p>
                </div>
              )}

              <p className="font-heading text-lg font-semibold leading-relaxed text-[#101E32] sm:text-xl">
                {article.excerpt}
              </p>

              <div className="mt-8 space-y-5 text-base leading-[1.8] text-[#172B43]">
                {article.content.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {article.keyTakeaways.length > 0 && (
                <div className="mt-10 rounded-2xl border border-[#147D78]/25 bg-[#F4F2ED]/80 p-6 sm:p-8">
                  <h2 className="font-heading text-lg font-extrabold text-[#101E32]">
                    Key Takeaways
                  </h2>
                  <ul className="mt-4 space-y-3 text-sm text-[#172B43]">
                    {article.keyTakeaways.map((point) => (
                      <li key={point} className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Related Articles */}
          {related.length > 0 && (
            <div className="mt-14">
              <h2 className="font-heading text-2xl font-extrabold text-[#101E32]">
                Related Bulletins
              </h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {related.map((item) => (
                  <article
                    key={item.id}
                    className="group rounded-2xl border border-[#E5E7EB] bg-white p-6 transition-all hover:border-[#147D78]/40 hover:shadow-md"
                  >
                    <Badge variant="teal">{item.category}</Badge>
                    <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-[#101E32] group-hover:text-[#147D78]">
                      <Link href={`/news/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p className="mt-2 text-sm text-[#687586] line-clamp-2">
                      {item.excerpt}
                    </p>
                    <Link
                      href={`/news/${item.slug}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#147D78]"
                    >
                      <span>Read Bulletin</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
        </Container>
      </article>

      <CTASection />
    </>
  );
}
