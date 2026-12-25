"use client";
import { useParams } from "next/navigation";
import CategoryPage from "@/components/news/CategoryPage";
import { useLanguage } from "@/context/languagecontext";
import { districtByValue } from "@/lib/site";

export default function Page() {
  const { district } = useParams();
  const { translations } = useLanguage();
  const name = decodeURIComponent(district || "");
  const match = districtByValue(name);
  return (
    <CategoryPage
      category={match?.value || name}
      title={match ? translations[match.key] || match.value : name}
      subtitle={translations.districts}
    />
  );
}
