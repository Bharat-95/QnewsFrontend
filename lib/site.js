// Site-wide constants and helpers shared by pages and components.

// News categories. `value` is what is stored in news.category (always English,
// whatever language the admin's screen is in); `labelKey` is the translation key.
export const CATEGORIES = [
  { value: "Hyderabad", path: "/hyderabad", labelKey: "hyderabad", sectionKey: "hyderabadnews" },
  { value: "Telangana", path: "/telangana", labelKey: "telangana", sectionKey: "telangananews" },
  { value: "India", path: "/india", labelKey: "india", sectionKey: "indianews" },
  { value: "World", path: "/world", labelKey: "world", sectionKey: "worldnews" },
  { value: "Political", path: "/politics", labelKey: "politics", sectionKey: "politicalnews" },
  { value: "Business", path: "/business", labelKey: "business", sectionKey: "businessnews" },
  { value: "Health", path: "/health", labelKey: "health", sectionKey: "healthnews" },
  { value: "Sports", path: "/sports", labelKey: "sports", sectionKey: "sportsnews" },
  { value: "Film", path: "/film", labelKey: "film", sectionKey: "filmnews" },
  { value: "Others", path: "/others", labelKey: "others", sectionKey: "othernews" },
];

// Older names some news was saved under (Telugu labels from the add-news form,
// or older spellings). Category pages also query these so nothing goes missing.
export const CATEGORY_ALIASES = {
  Hyderabad: ["హైదరాబాద్"],
  Telangana: ["తెలంగాణ", "telangana"],
  India: ["భారతదేశం"],
  World: ["ప్రపంచం"],
  Political: ["రాజకీయ"],
  Business: ["బిజినెస్"],
  Health: ["హెల్త్‌", "హెల్త్"],
  Sports: ["క్రీడలు"],
  Film: ["సినిమా"],
  Others: ["ఇతరులు", "others"],
  ISRO: ["Spadex", "ఇస్రో", "ఇస్రో "],
};

// Extra categories offered when adding news (not in the main menu).
export const EXTRA_CATEGORIES = [
  { value: "ISRO", path: "/spadex", labelKey: "spadex" },
];

// Telangana districts. `value` is the stored category and the page path.
export const DISTRICTS = [
  { key: "adilabad", value: "Adilabad" },
  { key: "bhadradri", value: "Bhadradri Kothagudem" },
  { key: "hanumakonda", value: "Hanumakonda" },
  { key: "hyderabad", value: "Hyderabad" },
  { key: "jagitial", value: "Jagitial" },
  { key: "jangoan", value: "Jangoan", aliases: ["Janagam"] },
  { key: "bupalpally", value: "Jayashankar Bhupalpally" },
  { key: "gadwal", value: "Jogulamba Gadwal" },
  { key: "kamareddy", value: "Kamareddy" },
  { key: "karimnagar", value: "Karimnagar" },
  { key: "khammam", value: "Khammam" },
  { key: "bheem", value: "Komaram Bheem Asifabad" },
  { key: "mahabubabad", value: "Mahabubabad" },
  { key: "mahabubnagar", value: "Mahabubnagar" },
  { key: "mancherial", value: "Mancherial" },
  { key: "medak", value: "Medak" },
  { key: "malkajgiri", value: "Medchal Malkajgiri" },
  { key: "mulugu", value: "Mulugu" },
  { key: "nagarkurnool", value: "Nagarkurnool" },
  { key: "nalgonda", value: "Nalgonda" },
  { key: "narayanpet", value: "Narayanpet" },
  { key: "nirmal", value: "Nirmal" },
  { key: "nizamabad", value: "Nizamabad" },
  { key: "peddapalli", value: "Peddapalli" },
  { key: "sircilla", value: "Rajanna Sircilla" },
  { key: "rangareddy", value: "Rangareddy" },
  { key: "sangareddy", value: "Sangareddy" },
  { key: "siddipet", value: "Siddipet" },
  { key: "suryapet", value: "Suryapet" },
  { key: "vikarabad", value: "Vikarabad" },
  { key: "wanaparthy", value: "Wanaparthy" },
  { key: "warangal", value: "Warangal" },
  { key: "yadadri", value: "Yadadri Bhuvanagiri" },
];

export function districtByValue(value) {
  const v = String(value || "").trim().toLowerCase();
  return DISTRICTS.find((d) => d.value.toLowerCase() === v || d.aliases?.some((a) => a.toLowerCase() === v));
}

/** Every stored category name that belongs to `value` (itself plus aliases). */
export function categoryNames(value) {
  const district = districtByValue(value);
  if (district) return [district.value, ...(district.aliases || [])];
  return [value, ...(CATEGORY_ALIASES[value] || [])];
}

export function newsHref(news, language) {
  return { pathname: `/news/${news.newsId}`, query: { language } };
}

export function headline(news, language) {
  return (language === "te" ? news?.headlineTe || news?.headlineEn : news?.headlineEn || news?.headlineTe) || "";
}

export function summary(news, language, max = 180) {
  const html = language === "te" ? news?.newsTe || news?.newsEn : news?.newsEn || news?.newsTe;
  const text = String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
}

export function formatTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function timeAgo(value, language = "en") {
  if (!value) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  const te = language === "te";
  if (minutes < 1) return te ? "ఇప్పుడే" : "Just now";
  if (minutes < 60) return te ? `${minutes} ని. క్రితం` : `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return te ? `${hours} గం. క్రితం` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return te ? `${days} రోజుల క్రితం` : `${days}d ago`;
  return formatDate(value);
}

export function sortNewest(list) {
  return [...(list || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
