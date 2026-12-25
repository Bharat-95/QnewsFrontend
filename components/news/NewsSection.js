"use client";
import { useLanguage } from "@/context/languagecontext";
import NewsCard from "./NewsCard";
import SectionHeader from "./SectionHeader";
import { CardSkeleton } from "./Skeletons";
import { useNews } from "./useNews";

// A home-page strip for one category: swipeable on phones, a grid on larger
// screens. Hidden entirely when the category has no news.
export default function NewsSection({ category, title, href, limit = 8 }) {
  const { translations, language } = useLanguage();
  const { data, loading } = useNews({ category, limit });

  if (!loading && data.length === 0) return null;

  return (
    <section className="animate-fade-up">
      <SectionHeader title={title} href={href} moreLabel={language === "te" ? "మరిన్ని" : "More"} />
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 scrollbar-hide sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="w-[78%] shrink-0 snap-start sm:w-auto">
                <CardSkeleton />
              </div>
            ))
          : data.slice(0, limit).map((news, i) => (
              <div key={news.newsId} className={`w-[78%] shrink-0 snap-start sm:w-auto ${i >= 4 ? "hidden lg:block" : ""}`}>
                <NewsCard news={news} />
              </div>
            ))}
      </div>
    </section>
  );
}
