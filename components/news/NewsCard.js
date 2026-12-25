"use client";
import Link from "next/link";
import { useLanguage } from "@/context/languagecontext";
import { headline, newsHref, summary, timeAgo } from "@/lib/site";
import NewsImage from "./NewsImage";

/**
 * One article teaser.
 *  variant "card"    – image on top, for grids and carousels (default)
 *  variant "feature" – large image with the headline over it (lead story)
 *  variant "row"     – image left, text right (lists)
 *  variant "compact" – small thumbnail + headline (sidebars)
 */
export default function NewsCard({ news, variant = "card", priority = false, showSummary = false, rank, className = "" }) {
  const { language } = useLanguage();
  const title = headline(news, language);
  const when = timeAgo(news.createdAt, language);
  const href = newsHref(news, language);

  if (variant === "feature") {
    return (
      <Link href={href} className={`group relative block overflow-hidden rounded-2xl bg-ink shadow-card ${className}`}>
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/9]">
          <NewsImage src={news.image} alt={title} priority={priority} sizes="(min-width:1024px) 60vw, 100vw" className="img-zoom" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <span className="chip bg-brand-600 text-white ring-0">{language === "te" ? "ప్రధాన వార్త" : "Top story"}</span>
          <h2 className="headline mt-3 line-clamp-3 text-2xl !text-white sm:text-3xl lg:text-[2.1rem] lg:leading-tight">{title}</h2>
          {showSummary && <p className="mt-2 hidden max-w-2xl text-sm text-white/80 sm:line-clamp-2 sm:text-base">{summary(news, language, 200)}</p>}
          <p className="mt-3 text-xs font-medium text-white/70">{when}</p>
        </div>
      </Link>
    );
  }

  if (variant === "row") {
    return (
      <Link href={href} className={`group card card-hover flex gap-4 overflow-hidden p-3 sm:p-4 ${className}`}>
        <div className="min-w-0 flex-1">
          <h3 className="headline line-clamp-2 text-base group-hover:text-brand-700 sm:text-lg">{title}</h3>
          {showSummary && <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{summary(news, language, 160)}</p>}
          <p className="mt-2 text-xs font-medium text-ink-muted">{when}</p>
        </div>
        <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl bg-ink/5 sm:w-40">
          <NewsImage src={news.image} alt={title} sizes="160px" className="img-zoom" />
        </div>
      </Link>
    );
  }

  if (variant === "compact") {
    return (
      <Link href={href} className={`group flex items-start gap-3 rounded-xl p-2 transition hover:bg-brand-50/70 ${className}`}>
        {rank !== undefined ? (
          <span className="mt-0.5 w-6 shrink-0 font-display text-2xl font-bold leading-none text-brand-300">{rank}</span>
        ) : null}
        <div className="relative aspect-square w-16 shrink-0 overflow-hidden rounded-lg bg-ink/5">
          <NewsImage src={news.image} alt={title} sizes="64px" />
        </div>
        <div className="min-w-0">
          <h3 className="headline line-clamp-3 text-sm leading-snug group-hover:text-brand-700">{title}</h3>
          <p className="mt-1 text-[11px] font-medium text-ink-muted">{when}</p>
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} className={`group card card-hover flex h-full flex-col overflow-hidden ${className}`}>
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-ink/5">
        <NewsImage src={news.image} alt={title} priority={priority} sizes="(min-width:1024px) 25vw, (min-width:640px) 45vw, 80vw" className="img-zoom" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="headline line-clamp-3 text-[15px] leading-snug group-hover:text-brand-700">{title}</h3>
        {showSummary && <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{summary(news, language, 120)}</p>}
        <p className="mt-auto pt-3 text-xs font-medium text-ink-muted">{when}</p>
      </div>
    </Link>
  );
}
