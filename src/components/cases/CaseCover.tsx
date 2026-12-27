import type { CaseStudy } from "@/data/cases";
import { CasePreview } from "./CasePreview";

// The picture on the card of a case: not a screenshot but a small cover in the style of the client's site,
// with its name, its colours and its own lettering. The screenshots wait in the window with the details.
// A case without a cover of its own shows its screenshot or the plain cover instead.

function Upk404() {
  return (
    <div className="cv cv-upk404" aria-hidden="true">
      <svg className="cv-grid" viewBox="0 0 400 250" preserveAspectRatio="none">
        <path d="M24 44H152V106H244V44H376M24 106H152V206M244 106V206H376M152 156H244" />
        <rect x="38" y="58" width="44" height="34" rx="4" />
        <rect x="260" y="58" width="52" height="34" rx="4" />
        <rect x="260" y="124" width="96" height="64" rx="4" />
      </svg>
      <span className="cv-eyebrow">Цифровой помощник · Колледж ДГУ</span>
      <p className="cv-name">404 УПК</p>
      <span className="cv-pill">QR · ИИ · Схема здания</span>
    </div>
  );
}

function Tatuazh() {
  return (
    <div className="cv cv-tatuazh" aria-hidden="true">
      <span className="cv-eyebrow">Студия красоты · Казань</span>
      <p className="cv-name">
        Татуаж-ПМ <em>студия</em>
      </p>
      <svg className="cv-swash" viewBox="0 0 340 44" preserveAspectRatio="none">
        <path d="M3 34C58 8 128 8 188 22S296 40 337 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="cv-pill">Позвонить мастеру</span>
    </div>
  );
}

function Almari() {
  return (
    <div className="cv cv-almari" aria-hidden="true">
      <span className="cv-tag">Липецк</span>
      <p className="cv-name">Алмари</p>
      <span className="cv-eyebrow">Дом красоты</span>
      <span className="cv-rule" />
      <span className="cv-pill">Записаться онлайн</span>
    </div>
  );
}

function Taranova() {
  return (
    <div className="cv cv-taranova" aria-hidden="true">
      <span className="cv-eyebrow">Студия перманентного макияжа</span>
      <p className="cv-name">TARANOVA</p>
      <span className="cv-sub">PERMANENT</span>
      <span className="cv-pill">Записаться онлайн</span>
    </div>
  );
}

function Tochka() {
  return (
    <div className="cv cv-tochka" aria-hidden="true">
      <span className="cv-eyebrow">Лазерная эпиляция · Чебоксары</span>
      <p className="cv-name">
        Точка <span>Гладкости</span>
      </p>
      <span className="cv-sub">Яндекс 5.0 · Квиз · ИИ-ассистент</span>
      <span className="cv-pill">Подобрать услугу</span>
    </div>
  );
}

const covers = {
  upk404: Upk404,
  tatuazh: Tatuazh,
  almari: Almari,
  taranova: Taranova,
  tochka: Tochka,
};

export function CaseCover({ item }: { item: CaseStudy }) {
  const Cover = item.cover ? covers[item.cover] : null;
  return Cover ? <Cover /> : <CasePreview item={item} />;
}
