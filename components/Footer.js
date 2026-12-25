"use client";
import Image from "next/image";
import Link from "next/link";
import { FaFacebookF, FaInstagram, FaXTwitter, FaYoutube } from "react-icons/fa6";
import Logo from "../public/Logo.png";
import { useLanguage } from "@/context/languagecontext";
import { CATEGORIES } from "@/lib/site";

const SOCIAL = [
  { href: "https://www.instagram.com/qgroupmedia7200/", label: "Instagram", Icon: FaInstagram },
  { href: "https://x.com/QGroupMedia", label: "X", Icon: FaXTwitter },
  { href: "https://www.youtube.com/@TeenmaarMallannaOfficial", label: "YouTube", Icon: FaYoutube },
  { href: "https://www.facebook.com/QNewsMallanna", label: "Facebook", Icon: FaFacebookF },
];

export default function Footer() {
  const { translations: t, language } = useLanguage();
  const te = language === "te";
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-ink text-white/80">
      <div className="h-1 bg-gradient-to-r from-brand-400 via-brand-600 to-brand-800" />
      <div className="container-q grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <Image src={Logo} alt="Q News" width={48} height={48} className="h-12 w-12 rounded-xl bg-white p-0.5" />
            <div>
              <p className="font-display text-xl font-extrabold text-white">
                Q <span className="text-brand-400">NEWS</span>
              </p>
              <p className="text-xs text-white/60">{te ? "ప్రజల గొంతుక" : "Voice of People"}</p>
            </div>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">
            {te
              ? "తెలంగాణ, భారతదేశం మరియు ప్రపంచం నుండి తాజా వార్తలు — తెలుగు మరియు ఇంగ్లీష్‌లో."
              : "The latest from Telangana, India and the world — in Telugu and English."}
          </p>
          <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-white/50">{t.followus}</p>
          <div className="mt-3 flex gap-2">
            {SOCIAL.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:-translate-y-0.5 hover:bg-brand-600"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{te ? "విభాగాలు" : "Sections"}</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c.path}>
                <Link href={c.path} className="transition hover:text-brand-300">
                  {t[c.labelKey]}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/e-paper" className="transition hover:text-brand-300">
                {t.epaper}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{te ? "సంస్థ" : "Company"}</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/advertise" className="transition hover:text-brand-300">{t.advertise}</Link></li>
            <li><Link href="/terms" className="transition hover:text-brand-300">{t.termsNconditions}</Link></li>
            <li><Link href="/privacy" className="transition hover:text-brand-300">{t.privacy}</Link></li>
            <li><Link href="/help" className="transition hover:text-brand-300">{t.helpNsupport}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-q flex flex-col gap-2 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Q Group Media. All Rights Reserved.</p>
          <p>
            Built by{" "}
            <a href="https://www.nandak.co" target="_blank" rel="noopener noreferrer" className="text-white/70 hover:text-brand-300">
              Nandak Innovations Private Limited
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
