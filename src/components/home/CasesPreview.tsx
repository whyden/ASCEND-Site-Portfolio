"use client";

import { DynamicBackground } from "./DynamicBackground";
import { useCallback, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "@/components/brand/Logo";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { CaseCover } from "@/components/cases/CaseCover";
import { CaseDialog } from "@/components/cases/CaseDialog";
import { cases, type CaseStudy } from "@/data/cases";
import { useReel } from "./Reel";
import { useGalleryFlight } from "./useGalleryFlight";

const HOME_SLUGS = ["404-upk", "taranova-permanent", "tochka-gladkosti"] as const;
const selection = HOME_SLUGS.map((slug) => cases.find((item) => item.slug === slug)).filter(
  (item): item is CaseStudy => Boolean(item),
);

export function CasesPreview() {
  const {ref,active,go} = useReel(selection.length,true);
  useGalleryFlight(ref);
  const [opened,setOpened] = useState<{item: CaseStudy; from: DOMRect} | null>(null);
  const close = useCallback(()=>setOpened(null),[]);
  return (
    <section id="cases" className="reel exhibition" ref={ref}>
      <div className="reel-stage">
        <DynamicBackground scene="gallery" />
        <div className="journey-wrap exhibition-head">
          <h2 className="journey-title">Портфолио и кейсы</h2>
          <TransitionLink href="/cases" className="exhibition-all-btn">
            <span>Посмотреть все кейсы</span>
            <span className="exhibition-all-count">{cases.length}</span>
            <ArrowUpRight />
          </TransitionLink>
        </div>
        <div className="exhibits">
          {selection.map((work,i) => (
            <button type="button" data-slide={i} key={work.slug} aria-label={(active===i?"Открыть кейс ":"Показать ")+work.brand}
              tabIndex={active===i?0:-1} className={`${active===i?"current":i<active?"before":"after"}${work.featured?" is-featured":""}`}
              onClick={event => {
                if (active!==i) go(i);
                else setOpened({item:work,from:event.currentTarget.getBoundingClientRect()});
              }}>
              <span className="exhibit-cover">
                <CaseCover item={work} />
              </span>
              {work.featured && work.badge ? <span className="exhibit-badge" aria-hidden="true">{work.badge}</span> : null}
              <span className="glass" aria-hidden="true" />
              <span className="open-work"><ArrowUpRight /></span>
            </button>
          ))}
        </div>
        <div className="journey-wrap exhibition-foot">
          <div className="exhibit-meta-stack" aria-live="polite">
            {selection.map((work, i) => (
              <div
                key={work.slug}
                className={`exhibit-meta${i === active ? " is-current" : ""}`}
                inert={i !== active}
              >
                <div className="exhibit-foot-title">
                  <h3>{work.brand}</h3>
                  {work.badge ? <span className="exhibit-foot-badge">{work.badge}</span> : null}
                </div>
                <div className="exhibit-foot-links">
                  <a href={work.url} className="journey-link" target="_blank" rel="noreferrer">
                    Перейти на сайт <ArrowUpRight />
                  </a>
                  {work.urlNote ? (
                    <span className="exhibit-url-note" title={work.urlNote}>
                      (сайт временно не работает)
                    </span>
                  ) : null}
                  {work.repoUrl ? (
                    <a href={work.repoUrl} className="journey-link exhibit-repo-link" target="_blank" rel="noreferrer">
                      GitHub <ArrowUpRight />
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          <label className="case-progress" style={{ "--selected": active / Math.max(1, selection.length - 1) } as CSSProperties}>
            <span className={`case-bound${active === 0 ? " is-active" : ""}`} aria-hidden="true">01</span>
            <span className="case-track">
              <span className="case-stops" aria-hidden="true">
                {selection.map((work, i) => (
                  <i key={work.slug} className={i <= active ? "is-passed" : undefined} />
                ))}
              </span>
              <span className="case-fill" aria-hidden="true" />
              <span className="case-cursor" aria-hidden="true" />
              <input type="range" min={1} max={selection.length} value={active + 1}
                aria-label="Выбрать проект"
                aria-valuetext={`${active + 1} из ${selection.length} — ${selection[active].brand}`}
                onChange={event => go(event.currentTarget.valueAsNumber - 1)} />
            </span>
            <span className={`case-bound${active === selection.length - 1 ? " is-active" : ""}`} aria-hidden="true">{String(selection.length).padStart(2, "0")}</span>
          </label>
        </div>
      </div>
      <CaseDialog item={opened?.item ?? null} from={opened?.from ?? null} onClose={close}/>
    </section>
  );
}
