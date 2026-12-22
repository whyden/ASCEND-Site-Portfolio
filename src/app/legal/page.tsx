import type { Metadata } from "next";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "О проекте ASCEND",
  alternates: { canonical: "/legal" },
};

export default function LegalPage() {
  return <article>
    <h1>О проекте ASCEND</h1>
    <p>Этот сайт представляет портфолио веб-разработки ASCEND. В нём собраны описания проектов, изображения интерфейсов и примеры цифровых решений.</p>
    <h2>Материалы портфолио</h2>
    <p>Кейсы описывают конкретные выполненные проекты. Указанные сроки относятся к этим работам. Демонстрационные интерфейсы на главной используют условные данные.</p>
    <p>Права на названия, изображения и материалы клиентских проектов принадлежат соответствующим правообладателям. Для вопросов о публикации материалов используйте контакт ниже.</p>
    <h2>Контакт</h2>
    <p><a href={site.telegramUrl} target="_blank" rel="noopener noreferrer">Telegram @{site.telegram}</a></p>
    <p>Переход по ссылке открывает Telegram для самостоятельного обращения.</p>
    <p><TransitionLink href="/privacy/">Информация о работе сайта и технических данных</TransitionLink></p>
  </article>;
}
