import Script from "next/script"; // Import next/script
import "./globals.css";
import { LanguageProvider } from "@/context/languagecontext";
import Header from "@/components/Header";
import AuthBridge from "@/components/AuthBridge";
import Footer from "@/components/Footer";
import FontWrapper from "@/components/Fontwrapper";
import { fontVariables } from "@/lib/fonts";

export const metadata = {
  title: "Q News",
  description: "Voice of People",
};

export const viewport = {
  themeColor: "#e5520b",
};

export default function RootLayout({ children }) {
  return (
    <html lang="te" data-lang="te" className={fontVariables} suppressHydrationWarning>
      <head></head>
      <body>
        {/* Analytics and ads load after the page has loaded, so they never delay the news. */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-REH7Y6Y3XH"
          strategy="lazyOnload"
        />

        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5147970592590624"
          crossorigin="anonymous"
          strategy="lazyOnload"
        />

        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-REH7Y6Y3XH');
            `,
          }}
        />

        {/* Clicky Analytics Script */}
        <Script
          async
          data-id="101474780"
          src="https://static.getclicky.com/js"
          strategy="lazyOnload"
        />

        <AuthBridge />
        <LanguageProvider>
          <FontWrapper>
            <Header />

            <main className="flex-1 pt-[var(--header-h)]">{children}</main>

            <Footer />
          </FontWrapper>
        </LanguageProvider>
      </body>
    </html>
  );
}
