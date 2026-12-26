"use client";
import Link from "next/link";
import { FiZap } from "react-icons/fi";
import { useLanguage } from "@/context/languagecontext";
import { headline, newsHref } from "@/lib/site";
import NewsCard from "./news/NewsCard";
import SectionHeader from "./news/SectionHeader";
import { CardSkeleton, FeatureSkeleton } from "./news/Skeletons";
import { useNews } from "./news/useNews";

// Top of the home page: a headline ticker, the lead story with the next
// stories beside it, then a grid of the latest news. Refreshes every minute.
export default function HeroHome({ initialData }) {
  const { language } = useLanguage();
  const te = language === "te";
  const { data, loading } = useNews({ limit: 50, refreshMs: 60_000, initialData });
  const [lead, ...rest] = data;
  const side = rest.slice(0, 4);
  const latest = rest.slice(4, 12);

  if (!loading && !lead) {
    return (
      <div className="card px-6 py-16 text-center">
        <p className="font-display text-4xl font-extrabold text-brand-200">Q NEWS</p>
        <p className="mt-2 font-semibold">{te ? "తాజా వార్తలు త్వరలో" : "Fresh stories are on their way"}</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Headline ticker */}
      {data.length > 1 && (
        <div className="card flex items-center overflow-hidden">
          <span className="z-10 flex shrink-0 items-center gap-1.5 bg-brand-600 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-white sm:px-4">
            <FiZap className="animate-pulse-dot" />
            {te ? "తాజా" : "Latest"}
          </span>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <div className="flex w-max animate-ticker gap-10 whitespace-nowrap py-2.5 pl-6 hover:[animation-play-state:paused]">
              {[...data.slice(0, 10), ...data.slice(0, 10)].map((news, i) => (
                <Link key={`${news.newsId}-${i}`} href={newsHref(news, language)} className="text-sm font-medium text-ink-soft hover:text-brand-700">
                  <span className="mr-2 text-brand-500">●</span>
                  {headline(news, language)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Lead + side stories */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {loading ? <FeatureSkeleton /> : <NewsCard news={lead} variant="feature" priority showSummary />}
        <div className="grid content-start gap-3">
          {loading
            ? Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-[92px] rounded-2xl" />)
            : side.map((news) => <NewsCard key={news.newsId} news={news} variant="row" />)}
        </div>
      </div>

      {/* Latest grid */}
      {(loading || latest.length > 0) && (
        <section>
          <SectionHeader title={te ? "తాజా వార్తలు" : "Latest News"} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)
              : latest.map((news) => (
                  <div key={news.newsId}>
                    <NewsCard news={news} variant="row" className="sm:hidden" />
                    <NewsCard news={news} className="hidden sm:flex" />
                  </div>
                ))}
          </div>
        </section>
      )}
    </div>
  );
}
