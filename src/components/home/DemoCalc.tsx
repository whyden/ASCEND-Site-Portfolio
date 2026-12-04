import { Glass } from "@/components/fx/Glass";

export function DemoCalc() {
  return (
    <>
      <Glass light={false} className="sc-calc glass-inner" depth={0.7} max={5}>
        <p className="t-small soft">Пример интерфейса калькулятора</p>
        <div className="portfolio-example-packs" aria-hidden="true">
          <span>Базовый</span><strong>Стандарт</strong><span>Премиум</span>
        </div>
        <div className="sc-field"><span>Объём работ</span><strong>8 единиц</strong></div>
        <div className="sc-track" aria-hidden="true"><i style={{ width: "40%" }} /></div>
        <div className="sc-field"><span>Сроки</span><strong>Обычные</strong></div>
        <div className="sc-total"><span className="t-small soft">Демонстрационные данные</span><strong>96 000 ₽</strong></div>
      </Glass>
      <Glass light={false} className="sc-lead glass-inner" depth={2} max={9}>
        <small>Пример результата</small><b>Стандарт, 8 единиц</b><span>Иллюстрация расчёта</span>
      </Glass>
    </>
  );
}
