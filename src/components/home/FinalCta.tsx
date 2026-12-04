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
        <div className="portfolio-contact glass-dark">
          <p className="t-small soft">Telegram</p>
          <a className="btn" href={site.telegramUrl} target="_blank" rel="noopener noreferrer">
            <span>@{site.telegram}</span>
            <ArrowUpRight className="btn-arrow" aria-hidden="true" />
          </a>
          <p className="portfolio-contact-note">Ссылка откроет Telegram. Переписка ведётся в этом сервисе.</p>
        </div>
      </div>
    </section>
  );
}
