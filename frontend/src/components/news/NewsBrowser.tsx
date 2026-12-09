"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, FileText, Info, Search } from "lucide-react";
import type { NewsArticle } from "@/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafeImage } from "@/components/shared/SafeImage";
import { EmptyState } from "@/components/shared/EmptyState";

export function NewsBrowser({ articles }: { articles: NewsArticle[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(articles.map((a) => a.category)))],
    [articles]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCat =
        selectedCategory === "All" || article.category === selectedCategory;
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [articles, selectedCategory, query]);

  const featured = filtered.find((a) => a.featured) ?? filtered[0];
  const rest = filtered.filter((a) => a.id !== featured?.id);

  return (
    <div>
      <div className="mb-8 flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-4 text-xs text-[#687586]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#147D78]" />
        <p>
          Policy milestones reflect published TNHOA records. Items marked{" "}
          <strong className="text-[#101E32]">Sample Preview</strong> illustrate
          circular and notice formats based on published bylaws.
        </p>
      </div>

      {/* Category & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                selectedCategory === cat
                  ? "bg-[#101E32] text-white"
                  : "bg-[#F4F2ED] text-[#687586] hover:text-[#101E32]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search circulars & news..."
            aria-label="Search news articles"
            className="pl-10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No matching articles"
            description="No bulletins match your current search or category filter."
            actionLabel="Show All News"
            onAction={() => {
              setSelectedCategory("All");
              setQuery("");
            }}
          />
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {/* Featured Article */}
          {featured && (
            <article className="group grid overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm transition-all hover:shadow-xl lg:grid-cols-12">
              <Link
                href={`/news/${featured.slug}`}
                className="relative aspect-[16/10] overflow-hidden bg-[#182C45] lg:col-span-6 lg:aspect-auto lg:min-h-[340px]"
              >
                <SafeImage
                  src={featured.coverImage}
                  alt={featured.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute top-4 left-4 flex gap-2">
                  <Badge variant="goldSolid">{featured.category}</Badge>
                  {featured.isSampleContent && (
                    <Badge variant="lightOutline">Sample Preview</Badge>
                  )}
                </div>
              </Link>

              <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#687586]">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-[#147D78]" />
                      {featured.publishedLabel}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#147D78]" />
                      {featured.readingTime}
                    </span>
                  </div>

                  <h2 className="mt-4 font-heading text-2xl font-extrabold leading-snug text-[#101E32] transition-colors group-hover:text-[#147D78] sm:text-3xl">
                    <Link href={`/news/${featured.slug}`}>
                      {featured.title}
                    </Link>
                  </h2>

                  <p className="mt-4 text-sm leading-relaxed text-[#687586] sm:text-base">
                    {featured.excerpt}
                  </p>
                </div>

                <div className="mt-8 border-t border-[#E5E7EB] pt-5">
                  <Link
                    href={`/news/${featured.slug}`}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#147D78] hover:text-[#101E32]"
                  >
                    <span>Read Full Article</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          )}

          {/* Remaining Articles */}
          {rest.length > 0 && (
            <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((article) => (
                <article
                  key={article.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <Link
                    href={`/news/${article.slug}`}
                    className="relative aspect-[16/10] overflow-hidden bg-[#182C45]"
                  >
                    <SafeImage
                      src={article.coverImage}
                      alt={article.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-3.5 left-3.5 flex gap-2">
                      <Badge variant="default">{article.category}</Badge>
                      {article.isSampleContent && (
                        <Badge variant="goldSolid">Sample Preview</Badge>
                      )}
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center gap-3 text-xs text-[#687586]">
                        <span>{article.publishedLabel}</span>
                        <span>•</span>
                        <span>{article.readingTime}</span>
                      </div>
                      <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-[#101E32] transition-colors group-hover:text-[#147D78]">
                        <Link href={`/news/${article.slug}`}>
                          {article.title}
                        </Link>
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#687586]">
                        {article.excerpt}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[#E5E7EB] pt-4">
                      <Link
                        href={`/news/${article.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#147D78] hover:text-[#101E32]"
                      >
                        <span>Read More</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
