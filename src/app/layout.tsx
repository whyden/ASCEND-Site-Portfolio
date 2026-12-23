import type { Metadata, Viewport } from "next";
import { Jost, Manrope, Playfair_Display } from "next/font/google";
import "lenis/dist/lenis.css";
import { IntroGate } from "@/components/fx/IntroGate";
import { PageCurtain } from "@/components/fx/PageCurtain";
import { SmoothScroll } from "@/components/fx/SmoothScroll";
import { ScrollRail } from "@/components/fx/ScrollRail";
import { LegacyPrivacyCleanup } from "@/components/layout/LegacyPrivacyCleanup";
import { StandaloneFooter } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { basePath, site } from "@/config/site";
import { EFFECTS_BOOTSTRAP } from "@/lib/effects";
import { AdaptiveEffects } from "@/components/fx/AdaptiveEffects";
import "./globals.css";

const jost = Jost({
  subsets: ["latin", "cyrillic"],
  weight: ["300", "400", "500"],
  variable: "--font-jost",
  display: "swap",
});

// The lettering of the covers of the beauty cases. Not preloaded: the browser takes it only where it is used.
const playfair = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  // Only the domain: Next adds the folder of the site to the addresses by itself.
  metadataBase: new URL(new URL(site.url).origin),
  title: {
    default: `${site.name}: сайты на Next.js, калькуляторы и AI Telegram-боты`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: site.name,
    title: `${site.name}: сайты и автоматизация для бизнеса`,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

// Runs before first paint and decides whether the intro plays: only on the main page,
// without persistent browser storage, respecting reduced motion. The timer is a safety net if scripts fail.
const INTRO_SCRIPT = `(function(){var d=document.documentElement,s="done";try{var p=location.pathname,isHome=p==="${basePath}/"||p==="${basePath}",nav=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0],isReload=!!(nav&&nav.type==="reload"),toHero=isHome&&(isReload||location.hash==="#hero");if(toHero){window.__ascendStartHero=true;if("scrollRestoration"in history)history.scrollRestoration="manual";if(location.hash)history.replaceState(history.state,"","${basePath}/")}else if(isHome&&!location.hash&&d.dataset.effects==="full"){s="play"}}catch(e){}window.__ascendIntro=s;d.setAttribute("data-intro",s);if(s==="play")setTimeout(function(){if(window.__ascendIntro==="play"){window.__ascendIntro="done";d.setAttribute("data-intro","done");window.dispatchEvent(new Event("ascend:intro-done"))}},8500)})()`;

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.name,
      alternateName: site.shortName,
      url: site.url,
      logo: `${site.url}/brand/ascend-avatar.svg`,
      sameAs: [site.telegramUrl],
      description: site.descriptor,
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: "ru-RU",
      publisher: { "@id": `${site.url}/#organization` },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html data-effects="lite" lang="ru" className={`${jost.variable} ${manrope.variable} ${playfair.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EFFECTS_BOOTSTRAP + INTRO_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        <noscript>
          <style>{`.rv{opacity:1!important;transform:none!important}.w>span{transform:none!important}`}</style>
        </noscript>
      </head>
      <body>
        <AdaptiveEffects />
        <IntroGate />
        <SmoothScroll />
        <ScrollRail />
        <Header />
        {children}
        <StandaloneFooter />
        <PageCurtain />
        <LegacyPrivacyCleanup />
      </body>
    </html>
  );
}
