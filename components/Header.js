"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiChevronDown, FiFileText, FiGlobe, FiLogOut, FiMenu, FiSettings, FiUser, FiX } from "react-icons/fi";
import Logo from "../public/Logo.png";
import { useLanguage } from "../context/languagecontext";
import { CATEGORIES, DISTRICTS } from "@/lib/site";

// Closes a popover when clicking outside it or pressing Escape.
function useDismiss(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return ref;
}

function Popover({ label, icon, children, align = "right", buttonClass = "btn-ghost" }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, setOpen);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className={buttonClass}>
        {icon}
        {label}
        <FiChevronDown className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className={`absolute top-full z-50 mt-2 min-w-[220px] origin-top animate-fade-up rounded-2xl bg-white p-2 shadow-lift ring-1 ring-ink-line ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const MenuLink = ({ href, children }) => (
  <Link href={href} className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-brand-50 hover:text-brand-700">
    {children}
  </Link>
);
const MenuTitle = ({ children }) => (
  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{children}</p>
);

const Header = () => {
  const { translations: t, toggleLanguage, language } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [districtsOpen, setDistrictsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const districtsRef = useDismiss(districtsOpen, setDistrictsOpen);
  const isAdminLike = ["Admin", "SuperAdmin"].includes(userRole);
  const canAddContent = ["Employee", "Admin", "SuperAdmin"].includes(userRole);
  const te = language === "te";

  useEffect(() => {
    // The role comes from the server (database), not from localStorage.
    const fetchMe = async () => {
      if (!localStorage.getItem("token")) return;
      try {
        const response = await fetch("/api/auth/me");
        if (!response.ok) return;
        const { user } = await response.json();
        if (user?.role) setUserRole(user.role);
      } catch (error) {
        console.log("Unable to load the signed-in user", error);
      }
    };
    fetchMe();

    const sync = () => setIsLoggedIn(!!localStorage.getItem("token"));
    sync();
    window.addEventListener("storage", sync);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Close menus on navigation.
  useEffect(() => {
    setDrawer(false);
    setDistrictsOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer]);

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("role");
    setIsLoggedIn(false);
    setUserRole("");
    router.push("/");
  };

  const navItems = [{ path: "/", label: t.home }, ...CATEGORIES.map((c) => ({ path: c.path, label: t[c.labelKey] }))];
  const isActive = (path) => (path === "/" ? pathname === "/" : pathname?.startsWith(path));
  const districtActive = pathname?.startsWith("/districts");

  const newsroom = (
    <>
      {canAddContent && (
        <>
          <MenuTitle>{t.add}</MenuTitle>
          <MenuLink href="/add-news">{t.addnews}</MenuLink>
          <MenuLink href="/add-video">{t.addVideo}</MenuLink>
          <MenuLink href="/add-paper">{t.addPaper}</MenuLink>
          <MenuLink href="/add-greetings">{t.addGreeting || "Add Greeting"}</MenuLink>
        </>
      )}
      {isAdminLike && (
        <>
          <div className="my-1 h-px bg-ink-line" />
          <MenuTitle>{t.approve}</MenuTitle>
          <MenuLink href="/approve-news">{t.approvenews}</MenuLink>
          <MenuLink href="/approve-video">{t.approveVideo}</MenuLink>
          <div className="my-1 h-px bg-ink-line" />
          <MenuTitle>{te ? "నిర్వహణ" : "Manage"}</MenuTitle>
          <MenuLink href="/all-news">{t.allnews}</MenuLink>
          <MenuLink href="/manage-staff">{t.managestaff}</MenuLink>
          <MenuLink href="/register-users">{t.registeremployee}</MenuLink>
          <MenuLink href="/manage-employee">{t.manageemployees}</MenuLink>
          <MenuLink href="/manage-users">{t.manageusers}</MenuLink>
        </>
      )}
    </>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b border-ink-line/60 bg-white/85 backdrop-blur-xl transition-shadow duration-300 supports-[backdrop-filter]:bg-white/75 ${
        scrolled ? "shadow-header" : ""
      }`}
    >
      {/* Brand stripe */}
      <div className="h-1 bg-gradient-to-r from-brand-400 via-brand-600 to-brand-800" />

      <div className="container-q flex h-[58px] items-center gap-3 lg:h-[66px]">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Q News home">
          <Image src={Logo} alt="Q News" width={44} height={44} priority className="h-10 w-10 rounded-xl shadow-sm ring-1 ring-ink-line lg:h-11 lg:w-11" />
          <div className="hidden leading-tight sm:block">
            <p className="font-display text-lg font-extrabold tracking-tight text-ink">
              Q <span className="text-brand-600">NEWS</span>
            </p>
            <p className="text-[11px] font-medium text-ink-muted">{te ? "ప్రజల గొంతుక" : "Voice of People"}</p>
          </div>
        </Link>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={toggleLanguage} className="btn-outline px-3 py-1.5 text-xs sm:text-sm" title={t.switchTo}>
            <FiGlobe className="text-brand-600" />
            <span>{te ? "English" : "తెలుగు"}</span>
          </button>
          <Link href="/e-paper" className="btn-primary hidden px-3.5 py-1.5 sm:inline-flex">
            <FiFileText />
            {t.epaper}
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {isLoggedIn && canAddContent && (
              <Popover label={te ? "న్యూస్‌రూమ్" : "Newsroom"} buttonClass="btn-ghost">
                {newsroom}
              </Popover>
            )}
            {isLoggedIn ? (
              <Popover
                label=""
                icon={
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <FiUser />
                  </span>
                }
                buttonClass="btn-ghost px-1.5"
              >
                {userRole && <MenuTitle>{userRole}</MenuTitle>}
                <MenuLink href="/settings">
                  <span className="flex items-center gap-2">
                    <FiSettings /> {t.settings}
                  </span>
                </MenuLink>
                <button onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">
                  <FiLogOut /> {t.signout}
                </button>
              </Popover>
            ) : (
              <>
                <Link href="/Login" className="btn-ghost">{t.login}</Link>
                <Link href="/signUp" className="btn-outline">{t.register}</Link>
              </>
            )}
          </div>

          <button type="button" onClick={() => setDrawer(true)} className="btn-ghost p-2 lg:hidden" aria-label="Open menu">
            <FiMenu className="text-xl" />
          </button>
        </div>
      </div>

      {/* Section navigation */}
      <nav className="border-t border-ink-line/60">
        <div className="container-q flex h-12 items-center gap-1 lg:h-[54px]">
          <div className="-mx-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1 scrollbar-hide [mask-image:linear-gradient(to_right,black_88%,transparent)] lg:[mask-image:none]">
            {navItems.map((item) => (
              <Link
                key={item.path}
                href={item.path}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                  isActive(item.path) ? "bg-brand-600 text-white shadow-sm" : "text-ink-soft hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div ref={districtsRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setDistrictsOpen((v) => !v)}
              aria-expanded={districtsOpen}
              className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                districtActive || districtsOpen ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200" : "text-ink-soft hover:bg-brand-50"
              }`}
            >
              {t.districts}
              <FiChevronDown className={`transition-transform ${districtsOpen ? "rotate-180" : ""}`} />
            </button>
            {districtsOpen && (
              <div className="fixed inset-x-3 top-[calc(var(--header-h)+4px)] z-50 max-h-[70vh] animate-fade-up overflow-y-auto rounded-2xl bg-white p-3 shadow-lift ring-1 ring-ink-line sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[560px]">
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                  {DISTRICTS.map((d) => (
                    <Link
                      key={d.key}
                      href={`/districts/${encodeURIComponent(d.value)}`}
                      className="rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-brand-50 hover:text-brand-700"
                    >
                      {t[d.key] || d.value}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[86%] max-w-sm animate-fade-up flex-col overflow-y-auto bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-ink-line p-4">
              <p className="font-display text-lg font-extrabold">
                Q <span className="text-brand-600">NEWS</span>
              </p>
              <button onClick={() => setDrawer(false)} className="btn-ghost p-2" aria-label="Close menu">
                <FiX className="text-xl" />
              </button>
            </div>
            <div className="space-y-1 p-3">
              <Link href="/e-paper" className="btn-primary mb-2 w-full">
                <FiFileText /> {t.epaper}
              </Link>
              {isLoggedIn ? (
                <>
                  {canAddContent && newsroom}
                  <div className="my-1 h-px bg-ink-line" />
                  <MenuLink href="/settings">{t.settings}</MenuLink>
                  <button onClick={handleSignOut} className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">
                    {t.signout}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/Login" className="btn-outline">{t.login}</Link>
                  <Link href="/signUp" className="btn-outline">{t.register}</Link>
                </div>
              )}
              <div className="my-2 h-px bg-ink-line" />
              <MenuTitle>{te ? "విభాగాలు" : "Sections"}</MenuTitle>
              <div className="grid grid-cols-2 gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold ${isActive(item.path) ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-brand-50"}`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
