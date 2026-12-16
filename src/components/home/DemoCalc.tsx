import { Glass } from "@/components/fx/Glass";
import { Chassis } from "./Chassis";

export function DemoCalc() {
  return (
    <>
      <Glass className="sc-calc glass-inner">
        <Chassis />
        <p className="t-small soft">Пример интерфейса калькулятора</p>
        <div className="portfolio-example-packs" aria-hidden="true">
          <span>Базовый</span><strong>Стандарт</strong><span>Премиум</span>
        </div>
        <div className="sc-field"><span>Объём работ</span><strong>8 единиц</strong></div>
        <div className="sc-track" aria-hidden="true"><i style={{ width: "40%" }} /></div>
        <div className="sc-field"><span>Сроки</span><strong>Обычные</strong></div>
        <div className="sc-total"><span className="t-small soft">Демонстрационные данные</span><strong>96 000 ₽</strong></div>
      </Glass>
      <Glass className="sc-lead glass-inner">
        <Chassis />
        <small>Пример результата</small><b>Стандарт, 8 единиц</b><span>Иллюстрация расчёта</span>
      </Glass>
    </>
  );
}
