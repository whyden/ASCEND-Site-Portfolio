import { Reveal, RevealWords } from "@/components/fx/Reveal";
import { why } from "@/data/content";
import { Sculpture } from "./Sculpture";

export function Why() {
  return (
    <section id="why" className="principles">
      <div className="journey-wrap principles-layout">
        <div className="principles-art">
          <RevealWords className="journey-title" text={why.title} />
        </div>
        <div className="principles-list">
          {why.rows.map((row,i) => (
            <Reveal as="article" key={row.title} className="principle">
              <span>0{i+1}</span>
              <div>
                <p>{row.other}</p>
                <h3>{row.title}</h3>
                <p>{row.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <Sculpture />
    </section>
  );
}
