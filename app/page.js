"use client";
import HeroHome from "@/components/HeroHome";
import Youtube from "@/components/Youtube";
import NewsSection from "@/components/news/NewsSection";
import { useLanguage } from "@/context/languagecontext";
import { CATEGORIES } from "@/lib/site";

// Home page order: lead stories, videos, then one strip per section.
const HOME_SECTIONS = ["Political", "Hyderabad", "Telangana", "India", "World", "Business", "Sports", "Film", "Health", "Others"];

export default function Page() {
  const { translations: t } = useLanguage();
  const sections = HOME_SECTIONS.map((value) => CATEGORIES.find((c) => c.value === value)).filter(Boolean);

  return (
    <div className="container-q space-y-12 py-6 sm:py-8">
      <HeroHome />
      <Youtube />
      {sections.map((c) => (
        <NewsSection key={c.value} category={c.value} title={t[c.sectionKey] || t[c.labelKey]} href={c.path} />
      ))}
    </div>
  );
}
