import Image from "next/image";
import Logo from "../public/Logo.png";

// Centered card used by the login, sign-up and password pages.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="relative flex min-h-[calc(100vh-var(--header-h))] items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-brand-300/30 blur-3xl" />
      <div className="card relative w-full max-w-md animate-fade-up p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image src={Logo} alt="Q News" width={56} height={56} className="h-14 w-14 rounded-2xl shadow-sm ring-1 ring-ink-line" />
          <h1 className="headline mt-4 text-2xl !font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
