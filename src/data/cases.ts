// Portfolio. Add a new object here and its card appears on the site, three cards per page.
// The grid contains completed projects only.
//
// shots: screenshots in public/cases/<folder>/. "desktop" is the first screen on a computer, 1440×900,
// "phone" the first screen on a phone, 390×844, "more" a few other screens of the site.
// Without shots the card shows a calm cover with the name of the project.

export type CaseShots = {
  desktop: string;
  phone?: string;
  more?: string[];
};

export type CaseStudy = {
  slug: string;
  /** The cover on the card, in the style of the client's site. Without it the card shows the screenshot. */
  cover?: "upk404" | "tatuazh" | "almari" | "taranova" | "tochka";
  featured?: boolean;
  badge?: string;
  /** What we made, the name of the card. */
  title: string;
  /** Who it is for, shown on the cover when there are no screenshots yet. */
  brand: string;
  niche: string;
  short: string;
  role?: string;
  stack?: string[];
  task: string;
  done: string[];
  term: string;
  url: string;
  urlNote?: string;
  repoUrl?: string;
  shots?: CaseShots;
};

export const cases: CaseStudy[] = [
  {
    slug: "404-upk",
    cover: "upk404",
    featured: true,
    badge: "Флагманский проект",
    title: "Цифровой помощник колледжа ДГУ «404 УПК»",
    brand: "404 УПК",
    niche: "EdTech · Веб-платформа · Командная разработка",
    short: "Самый масштабный проект в портфолио: заявки по QR-коду, ИИ-помощник GigaChat, панель сотрудников и интерактивная схема здания колледжа.",
    role: "Постройка интерактивной схемы здания и карты помещений колледжа (команда из 5 человек, 3 разработчика)",
    stack: ["JavaScript", "FastAPI", "PostgreSQL", "GigaChat", "SVG-схемы"],
    task: "Создать для колледжа единый цифровой сервис вместо разрозненных чатов: студент сканирует QR-код в кабинете без приложения и регистрации, описывает проблему своими словами, а сотрудники видят полную картину по зданию и статусам заявок.",
    done: [
      "Интерактивная схема здания и планы этажей по реальной архитектуре колледжа с отображением состояния каждого помещения и картой в панели сотрудников",
      "Подача заявок по QR-коду кабинета без регистрации, защита от дублей и отслеживание 5 этапов решения в реальном времени",
      "ИИ-помощник на базе GigaChat с базой знаний колледжа, автоматическим черновиком заявки и резервным режимом без ИИ",
      "Панель сотрудников: канбан-доска с drag-and-drop, аналитика, печать листов A4 с QR-кодами, роли и экспорт в Excel/CSV",
      "Единый брендбук, 4 темы оформления, офлайн-черновики, проверка доступности axe-core и 200+ автотестов",
    ],
    term: "Командный проект (5 чел. / 3 разраб.)",
    url: "https://404upk.duckdns.org",
    urlNote: "Демо-сайт временно не работает — код и материалы доступны в GitHub",
    repoUrl: "https://github.com/404-upk/404-upk",
    shots: {
      desktop: "/cases/404-upk/desktop.webp",
      phone: "/cases/404-upk/phone.webp",
      more: [
        "/cases/404-upk/building.webp",
        "/cases/404-upk/map.webp",
        "/cases/404-upk/staff.webp",
        "/cases/404-upk/themes.webp",
      ],
    },
  },
  {
    slug: "tochka-gladkosti",
    cover: "tochka",
    title: "Сайт для студии лазерной эпиляции и косметологии «Точка Гладкости»",
    brand: "Точка Гладкости",
    niche: "Лазерная эпиляция и косметология · Чебоксары",
    short: "Сайт с рейтингом 5.0 на Яндекс Картах, квиз-подбором услуги за 4 шага, ИИ-ассистентом 24/7 и интеграцией с YClients.",
    task: "Сделать для студии современный сайт, который вызывает доверие с первого экрана и помогает легко разобраться в услугах. Важно было не просто перечислить процедуры, а довести человека до записи, даже если он пока не знает, что именно ему нужно.",
    done: [
      "Структура и дизайн: чистый визуал в стилистике студии с полной адаптацией под мобильные устройства и удобной навигацией по разделам",
      "Доверие с первого экрана: рейтинг 5.0 на Яндекс Картах, ключевые цифры студии, блок про сертифицированное оборудование, стерильность и одноразовые расходники",
      "Услуги и прайс: оформленные карточки направлений и структурированный прайс",
      "Квиз-подбор услуги из 4 шагов: клиент выбирает услугу и зоны, сразу видит примерную стоимость и указывает удобное время — на выходе готовая заявка для отправки в мессенджер",
      "Чат-бот на искусственном интеллекте: ИИ-ассистент, погружённый в контекст студии, отвечает на вопросы посетителей 24/7 и помогает дойти до записи",
      "Интеграции и отзывы: онлайн-запись YClients, Яндекс Карты, соцсети студии и блок отзывов со ссылкой на все отзывы на Яндексе",
      "Аналитика: подключена Яндекс Метрика для отслеживания посещаемости, источников трафика и поведения на страницах",
    ],
    term: "7 дней",
    url: "https://tochka-gladkosti.ru",
    shots: {
      desktop: "/cases/tochka-gladkosti/desktop.webp",
      phone: "/cases/tochka-gladkosti/phone.webp",
      more: [
        "/cases/tochka-gladkosti/services.webp",
        "/cases/tochka-gladkosti/quiz.webp",
        "/cases/tochka-gladkosti/reviews.webp",
        "/cases/tochka-gladkosti/chat.webp",
      ],
    },
  },
  {
    slug: "taranova-permanent",
    cover: "taranova",
    title: "Сайт студии красоты с обучением и ИИ-ассистентом для «Taranova Permanent»",
    brand: "Taranova Permanent",
    niche: "Красота и обучение · Пенза",
    short: "Услуги и обучение на одном сайте, запись через короткую анкету и ИИ-ассистент 24/7.",
    task: "Сделать для студии современный многофункциональный сайт, который объединяет сразу два направления: услуги студии и обучение. Важно было не просто показать услуги, а автоматизировать общение с клиентами и упростить запись, чтобы сайт сам работал на заявки.",
    done: [
      "Стильный, чистый визуал в стилистике студии с полной адаптацией под разные устройства",
      "Два направления на одном сайте: услуги с прайсом и отдельный раздел обучения с описанием курсов и форматов",
      "Онлайн-запись через короткую анкету: клиент отвечает на несколько вопросов, и студия сразу получает готовую заявку со всеми деталями",
      "ИИ-ассистент, погружённый в контекст студии: знает услуги, цены, программы обучения и особенности работы, отвечает посетителям 24/7 и помогает дойти до записи",
      "Аналитика: владелец видит, сколько людей заходит на сайт, откуда они приходят и как ведут себя на страницах",
    ],
    term: "7 дней",
    url: "https://taranova-permanent.ru",
    shots: {
      desktop: "/cases/taranova/desktop.webp",
      phone: "/cases/taranova/phone.webp",
      more: [
        "/cases/taranova/works.webp",
        "/cases/taranova/study.webp",
        "/cases/taranova/brief.webp",
        "/cases/taranova/chat.webp",
      ],
    },
  },
  {
    slug: "almari",
    cover: "almari",
    title: "Продающий сайт для студии красоты «ALMARI»",
    brand: "ALMARI",
    niche: "Красота · Липецк",
    short: "Многоблочный сайт с услугами, прайсом, работами до и после и быстрой записью.",
    task: "Сделать для студии стильный, полноценный многоблочный сайт для привлечения клиентов. Важно было не просто сделать визитку, а наглядно презентовать услуги, прайс, примеры работ и дать клиенту возможность быстро и легко записаться.",
    done: [
      "Индивидуальная структура и приятный чистый дизайн в стилистике студии с полной адаптацией под мобильные устройства",
      "Каталог услуг и прайс: описания процедур, цены, галерея работ студии и интерактивные примеры до и после",
      "Прямая связь и быстрая онлайн-запись через мессенджеры",
      "Быстрый бесплатный хостинг и защищённый SSL-сертификат",
      "Сайт подготовлен к привязке в Яндекс Картах и 2ГИС для сбора горячего трафика",
    ],
    term: "3 дня",
    url: "https://almarilipetsk.ru",
    // Taken from the copy of the site at almari-amber.vercel.app: the .ru address does not open from here.
    shots: {
      desktop: "/cases/almari/desktop.webp",
      phone: "/cases/almari/phone.webp",
      more: [
        "/cases/almari/desktop-2.webp",
        "/cases/almari/desktop-3.webp",
        "/cases/almari/desktop-4.webp",
        "/cases/almari/desktop-5.webp",
      ],
    },
  },
  {
    slug: "tatuazh-kazan",
    cover: "tatuazh",
    title: "Сайт-визитка для салона красоты",
    brand: "Татуаж-ПМ студия",
    niche: "Красота · Казань",
    short: "Аккуратный современный сайт, с которого клиент в один клик связывается с салоном.",
    task: "Клиенту требовался аккуратный и современный сайт для демонстрации услуг. Главная цель: чтобы потенциальные клиенты могли ознакомиться с услугами и в один клик связаться с салоном.",
    done: [
      "Чистый адаптивный дизайн: сайт идеально отображается на любых смартфонах и компьютерах",
      "Кликабельные кнопки для быстрой связи через WhatsApp и Telegram",
      "Домен и хостинг зарегистрированы на данные клиента, установлен SSL-сертификат (HTTPS)",
      "Сайт привязан к карточке компании в Яндекс Картах для привлечения местного трафика",
    ],
    term: "3 дня",
    url: "https://tatuazh-kazan.ru",
    shots: {
      desktop: "/cases/tatuazh/first-screen.webp",
      phone: "/cases/tatuazh/phone-master.webp",
      more: ["/cases/tatuazh/services.webp", "/cases/tatuazh/contacts.webp"],
    },
  },
];

export function getCase(slug: string) {
  return cases.find((item) => item.slug === slug);
}

export function getNextCase(slug: string) {
  const index = cases.findIndex((item) => item.slug === slug);
  return cases[(index + 1) % cases.length];
}

// The address of a site without "https://", for captions.
export function siteHost(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
