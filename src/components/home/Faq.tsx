"use client";

import { useId, useState } from "react";
import { ArrowUpRight, Chevron } from "@/components/brand/Logo";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { RevealWords } from "@/components/fx/Reveal";
import { Smoke } from "@/components/fx/Smoke";
import { faq } from "@/data/content";

export function Faq() {
  // All questions start closed.
  const [open, setOpen] = useState(-1);
  const baseId = useId();

  return (
    <section id="faq" className="section tone-fog sheet has-light-bg">
      <Smoke palette="light" logo={false} className="smoke-sticky" />
      <div className="wrap faq-grid">
        <div className="faq-heading">
          <RevealWords className="faq-title" text={faq.title} />
          <p className="faq-intro">{faq.intro}</p>
          <TransitionLink className="faq-cases" href="/cases">
            <span>Смотреть кейсы</span>
            <ArrowUpRight aria-hidden="true" />
          </TransitionLink>
        </div>
        <div className="faq">
          {faq.items.map((item, index) => {
            const isOpen = open === index;
            const panelId = `${baseId}-${index}`;
            return (
              <div key={item.q} className={`faq-item ${isOpen ? "is-open" : ""}`}>
                <h3>
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? -1 : index)}
                  >
                    <span>{item.q}</span>
                    <Chevron className="faq-arrow" aria-hidden="true" />
                  </button>
                </h3>
                <div id={panelId} className="faq-a" inert={!isOpen}>
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
