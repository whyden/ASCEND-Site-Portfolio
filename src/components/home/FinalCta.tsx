import { ArrowUpRight } from "@/components/brand/Logo";
import { RevealWords } from "@/components/fx/Reveal";
import { finalCta } from "@/data/content";
import { site } from "@/config/site";

export function FinalCta() {
  return (
    <section id="contact" className="final tone-dark sheet">
      <div className="wrap final-grid">
        <div className="final-text">
          <RevealWords as="h2" className="t-section" text={finalCta.title} />
          <p className="final-sub">{finalCta.text}</p>
        </div>
        <div className="contact-destination">
          <a className="contact-button" href={site.telegramUrl} target="_blank" rel="noopener noreferrer">
            <span>Telegram</span>
            <ArrowUpRight className="contact-button-arrow" aria-hidden="true" />
          </a>
          <p className="portfolio-contact-note">Откроется Telegram. Переписка ведётся в этом сервисе.</p>
        </div>
      </div>
    </section>
  );
}
