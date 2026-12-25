"use client";
import CategoryPage from "@/components/news/CategoryPage";
import { useLanguage } from "@/context/languagecontext";

export default function Page() {
  const { translations } = useLanguage();
  return <CategoryPage category="Telangana" title={translations.telangana} />;
}
