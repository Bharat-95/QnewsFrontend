"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import en from "../locales/en";
import te from "../locales/te";

const LanguageContext = createContext();
const STORAGE_KEY = "qnews-language";

export const LanguageProvider = ({ children }) => {
  // Telugu by default; the reader's last choice is restored after the first render.
  const [language, setLanguageState] = useState("te");
  const translations = language === "en" ? en : te;

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "te") setLanguageState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.lang = language;
  }, [language]);

  const setLanguage = useCallback((next) => {
    setLanguageState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      if (value === "en" || value === "te") {
        localStorage.setItem(STORAGE_KEY, value);
        return value;
      }
      return prev;
    });
  }, []);

  const toggleLanguage = useCallback(() => setLanguage((prev) => (prev === "en" ? "te" : "en")), [setLanguage]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, translations, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
