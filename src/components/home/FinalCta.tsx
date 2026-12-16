import { CopyContact } from "./CopyContact";
import { DynamicBackground } from "./DynamicBackground";
import { ArrowUpRight } from "@/components/brand/Logo";
import { RevealWords } from "@/components/fx/Reveal";
import { Footer } from "@/components/layout/Footer";
import { finalCta } from "@/data/content";
import { site } from "@/config/site";
import { Silver } from "./Silver";

export function FinalCta({ model }: { model: string }) {
  return (
    <section id="contact" className="contact-anchor">
      <div className="destination">
        <DynamicBackground scene="contact" />
        <div className="journey-wrap wrap">
          <Silver model={model} />
          <div className="final-text">
            <RevealWords as="h2" className="journey-title" text={finalCta.title} />
            <p className="final-sub">{finalCta.text}</p>
          </div>
          <div className="contact-destination">
            <a className="contact-button" href={site.telegramUrl} target="_blank" rel="noopener noreferrer">
              <span>Написать в Telegram</span>
              <ArrowUpRight className="contact-button-arrow" aria-hidden="true" />
            </a>
            <CopyContact handle={site.telegram} />
            <p className="portfolio-contact-note">Откроется Telegram. Переписка ведётся в этом сервисе.</p>
          </div>
        </div>
        <Footer integrated />
      </div>
    </section>
  );
}
