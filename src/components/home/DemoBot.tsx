"use client";

import { useEffect, useRef, useState } from "react";
import { Mark } from "@/components/brand/Logo";
import { Glass } from "@/components/fx/Glass";
import { Chassis } from "./Chassis";
import { observeMotionMode, prefersLiteEffects } from "@/lib/motion";

// Scene for the card about bots: the bot types, answers and hands over a ready request.
// The dialogue fits any business on purpose.

const MESSAGES = [
  { from: "client", text: "Здравствуйте! Сколько стоит ваша услуга?" },
  { from: "bot", text: "Добрый день! Подскажу. Какая у вас задача и какие сроки?" },
  { from: "client", text: "Нужно успеть к концу месяца." },
  { from: "bot", text: "Покажу этапы работы и помогу найти нужный раздел." },
];

const TYPING_MS = 1000;
const READING_MS = 1100;
const HOLD_MS = 3800;

export function DemoBot({ active = true }: { active?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(MESSAGES.length);
  const [typing, setTyping] = useState(false);

  useEffect(() => observeMotionMode(() => {
    const element = ref.current;
    if (!element) return;
    if (!active || prefersLiteEffects()) {
      setShown(MESSAGES.length);
      setTyping(false);
      return;
    }

    let alive = true;
    let runId = 0;
    let timer = 0;
    const stop = () => {
      runId += 1;
      window.clearTimeout(timer);
      timer = 0;
    };
    const wait = (ms: number, id: number) =>
      new Promise<boolean>((resolve) => {
        timer = window.setTimeout(() => {
          timer = 0;
          resolve(alive && id === runId);
        }, ms);
      });

    const play = async (id: number) => {
      while (alive && id === runId) {
        setShown(0);
        if (!(await wait(500, id))) return;
        for (let index = 0; alive && id === runId && index < MESSAGES.length; index += 1) {
          if (MESSAGES[index].from === "bot") {
            setTyping(true);
            if (!(await wait(TYPING_MS, id))) return;
            setTyping(false);
          }
          setShown(index + 1);
          if (!(await wait(READING_MS, id))) return;
        }
        if (!(await wait(HOLD_MS, id))) return;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        stop();
        if (entry.isIntersecting) {
          void play(runId);
        } else {
          setTyping(false);
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(element);

    return () => {
      alive = false;
      stop();
      observer.disconnect();
    };
  }), [active]);

  return (
    <>
      <Glass className="sc-chat glass-inner">
        <Chassis keys />
        <div className="sc-chat-head">
          <i>
            <Mark aria-hidden="true" />
          </i>
          Бот-консультант
          <small>Пример диалога</small>
        </div>
        <div ref={ref} className="sc-chat-body" aria-live="off">
          {MESSAGES.map((message, index) => (
            <p
              key={message.text}
              className={`sc-msg is-${message.from} ${index < shown ? "is-shown" : ""}`}
            >
              {message.text}
            </p>
          ))}
          <p className={`sc-typing ${typing ? "is-on" : ""}`} aria-hidden="true">
            <i />
            <i />
            <i />
          </p>
        </div>
      </Glass>

      <Glass
        className={`sc-chat-lead glass-inner ${shown === MESSAGES.length ? "is-on" : ""}`}
      >
        <small>Пример сценария</small>
        <b>Ответ на вопрос</b>
        <span>Навигация по услугам и этапам работы</span>
      </Glass>

      <Glass className="sc-always glass-inner">
        <Chassis />
        <b>24/7</b>
        <small>без выходных</small>
      </Glass>
    </>
  );
}
