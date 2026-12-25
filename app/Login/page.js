"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useLanguage } from "../../context/languagecontext";
import { useRouter } from "next/navigation";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import AuthShell from "@/components/AuthShell";

const Page = () => {
  const { translations } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false); 
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/auth/signin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
           "Accept": "application/json"
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
        localStorage.setItem("email", data.user.email);
        localStorage.setItem("role", data.user.role); 
        localStorage.setItem("firstName", data.user.firstName);
        localStorage.setItem("lastName", data.user.lastName);
        router.push("/");
        window.location.href = "/";
      } else {
        if (response.status === 401) {
            setError("Incorrect username or password");
          } else {
            setError(data.message || "An error occurred");
          }
      }
    } catch (error) {
      setError("Network error, please try again");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title={translations.logIn}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="label-q" htmlFor="email">{translations.emailAddress}</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={translations.enterEmail}
            className="input-q"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="label-q" htmlFor="password">{translations.password}</label>
            <Link href="/password" className="mb-1.5 text-xs font-semibold text-brand-700 hover:underline">
              {translations.forgotPassword}
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={translations.password}
              className="input-q pr-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isSubmitting}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink"
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>
        </div>

        {error && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{error}</div>}

        <label className="flex items-start gap-2 text-xs text-ink-muted">
          <input type="checkbox" required disabled={isSubmitting} className="mt-0.5 accent-brand-600" />
          <span>{translations.acceptTerms}</span>
        </label>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3 text-base">
          {isSubmitting ? "Logging in..." : translations.logIn}
        </button>

        <p className="text-center text-sm text-ink-muted">
          {translations.noAccount}{" "}
          <Link href="/signUp" className="font-semibold text-brand-700 hover:underline">{translations.signUp}</Link>
        </p>
      </form>
    </AuthShell>
  );
};

export default Page;
