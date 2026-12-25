"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useLanguage } from "../../context/languagecontext";
import { useRouter } from "next/navigation";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import AuthShell from "@/components/AuthShell";

const SignUpPage = () => {
  const { translations } = useLanguage();
  const router = useRouter(); 

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState(""); 
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+91 "); 
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false); 
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); 
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userRole = "User"; 

  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
  
  
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setIsSubmitting(false);
      return;
    }
  

    const passwordRegex =
      /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
    if (!passwordRegex.test(password)) {
      setError(
        "Password must be at least 8 characters, including uppercase, lowercase, a number, and a special character."
      );
      setIsSubmitting(false);
      return;
    }
  
  
    const phoneNumberWithoutCountryCode = phoneNumber.replace("+91 ", "").trim();
    if (phoneNumberWithoutCountryCode.length !== 10 || isNaN(phoneNumberWithoutCountryCode)) {
      setError("Phone number must be 10 digits long.");
      setIsSubmitting(false);
      return;
    }
  

    const emailInLowerCase = email.trim().toLowerCase();
  

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: emailInLowerCase,
          password,
          firstName,
          lastName,
          phoneNumber: `+91 ${phoneNumberWithoutCountryCode}`,
          role: userRole,
        }),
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
        setError(data.message || "An error occurred");
      }
    } catch (error) {
      setError("Network error, please try again");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  

  const pwField = (id, value, setValue, show, setShow, label, auto) => (
    <div>
      <label className="label-q" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          autoComplete={auto}
          placeholder={label}
          className="input-q pr-11"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={isSubmitting}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          disabled={isSubmitting}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink"
        >
          {show ? <FaEyeSlash /> : <FaEye />}
        </button>
      </div>
    </div>
  );

  return (
    <AuthShell title={translations.createAccount || translations.signUp} subtitle={translations.enterCredentials}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-q" htmlFor="firstName">{translations.firstName}</label>
            <input id="firstName" type="text" autoComplete="given-name" placeholder={translations.enterFirstName} className="input-q" value={firstName} onChange={(e) => setFirstName(e.target.value)} disabled={isSubmitting} />
          </div>
          <div>
            <label className="label-q" htmlFor="lastName">{translations.lastName}</label>
            <input id="lastName" type="text" autoComplete="family-name" placeholder={translations.enterLastName} className="input-q" value={lastName} onChange={(e) => setLastName(e.target.value)} disabled={isSubmitting} />
          </div>
        </div>
        <div>
          <label className="label-q" htmlFor="phone">{translations.phoneNumber}</label>
          <input id="phone" type="tel" autoComplete="tel" placeholder={translations.enterPhoneNumber} className="input-q" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} disabled={isSubmitting} />
        </div>
        <div>
          <label className="label-q" htmlFor="email">{translations.emailAddress}</label>
          <input id="email" type="email" autoComplete="email" placeholder={translations.enterEmail} className="input-q" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSubmitting} />
        </div>
        {pwField("password", password, setPassword, showPassword, setShowPassword, translations.password, "new-password")}
        {pwField("confirmPassword", confirmPassword, setConfirmPassword, showConfirmPassword, setShowConfirmPassword, translations.confirmPassword, "new-password")}

        {error && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{error}</div>}

        <label className="flex items-start gap-2 text-xs text-ink-muted">
          <input type="checkbox" required disabled={isSubmitting} className="mt-0.5 accent-brand-600" />
          <span>{translations.acceptTerms}</span>
        </label>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3 text-base">
          {isSubmitting ? "Signing up..." : translations.signUp}
        </button>

        <p className="text-center text-sm text-ink-muted">
          {translations.haveAccount}{" "}
          <Link href="/Login" className="font-semibold text-brand-700 hover:underline">{translations.logIn}</Link>
        </p>
      </form>
    </AuthShell>
  );
};

export default SignUpPage;
