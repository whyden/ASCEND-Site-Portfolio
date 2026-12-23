"use client";

import Image from "next/image";
import { DynamicBackground } from "./DynamicBackground";
import { services } from "@/data/content";
import { getCase, siteHost } from "@/data/cases";
import { Chassis } from "./Chassis";
import { withBase } from "@/config/site";
import { CasePreview } from "@/components/cases/CasePreview";
import { Arrows, useReel } from "./Reel";
import { DemoBot } from "./DemoBot";
import { DemoCalc } from "./DemoCalc";

function Site() {
  const item = getCase("taranova-permanent");
  if (!item) return null;
  return (
    <>
      <div className="device-browser">
        <div><i/><i/><i/><span>{siteHost(item.url)}</span></div>
        <div className="device-shot"><CasePreview item={item} sizes="55vw" eager /></div>
        <Chassis />
      </div>
      {item.shots?.phone && <div className="device-phone">
        <Chassis keys />
        <div className="phone-display">
          <Image src={withBase(item.shots.phone)} fill alt="" sizes="(max-width: 899px) 25vw, 18vw" loading="eager" />
        </div>
      </div>}
    </>
  );
}

const staticDevices = [<Site key="site"/>,<DemoCalc key="calc"/>];

export function Services() {
  const {items} = services;
  const {ref, active, go} = useReel(items.length);
  return (
    <section id="services" className="reel solutions" ref={ref}>
      <div className="reel-stage">
        <DynamicBackground scene="solutions" />
        <div className="journey-wrap solution-layout">
          <h2 className="scene-kicker">{services.title}</h2>
          <div className="device-space" aria-hidden="true">
            <div className="orbit-lines"><i/><i/><i/></div>
            {items.map((item,i) => (
              <div key={item.id} data-slide={i} className={`device-layer ${i===active?"current":""}`}>
                <div className={`device device-${item.id} tone-dark`}>
                  {i === 2 ? <DemoBot active={active === 2} /> : staticDevices[i]}
                </div>
              </div>
            ))}
          </div>
          <div className="solution-copy" aria-live="polite">
            {items.map((item,i) => (
              <article key={item.id} inert={active!==i} className={i===active?"current":""}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <ul>{item.gets.map(text=><li key={text}>{text}</li>)}</ul>
              </article>
            ))}
          </div>
          <Arrows label="Наши решения" active={active} count={items.length} go={go}/>
        </div>
      </div>
    </section>
  );
}
