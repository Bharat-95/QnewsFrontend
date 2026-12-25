"use client";
import { useState } from "react";
import { useLanguage } from "@/context/languagecontext";
import NewsCard from "./NewsCard";
import TrendingList from "./TrendingList";
import { FeatureSkeleton, RowSkeleton } from "./Skeletons";
import { useNews } from "./useNews";

const PAGE = 12;

// Listing page for a category or district: lead story, then the rest as rows,
// with trending news alongside on large screens.
export default function CategoryPage({ category, title, subtitle }) {
  const { language } = useLanguage();
  const { data, loading } = useNews({ category, limit: 60 });
  const [shown, setShown] = useState(PAGE);
  const [lead, ...rest] = data;
  const te = language === "te";

  return (
    <div className="container-q py-6 sm:py-10">
      <header className="mb-6 sm:mb-8">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-brand-600">{subtitle || (te ? "వార్తలు" : "News")}</p>
        <h1 className="headline mt-1 text-3xl !font-bold sm:text-4xl">{title}</h1>
        {!loading && data.length > 0 && (
          <p className="mt-1 text-sm text-ink-muted">{te ? `${data.length} వార్తలు` : `${data.length} stories`}</p>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {loading ? (
            <>
              <FeatureSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </>
          ) : !lead ? (
            <div className="card flex flex-col items-center gap-2 px-6 py-16 text-center">
              <span className="font-display text-4xl font-extrabold text-brand-200">Q</span>
              <p className="font-semibold">{te ? "ఈ విభాగంలో ఇంకా వార్తలు లేవు" : "No stories here yet"}</p>
              <p className="text-sm text-ink-muted">{te ? "త్వరలో కొత్త వార్తలు వస్తాయి." : "Check back soon for the latest updates."}</p>
            </div>
          ) : (
            <>
              <NewsCard news={lead} variant="feature" priority showSummary />
              {rest.slice(0, shown).map((news) => (
                <NewsCard key={news.newsId} news={news} variant="row" showSummary />
              ))}
              {rest.length > shown && (
                <div className="flex justify-center pt-2">
                  <button onClick={() => setShown((n) => n + PAGE)} className="btn-outline px-6">
                    {te ? "మరిన్ని చూపించు" : "Show more"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--header-h)+16px)]">
            <TrendingList />
          </div>
        </aside>
      </div>
    </div>
  );
}
