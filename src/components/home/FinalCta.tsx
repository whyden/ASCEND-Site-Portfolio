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
          <a className="portfolio-contact glass-dark" href={site.telegramUrl} target="_blank" rel="noopener noreferrer">
            <span className="contact-channel">
              <span>Telegram</span>
              <ArrowUpRight aria-hidden="true" />
            </span>
            <span className="contact-handle">@{site.telegram}</span>
            <span className="contact-action">Написать сообщение</span>
          </a>
          <p className="portfolio-contact-note">Откроется Telegram. Переписка ведётся в этом сервисе.</p>
        </div>
      </div>
    </section>
  );
}
