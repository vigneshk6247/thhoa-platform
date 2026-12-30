"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, FileText, Search } from "lucide-react";
import type { NewsArticle } from "@/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/shared/SafeImage";
import { EmptyState } from "@/components/shared/EmptyState";
import { tnhoaService } from "@/services/api";
import type { CmsPage } from "@/services/api";
import { PaginationControls } from "@/components/shared/PaginationControls";

export function NewsBrowser({
  initialPage,
  initialError,
}: {
  initialPage: CmsPage<NewsArticle>;
  initialError?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sort, setSort] = useState("newest");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(initialPage.page);
  const [pageSize, setPageSize] = useState(initialPage.limit);
  const [items, setItems] = useState(initialPage.items);
  const [total, setTotal] = useState(initialPage.total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [retry, setRetry] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const lastRequestKey = useRef("");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    let active = true;
    void tnhoaService.getPublicCategories("NEWS").then((latest) => {
      if (active) setCategories(latest);
    }).catch((reason: unknown) => {
      if (active) console.error("Could not load news categories.", reason);
    });
    return () => { active = false; };
  }, []);

  const requestKey = JSON.stringify([page, pageSize, debouncedQuery, selectedCategory, sort, retry]);
  useEffect(() => {
    if (lastRequestKey.current === requestKey) return;
    if (!lastRequestKey.current) {
      lastRequestKey.current = requestKey;
      if (!initialError) return;
    } else {
      lastRequestKey.current = requestKey;
    }
    let active = true;
    setLoading(true);
    setError(undefined);
    void tnhoaService.getNewsPage({
      page,
      pageSize,
      query: debouncedQuery,
      category: selectedCategory,
      sort,
    }).then((result) => {
      if (!active) return;
      setItems(result.items);
      setTotal(result.total);
      if (result.items.length === 0 && result.total > 0 && page > 1) {
        setPage(Math.max(1, Math.ceil(result.total / pageSize)));
      }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not load news.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [requestKey, page, pageSize, debouncedQuery, selectedCategory, sort, initialError]);

  const categoryOptions = useMemo(
    () => ["All", ...categories],
    [categories]
  );

  const featured = page === 1 ? items.find((article) => article.featured) ?? items[0] : undefined;
  const rest = featured ? items.filter((article) => article.id !== featured.id) : items;

  return (
    <div>
      {/* Category & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E5E7EB] bg-white p-5 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {categoryOptions.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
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

        <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
        <select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          aria-label="Sort news articles"
          className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B43]"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
        </select>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#687586]" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            placeholder="Search circulars & news..."
            aria-label="Search news articles"
            className="pl-10"
          />
        </div>
        </div>
      </div>

      {error ? (
        <div role="alert" className="mt-8 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setRetry((value) => value + 1)} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : loading && items.length === 0 ? (
        <p role="status" className="mt-8 text-center text-sm text-[#687586]">Loading news…</p>
      ) : items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={total === 0 ? "No published news" : "No matching articles"}
            description={total === 0
              ? "New official bulletins will appear here when they are published."
              : "No bulletins match your current search or category filter."}
            actionLabel="Show All News"
            onAction={() => {
              setSelectedCategory("All");
              setSort("newest");
              setQuery("");
              setPage(1);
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
                {/* <div className="absolute top-4 left-4 flex gap-2">
                  <Badge variant="goldSolid">{featured.category}</Badge>
                </div> */}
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
              {rest.map((article, index) => (
                <article
                  key={article.id || `news-${index}-${article.slug}`}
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
                    {/* <div className="absolute top-3.5 left-3.5 flex gap-2">
                      <Badge variant="default">{article.category}</Badge>
                    </div> */}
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
          {loading && items.length > 0 && <p role="status" className="mt-4 text-center text-sm text-[#687586]">Updating news…</p>}
          {!error && total > 0 && (
            <div className="mt-8">
              <PaginationControls
                page={page}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
