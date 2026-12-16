import { readFileSync } from "node:fs";
import { CasesPreview } from "@/components/home/CasesPreview";
import { Faq } from "@/components/home/Faq";
import { FinalCta } from "@/components/home/FinalCta";
import { HeroScene } from "@/components/home/HeroScene";
import { Process } from "@/components/home/Process";
import { Services } from "@/components/home/Services";
import { Why } from "@/components/home/Why";
import { Silver } from "@/components/home/Silver";
import "./journey.css";

export default function HomePage() {
  const model = readFileSync("logo-preview/ascend.obj", "utf8");
  return (
    <main>
      <HeroScene model={model} />
      <div className="journey">
        <Services />
        <Silver divider="dark" />
        <Why />
        <div className="ring-runway" aria-hidden="true">
          <Silver divider="light" />
        </div>
        <Process model={model} />
        <div className="gallery-runway" aria-hidden="true">
          <Silver divider="dark" />
        </div>
        <CasesPreview />
        <div className="studio-in"><Silver divider="light" /></div>
        <Faq model={model} />
        <div className="studio-out"><Silver divider="dark" /></div>
        <FinalCta model={model} />
      </div>
    </main>
  );
}
