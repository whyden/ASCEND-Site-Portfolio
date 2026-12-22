<div align="center">

# ASCEND STUDIO

**Разработка сайтов, интерактивных калькуляторов и автоматизация для бизнеса.**

[**Telegram @Alxndrweb**](https://t.me/Alxndrweb)

<br />

[![Next.js](https://img.shields.io/badge/Next.js-16.4-111111?style=flat-square&labelColor=2a2a2a)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-111111?style=flat-square&labelColor=2a2a2a)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-111111?style=flat-square&labelColor=2a2a2a)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-111111?style=flat-square&labelColor=2a2a2a)](https://tailwindcss.com/)
[![Static Export](https://img.shields.io/badge/deploy-Static_Export-111111?style=flat-square&labelColor=2a2a2a)](https://nextjs.org/docs/app/guides/static-exports)

<br />

<img src="./docs/screenshots/hero.png" alt="ASCEND STUDIO — главный экран" width="100%" />

</div>

---

## О проекте

Официальный сайт-портфолио студии **ASCEND STUDIO** в виде интерактивного путешествия по секциям. Сайт развёрнут как статический проект в продакшне (публичный адрес сервера здесь не указывается — проект можно свободно запустить локально по инструкции ниже).

Весь 3D-знак и переходы между сценами отрисовываются напрямую на **Canvas 2D** по реальной геометрии `OBJ`-модели ([`logo-preview/ascend.obj`](./logo-preview/ascend.obj)) — без тяжёлых WebGL-фреймворков. Сайт собирается в чистую статику (`output: "export"`), быстро грузится и не использует cookies или стороннюю аналитику.

---

## Скриншоты

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/services.png" alt="Наши решения" width="100%" /><br />
      <sub><b>Наши решения</b> — 3D-устройства и демонстрации интерфейсов</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/process.png" alt="Этапы работы" width="100%" /><br />
      <sub><b>Процесс работы</b> — графитовый 3D-логотип вдоль маршрута этапов</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/screenshots/cases.png" alt="Портфолио и кейсы" width="100%" /><br />
      <sub><b>Портфолио и кейсы</b> — витрина с аурой флагмана и шкалой 01–03</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/screenshots/mobile.png" alt="Мобильная версия" width="38%" /><br />
      <sub><b>Мобильная версия</b> — 393×852, нативный скролл без перехвата касаний</sub>
    </td>
  </tr>
</table>

---

## Основные возможности

- **3D-путешествие по прокрутке** — стартовый экран с пролётом сквозь логотип, секции услуг (`Продающие сайты`, `Калькулятор`, `Бот-консультант`), принципов, этапов работы, витрины кейсов, FAQ и финального экрана контактов.
- **Интро с реальным прогрессом загрузки** — сборка логотипа при первом входе привязана к загрузке шрифтов, изображений и скриптов; при перезагрузке или переходе «Вернуться в начало» открывается сразу Hero Section.
- **Адаптивная система эффектов `full / lite`** — автоматически учитывает `prefers-reduced-motion`, экономию трафика, характеристики устройства и реальную плавность кадров на мобильных устройствах.
- **Скоростной скролл** — `Lenis` с адаптацией скорости под темп колеса мыши на десктопе и чистая нативная прокрутка на touch-экранах.
- **Интерактивная галерея кейсов** — 3 ключевых проекта на главной с управляемой шкалой `01–03` (мышь, касание, клавиатура), полный каталог на `/cases/` и отдельные страницы `/cases/<slug>/`.
- **Плавные переходы и меню** — угловая кнопка «Меню» с раскрывающимся полноэкранным диалогом, стеклянным бликом и синхронным растворением при закрытии.
- **Базовое SEO** — `canonical` на всех маршрутах, `sitemap.xml`, `robots.txt`, микроразметка `JSON-LD` (`Organization` + `WebSite`) и OpenGraph-превью.

---

## Кейсы в портфолио

| Проект | Ниша | Формат / срок | Ссылки |
| --- | --- | --- | --- |
| **404 УПК** *(флагман)* | EdTech · Веб-платформа | Командный проект (5 чел. / 3 разраб.) | [GitHub](https://github.com/404-upk/404-upk) · демо временно не работает |
| **Taranova Permanent** | Красота и обучение · Пенза | 7 дней | [Сайт](https://taranova-permanent.ru) |
| **ALMARI** | Красота · Липецк | 3 дня | [Сайт](https://almarilipetsk.ru) |
| **Татуаж-ПМ студия** | Красота · Казань | 3 дня | [Сайт](https://tatuazh-kazan.ru) |

---

## Стек технологий

- **Фреймворк**: [Next.js 16.4.5](https://nextjs.org/) (App Router, Turbopack, Static Export)
- **Интерфейс**: [React 19.3](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/)
- **Стилизация**: [Tailwind CSS 4](https://tailwindcss.com/) + модульные стили `globals.css` и `journey.css`
- **Плавная прокрутка**: [Lenis 1.3](https://lenis.darkroom.engineering/) (только на десктопе с точным указателем)
- **Графика и 3D**: собственный рендерер на Canvas 2D поверх `OBJ`-модели (`src/lib/mark3d.mjs`, `markDive.ts`, `markPlates.ts`, `animateMark.ts`)
- **Шрифты**: `Jost`, `Manrope`, `Playfair Display` через `next/font/google`

---

## Структура проекта

```text
.
├── docs/screenshots/      # Скриншоты для README (не попадают в сборку сайта)
├── logo-preview/          # Исходная 3D-модель знака ascend.obj
├── public/                # Изображения кейсов и бренд-материалы
├── scripts/
│   ├── preview.mjs        # Локальный статический сервер для папки out/
│   └── effects.test.mjs   # Тесты политики качества full/lite и подсчёта FPS
└── src/
    ├── app/               # Страницы (/ , /cases, /cases/[slug], /privacy, /legal), стили, sitemap, robots
    ├── components/        # UI-секции, 3D-сцены, карточки кейсов, меню, шапка и футер
    ├── config/site.ts     # Домен, контакты Telegram и навигация
    ├── data/              # Контент главной и данные всех кейсов
    └── lib/               # 3D-рендер, анимации, скролл, адаптивность и переходы
```

---

## Локальный запуск и проверка

Требуется **Node.js 20+**.

```bash
# Установка зависимостей
npm install

# Режим разработки
npm run dev

# Проверка линтинга и логики full/lite
npm run lint
npm run test:effects

# Production-сборка (результат сохраняется в out/)
npm run build

# Локальный просмотр готовой сборки (http://localhost:3001)
npm run preview
```

---

## Публикация

- **Статический экспорт**: сборка выполняется командой `npm run build` без SSR, готовые файлы сохраняются в директорию `out/`. При деплое можно задать переменные окружения `NEXT_PUBLIC_SITE_URL` (для канонических URL и метаданных) и `NEXT_PUBLIC_BASE_PATH` (если сайт размещается в подпапке).
- **GitHub Pages**: поддерживается через [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).

---

## Данные посетителей и приватность

Сайт работает исключительно как витрина портфолио:

- нет форм ввода, заявок, платёжных модулей и сторонних счётчиков аналитики;
- код не устанавливает cookies и не записывает данные в `localStorage` или `sessionStorage` (интерактивные блоки на главной — демонстрации с заранее подготовленными данными);
- компонент `LegacyPrivacyCleanup` очищает старые ключи аналитики и доступные cookies с префиксом `_ym_*` от предыдущих версий сайта;
- подробное описание доступно на страницах `/privacy/` и `/legal/`.

---

## Контакты

- **Telegram**: [@Alxndrweb](https://t.me/Alxndrweb)
- **Режим работы**: Пн–Вс, 09:00–21:00
