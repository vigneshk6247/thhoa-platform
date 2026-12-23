"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, FileText } from "lucide-react";
import { tnhoaService } from "@/services/api";
import type { NewsArticle } from "@/types";
import { Container } from "@/components/shared/Container";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { SafeImage } from "@/components/shared/SafeImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ClipReveal,
  InteractiveMediaFrame,
  MagneticWrap,
  MaskedTextLine,
  Reveal,
  StaggerGroup,
  StaggerItem,
  TiltGlowCard,
} from "@/components/home/HomeMotion";

export function NewsSection() {
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);

  useEffect(() => {
    let active = true;
    void tnhoaService.getNews(true).then((articles) => {
      if (active) setNewsArticles(articles);
    });
    return () => {
      active = false;
    };
  }, []);

  if (newsArticles.length === 0) return null;
  const featured = newsArticles.find((n) => n.featured) ?? newsArticles[0];
  const recent = newsArticles.filter((n) => n.id !== featured.id).slice(0, 3);

  return (
    <section className="bg-[#F4F2ED] py-14 sm:py-16">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <MaskedTextLine>
            <SectionHeading
              eyebrow="News, Circulars & Updates"
              title="Policy Milestones & Member Bulletins"
              description="Association news, circulars, and policy updates for Tamil Nadu hostel and PG owners."
            />
          </MaskedTextLine>
          <Reveal variant="slide-right" delay={0.08}>
            <MagneticWrap>
              <Button
                asChild
                variant="outline"
                size="default"
                className="group transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <Link href="/news">
                  <span>All News &amp; Circulars</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
            </MagneticWrap>
          </Reveal>
        </div>

        <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12">
          {/* Featured Article */}
          <Reveal variant="fade-up" className="lg:col-span-6">
            <TiltGlowCard
              maxTilt={2.4}
              glowColor="rgba(214, 169, 79, 0.14)"
              className="h-full rounded-3xl"
            >
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#147D78]/40 hover:shadow-2xl">
                <ClipReveal direction="left" duration={0.85}>
                  <Link
                    href={`/news/${featured.slug}`}
                    className="relative block aspect-[16/10] overflow-hidden bg-[#182C45]"
                  >
                    <InteractiveMediaFrame className="!absolute inset-0">
                      <SafeImage
                        src={featured.coverImage}
                        alt={featured.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </InteractiveMediaFrame>
                    {/* <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap gap-2">
                      <Badge variant="goldSolid">Featured</Badge>
                      <Badge variant="default">{featured.category}</Badge>
                    </div> */}
                  </Link>
                </ClipReveal>

                <div className="flex flex-1 flex-col justify-between p-6">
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
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              </article>
            </TiltGlowCard>
          </Reveal>

          {/* Recent Articles */}
          <StaggerGroup
            staggerDelay={0.07}
            className="flex flex-col gap-4 lg:col-span-6"
          >
            {recent.map((article) => (
              <StaggerItem key={article.id} direction="right" className="flex-1">
                <article className="group flex h-full flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#147D78]/40 hover:shadow-lg hover:shadow-[#101E32]/6 sm:flex-row sm:items-center">
                  <Link
                    href={`/news/${article.slug}`}
                    className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-[#182C45] sm:h-28 sm:w-36"
                  >
                    <InteractiveMediaFrame className="!absolute inset-0">
                      <SafeImage
                        src={article.coverImage}
                        alt={article.title}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                    </InteractiveMediaFrame>
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <Badge variant="teal" className="px-2.5 py-0.5 text-[10px]">
                        {article.category}
                      </Badge>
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
                        className="inline-flex items-center gap-1 font-bold text-[#147D78] hover:underline"
                      >
                        <span>Read More</span>
                        <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </Container>
    </section>
  );
}
