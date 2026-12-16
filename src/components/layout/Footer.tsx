"use client";

import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/brand/Logo";
import { Reveal } from "@/components/fx/Reveal";
import { site, withBase } from "@/config/site";

// The home page includes the footer in the final scroll scene.
export function StandaloneFooter() {
  return usePathname() === "/" ? null : <Footer />;
}

export function Footer({ integrated = false }: { integrated?: boolean }) {
  return (
    <footer className={integrated ? "footer tone-dark" : "footer tone-dark sheet"}>
      <div className="wrap footer-top">
        <p className="footer-descriptor">{site.descriptor}</p>
        <div className="footer-contacts">
          <p>
            Telegram:{" "}
            <a href={site.telegramUrl} target="_blank" rel="noreferrer">
              @{site.telegram}
            </a>
          </p>
          <p>{site.hours}</p>
        </div>
      </div>
      <Reveal className="wrap footer-word">
        <Wordmark aria-label={site.shortName} role="img" />
      </Reveal>
      <div className="wrap footer-bottom">
        <p>© 2026 {site.name}</p>
        <nav className="footer-legal" aria-label="Правовая информация">
          <a href={withBase("/privacy/")}>Как работает сайт</a>
          <a href={withBase("/legal/")}>О проекте</a>
        </nav>
      </div>
    </footer>
  );
}
