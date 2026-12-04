"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { analytics } from "@/config/analytics";
import { withBase } from "@/config/site";

type Choice = { allowed: boolean; at: number; version: string };
type Metrika = {
  (id: number, method: string, ...args: unknown[]): void;
  a?: unknown[][];
  l?: number;
};

declare global { interface Window { ym?: Metrika; } }

const settingsEvent = "ascend:analytics-settings";
const choiceEvent = "ascend:analytics-choice";
let memoryChoice: string | null = null;

function snapshot() {
  try { return memoryChoice ?? window.localStorage.getItem(analytics.choiceKey); }
  catch { return memoryChoice; }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(choiceEvent, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(choiceEvent, notify);
  };
}

function parseChoice(value: string | null): Choice | null {
  try {
    const choice = JSON.parse(value ?? "null");
    if (choice && typeof choice.allowed === "boolean" && Number.isFinite(choice.at)
      && choice.at <= Date.now() && Date.now() - choice.at < analytics.choiceLifetime
      && choice.version === analytics.consentVersion) return choice;
  } catch { /* Invalid or obsolete storage never grants consent. */ }
  return null;
}

function clearAnalyticsCookies() {
  const domains = ["", window.location.hostname, "." + window.location.hostname];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.trim().split("=")[0];
    if (!name.startsWith("_ym_")) continue;
    for (const domain of domains) {
      document.cookie = name + "=; Max-Age=0; Path=/" + (domain ? "; Domain=" + domain : "") + "; SameSite=Lax";
    }
  }
}

export function AnalyticsSettingsButton() {
  return <button type="button" className="analytics-settings" onClick={() => window.dispatchEvent(new Event(settingsEvent))}>Настройки статистики</button>;
}

export function Analytics() {
  const pathname = usePathname();
  const rawChoice = useSyncExternalStore(subscribe, snapshot, () => null);
  const choice = parseChoice(rawChoice);
  const enabled = analytics.processingReady && Number.isSafeInteger(analytics.counterId) && analytics.counterId > 0;
  const allowed = enabled && choice?.allowed === true;
  const choiceAllowed = choice?.allowed;
  const choiceAt = choice?.at;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const initialized = useRef(false);
  const lastPath = useRef("");
  const decision = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const open = () => {
      setSettingsOpen(true);
      requestAnimationFrame(() => decision.current?.focus());
    };
    window.addEventListener(settingsEvent, open);
    return () => window.removeEventListener(settingsEvent, open);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    const script = document.createElement("script");
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    script.async = true;
    script.id = "ascend-metrika";
    if (!window.ym) {
      const queue: Metrika = (...args) => { queue.a?.push(args); };
      queue.a = [];
      queue.l = Date.now();
      window.ym = queue;
    }
    script.onload = () => {
      if (!active || parseChoice(snapshot())?.allowed !== true) return;
      window.ym?.(analytics.counterId, "init", {
        defer: true,
        clickmap: false,
        trackLinks: false,
        accurateTrackBounce: false,
        webvisor: false,
        ecommerce: false,
        trackHash: false,
        disableYtm: true,
        sendTitle: false,
      });
      initialized.current = true;
      lastPath.current = window.location.pathname;
      window.ym?.(analytics.counterId, "hit", lastPath.current, { title: "", referer: "" });
    };
    document.head.appendChild(script);
    return () => {
      active = false;
      script.onload = null;
      script.remove();
      if (initialized.current) window.ym?.(analytics.counterId, "destruct");
      initialized.current = false;
      lastPath.current = "";
    };
  }, [allowed]);

  useEffect(() => {
    if (allowed && initialized.current && pathname !== lastPath.current) {
      lastPath.current = pathname;
      window.ym?.(analytics.counterId, "hit", pathname, { title: "", referer: "" });
    }
  }, [allowed, pathname]);

  useEffect(() => {
    if (!choiceAllowed) clearAnalyticsCookies();
    if (!allowed || choiceAt === undefined) return;
    const timer = window.setInterval(() => {
      if (Date.now() - choiceAt < analytics.choiceLifetime) return;
      memoryChoice = null;
      try { window.localStorage.removeItem(analytics.choiceKey); } catch { /* Memory-only choice expires too. */ }
      window.dispatchEvent(new Event(choiceEvent));
    }, 60000);
    return () => window.clearInterval(timer);
  }, [allowed, choiceAllowed, choiceAt]);

  function choose(value: boolean) {
    const stored = JSON.stringify({ allowed: value, at: Date.now(), version: analytics.consentVersion });
    let persisted = true;
    try { window.localStorage.setItem(analytics.choiceKey, stored); memoryChoice = null; setStorageError(false); }
    catch { memoryChoice = stored; persisted = false; setStorageError(true); }
    if (!value) {
      if (initialized.current) window.ym?.(analytics.counterId, "destruct");
      initialized.current = false;
      clearAnalyticsCookies();
    }
    window.dispatchEvent(new Event(choiceEvent));
    setSettingsOpen(!persisted);
  }

  if (!settingsOpen && (!enabled || choice)) return null;

  return (
    <div ref={decision} className="analytics-choice tone-dark" role="region" aria-labelledby="analytics-choice-title" tabIndex={-1} data-lenis-prevent="">
      <h2 id="analytics-choice-title">Статистика посещений</h2>
      {enabled ? (
        <>
          <p>Яндекс Метрика помогает считать посещения. После разрешения Яндекс получает технические данные браузера, IP-адрес, идентификаторы cookies и адрес страницы. Состав и цели обработки описаны в <a href={withBase("/privacy/")}>политике</a> и <a href={withBase("/analytics-consent/")}>отдельном согласии</a>.</p>
          <p>Выбор можно изменить через «Настройки статистики» внизу страницы.</p>
          <div className="analytics-actions">
            <button type="button" className="btn" onClick={() => choose(false)}>Отказаться</button>
            <button type="button" className="btn" onClick={() => choose(true)}>Разрешить статистику</button>
          </div>
        </>
      ) : <p>Сбор статистики посещений сейчас отключён.</p>}
      {storageError && <p role="status">Браузер не сохранил выбор. Он действует только в текущем сеансе страницы.</p>}
      {settingsOpen && <button type="button" className="analytics-settings" onClick={() => setSettingsOpen(false)}>Закрыть настройки</button>}
    </div>
  );
}
