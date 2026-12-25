"use client";

import { useLanguage } from "@/context/languagecontext";

// Body font follows the reading language; `data-lang` lets CSS switch the
// headline font too (see .headline in globals.css).
export default function FontWrapper({ children }) {
  const { language } = useLanguage();
  return (
    <div data-lang={language} className={`flex min-h-screen flex-col ${language === "te" ? "font-te" : "font-sans"}`}>
      {children}
    </div>
  );
}
