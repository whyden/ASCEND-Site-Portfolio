"use client";

import { DynamicBackground } from "./DynamicBackground";
import { useCallback, useState } from "react";
import { ArrowUpRight } from "@/components/brand/Logo";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { CaseCover } from "@/components/cases/CaseCover";
import { CaseDialog } from "@/components/cases/CaseDialog";
import { cases, type CaseStudy } from "@/data/cases";
import { Arrows, useReel } from "./Reel";
import { useGalleryFlight } from "./useGalleryFlight";

const HOME_SLUGS = ["404-upk", "taranova-permanent", "almari"] as const;
const selection = HOME_SLUGS.map((slug) => cases.find((item) => item.slug === slug)).filter(
  (item): item is CaseStudy => Boolean(item),
);

export function CasesPreview() {
  const {ref,active,go} = useReel(selection.length,true);
  useGalleryFlight(ref);
  const [opened,setOpened] = useState<{item: CaseStudy; from: DOMRect} | null>(null);
  const close = useCallback(()=>setOpened(null),[]);
  const item = selection[active];
  return (
    <section id="cases" className="reel exhibition" ref={ref}>
      <div className="reel-stage">
        <DynamicBackground scene="gallery" />
        <div className="journey-wrap exhibition-head">
          <h2 className="journey-title">Портфолио и кейсы</h2>
          <TransitionLink href="/cases" className="journey-link">Все кейсы <ArrowUpRight /></TransitionLink>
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
          <div aria-live="polite" key={item.slug}>
            <div className="exhibit-foot-title">
              <h3>{item.brand}</h3>
              {item.badge ? <span className="exhibit-foot-badge">{item.badge}</span> : null}
            </div>
            <div className="exhibit-foot-links">
              <a href={item.url} className="journey-link" target="_blank" rel="noreferrer">Перейти на сайт <ArrowUpRight/></a>
              {item.urlNote ? <span className="exhibit-url-note" title={item.urlNote}>(сайт временно не работает)</span> : null}
              {item.repoUrl ? (
                <a href={item.repoUrl} className="journey-link exhibit-repo-link" target="_blank" rel="noreferrer">GitHub <ArrowUpRight/></a>
              ) : null}
            </div>
          </div>
          <Arrows label="Проекты" active={active} count={selection.length} go={go}/>
        </div>
      </div>
      <CaseDialog item={opened?.item ?? null} from={opened?.from ?? null} onClose={close}/>
    </section>
  );
}
