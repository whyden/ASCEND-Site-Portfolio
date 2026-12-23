"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Chevron } from "@/components/brand/Logo";
import { Ascent } from "./Ascent";
import { faq } from "@/data/content";
import { refreshScroll } from "@/lib/scroll";

export function Faq({ model }: { model: string }) {
  // All questions start closed.
  const [open, setOpen] = useState(-1);
  const baseId = useId();
  const lightRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hasToggled = useRef(false);
  const lastScrollH = useRef(0);

  useEffect(() => {
    const light = lightRef.current;
    if (!light) return;
    const observer = new IntersectionObserver(([entry]) => {
      light.classList.toggle("in-view", entry.isIntersecting);
    });
    observer.observe(light);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const syncHeights = () => {
      for (let i = 0; i < panelRefs.current.length; i++) {
        const panel = panelRefs.current[i];
        if (!panel) continue;
        panel.style.height = i === open ? `${panel.scrollHeight}px` : "0px";
      }
    };
    syncHeights();
    window.addEventListener("resize", syncHeights, { passive: true });
    return () => window.removeEventListener("resize", syncHeights);
  }, [open]);

  useEffect(() => {
    if (open === -1 && !hasToggled.current) {
      lastScrollH.current = document.documentElement.scrollHeight;
      return;
    }
    hasToggled.current = true;
    const timer = window.setTimeout(() => {
      const nextH = document.documentElement.scrollHeight;
      if (Math.abs(nextH - lastScrollH.current) >= 1) {
        lastScrollH.current = nextH;
        refreshScroll();
        window.dispatchEvent(new Event("ascend:layout-shift"));
      }
    }, 420);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <section id="faq" className="questions tone-fog">
      <Ascent model={model} />
      <div className="journey-wrap studio-stage">
        <div ref={lightRef} className="studio-light" aria-hidden="true">
          {[0, 1].map((side) => (
            <svg key={side} viewBox="0 0 960 500" preserveAspectRatio="none">
              {Array.from({ length: 18 }, (_, i) => (
                <path
                  key={i}
                  d={`M-20 ${70 + i * 11} C 290 ${-80 + i * 24} 410 ${545 - i * 10} 990 ${264 + i * 11}`}
                />
              ))}
            </svg>
          ))}
        </div>
        <div className="studio-copy">
          <div className="faq-heading">
            <h2 className="journey-title">{faq.title}</h2>
            <p className="faq-intro">{faq.intro}</p>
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
                  <div
                    id={panelId}
                    ref={(el) => { panelRefs.current[index] = el; }}
                    className="faq-a"
                    inert={!isOpen}
                  >
                    <div>
                      <p>{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
