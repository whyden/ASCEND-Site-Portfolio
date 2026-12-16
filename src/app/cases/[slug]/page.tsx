import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight, Chevron } from "@/components/brand/Logo";
import { BrowserShot, CasePreview } from "@/components/cases/CasePreview";
import { Reveal, RevealWords } from "@/components/fx/Reveal";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { cases, getCase, getNextCase, siteHost } from "@/data/cases";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return cases.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = getCase(slug);
  if (!item) return {};
  return {
    title: item.title,
    description: item.short,
    alternates: { canonical: `/cases/${item.slug}` },
  };
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const item = getCase(slug);
  if (!item) notFound();
  const next = getNextCase(slug);

  return (
    <main className="tone-dark">
      <div className="case-hero" data-case-hero={slug}>
        <div className="case-hero-picture">
          <CasePreview item={item} sizes="100vw" />
        </div>
      </div>

      <article className="section case-body">
        <div className="wrap">
          <TransitionLink href="/cases" className="case-back">
            <Chevron className="chevron chevron-left" aria-hidden="true" />
            Все кейсы
          </TransitionLink>

          <div className="case-meta-line case-page-badges">
            {item.badge ? <span className="case-badge">{item.badge}</span> : null}
            <p className="t-small soft case-niche">{item.niche}</p>
          </div>
          <RevealWords as="h1" className="t-section case-title" text={item.title} />
          <Reveal as="p" className="t-lead case-lead">
            {item.short}
          </Reveal>

          <div className="case-columns">
            <Reveal>
              <h2 className="t-small soft">Задача</h2>
              <p className="case-text">{item.task}</p>
              {item.role ? (
                <>
                  <h2 className="t-small soft cd-site-label">Моя роль</h2>
                  <p className="case-text">{item.role}</p>
                </>
              ) : null}
            </Reveal>
            <Reveal delay={120}>
              <h2 className="t-small soft">Что сделали</h2>
              <ul className="ticks">
                {item.done.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
              {item.stack?.length ? (
                <ul className="case-stack cd-stack" aria-label="Технологии">
                  {item.stack.map((tech) => (
                    <li key={tech}>{tech}</li>
                  ))}
                </ul>
              ) : null}
            </Reveal>
            <Reveal delay={240}>
              <h2 className="t-small soft">Формат / Срок</h2>
              <p className="case-text">{item.term}</p>
            </Reveal>
          </div>

          <div className="case-actions">
            <a className="btn btn-solid" href={item.url} target="_blank" rel="noreferrer">
              <span>Перейти на сайт</span>
              <ArrowUpRight className="btn-arrow" aria-hidden="true" />
            </a>
            {item.repoUrl ? (
              <a className="btn" href={item.repoUrl} target="_blank" rel="noreferrer">
                <span>GitHub</span>
                <ArrowUpRight className="btn-arrow" aria-hidden="true" />
              </a>
            ) : null}
            <TransitionLink href="/#contact" className="btn">
              <span>Контакты</span>
            </TransitionLink>
          </div>
          {item.urlNote ? <p className="cd-note case-detail-note">{item.urlNote}</p> : null}

          {item.shots?.more?.length ? (
            <div className="cd-more">
              <h2 className="t-small soft">Экраны проекта</h2>
              <div className="cd-more-grid">
                {item.shots.more.map((src, index) => (
                  <BrowserShot
                    key={src}
                    src={src}
                    host={siteHost(item.url)}
                    alt={`${item.brand}: экран ${index + 2}`}
                    sizes="(min-width: 1200px) 560px, (min-width: 700px) 46vw, 92vw"
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </article>

      <TransitionLink href={`/cases/${next.slug}`} className="case-following tone-fog sheet">
        <span className="wrap">
          <span className="t-small">Следующий кейс</span>
          <span className="t-section">{next.title}</span>
        </span>
      </TransitionLink>
    </main>
  );
}
