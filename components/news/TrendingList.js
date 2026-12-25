"use client";
import { FiTrendingUp } from "react-icons/fi";
import { useLanguage } from "@/context/languagecontext";
import NewsCard from "./NewsCard";
import { useNews } from "./useNews";

// Most-liked approved news, numbered.
export default function TrendingList({ limit = 5, excludeId }) {
  const { language, translations } = useLanguage();
  const { data, loading } = useNews({ sort: "likes", limit: limit + 1 });
  const items = data.filter((n) => n.newsId !== excludeId).slice(0, limit);
  if (!loading && items.length === 0) return null;

  return (
    <div className="card p-4">
      <h2 className="mb-2 flex items-center gap-2 px-2 font-display text-lg font-bold">
        <FiTrendingUp className="text-brand-600" />
        <span className="headline !font-bold">{translations.trendingHeadlines || (language === "te" ? "ట్రెండింగ్" : "Trending")}</span>
      </h2>
      <div className="divide-y divide-ink-line/70">
        {loading
          ? Array.from({ length: limit }, (_, i) => <div key={i} className="skeleton my-2 h-16" />)
          : items.map((news, i) => <NewsCard key={news.newsId} news={news} variant="compact" rank={i + 1} className="py-3" />)}
      </div>
    </div>
  );
}
