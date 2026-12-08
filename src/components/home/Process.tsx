"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { RevealWords } from "@/components/fx/Reveal";
import { withBase } from "@/config/site";
import { workflow } from "@/data/content";
import {
  clamp,
  observeMotionMode,
  prefersLiteEffects,
  range,
  smooth,
  subscribeScroll,
} from "@/lib/motion";

// How we work: three steps on the left synchronized with the scroll-driven 3D ASCEND video on the right.
// Scrolling forward advances both the step rail (1 -> 2 -> 3) and the video timeline; scrolling back reverses both.

const VIDEO_SRC = withBase("/video/ascend-scroll.mp4");
const START_POSTER_SRC = withBase("/video/ascend-scroll-start.webp");
const STATIC_IMAGE_SRC = withBase("/video/ascend-03-mobile.webp");
const DESKTOP_PINNED_QUERY = "(min-width: 1000px) and (min-height: 640px)";
const SEEK_THRESHOLD = 0.015;
const SEEK_TIMEOUT_MS = 400;

const ease = (value: number, from: number, to: number) => smooth(range(value, from, to));

export function Process() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [fullMode, setFullMode] = useState(false);
  const [desktopPinned, setDesktopPinned] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Sync with the existing full/lite quality system and desktop layout query; mobile uses the static image.
  useEffect(() => {
    const pinnedQuery = window.matchMedia(DESKTOP_PINNED_QUERY);
    const sync = () => {
      const isFull = !prefersLiteEffects();
      const isDesktop = pinnedQuery.matches;
      setFullMode(isFull);
      setDesktopPinned(isDesktop);
      if (!isFull || !isDesktop) {
        setShouldLoad(false);
        setReady(false);
        if (!isFull) setFailed(false);
      }
    };
    const stopMotion = observeMotionMode(sync);
    pinnedQuery.addEventListener("change", sync);
    return () => {
      pinnedQuery.removeEventListener("change", sync);
      stopMotion();
    };
  }, []);

  const videoAllowed = fullMode && desktopPinned && !failed;

  // Defer video download until shortly before the section enters the viewport (desktop full mode only).
  useEffect(() => {
    const section = sectionRef.current;
    if (!videoAllowed || !section || shouldLoad) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setShouldLoad(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "80% 0px 80% 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [videoAllowed, shouldLoad]);

  // Scrub right-side video in sync with scroll progress only on desktop full mode while visible.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!videoAllowed || !shouldLoad || !section || !video) return;

    let disposed = false;
    let visible = false;
    let duration = 0;
    let travel = 1;
    let targetTime = 0;
    let seeking = false;
    let rafId: number | null = null;
    let seekTimer: number | null = null;

    const clearSeekTimer = () => {
      if (seekTimer !== null) {
        window.clearTimeout(seekTimer);
        seekTimer = null;
      }
    };

    const measure = () => {
      travel = Math.max(1, section.offsetHeight - window.innerHeight);
    };

    const computeTarget = () => {
      if (duration <= 0) return;
      const p = clamp(-section.getBoundingClientRect().top / travel, 0, 1);
      targetTime = p * Math.max(0, duration - 0.001);
    };

    const scheduleStep = () => {
      if (disposed || !visible || duration <= 0 || rafId !== null) return;
      rafId = requestAnimationFrame(step);
    };

    const step = () => {
      rafId = null;
      if (disposed || !visible || duration <= 0 || seeking) return;

      const current = video.currentTime;
      const diff = targetTime - current;
      if (Math.abs(diff) <= SEEK_THRESHOLD) return;

      const next =
        Math.abs(diff) < 0.08
          ? targetTime
          : clamp(current + diff * 0.45, 0, Math.max(0, duration - 0.001));

      try {
        seeking = true;
        clearSeekTimer();
        seekTimer = window.setTimeout(() => {
          seekTimer = null;
          if (disposed) return;
          seeking = false;
          if (visible && Math.abs(targetTime - video.currentTime) > SEEK_THRESHOLD) {
            scheduleStep();
          }
        }, SEEK_TIMEOUT_MS);
        video.currentTime = next;
      } catch {
        clearSeekTimer();
        seeking = false;
        setFailed(true);
      }
    };

    const syncFromScroll = () => {
      if (disposed || !visible) return;
      computeTarget();
      scheduleStep();
    };

    const onResize = () => {
      if (disposed) return;
      measure();
      if (visible) syncFromScroll();
    };

    const onSeeked = () => {
      clearSeekTimer();
      seeking = false;
      if (disposed) return;
      setReady(true);
      if (visible && Math.abs(targetTime - video.currentTime) > SEEK_THRESHOLD) {
        scheduleStep();
      }
    };

    const syncInitialFrame = () => {
      if (disposed) return;
      const rawDuration = video.duration;
      if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
        setFailed(true);
        return;
      }
      duration = rawDuration;
      measure();
      computeTarget();
      if (Math.abs(targetTime - video.currentTime) > SEEK_THRESHOLD) {
        try {
          seeking = true;
          clearSeekTimer();
          seekTimer = window.setTimeout(() => {
            seekTimer = null;
            seeking = false;
            if (!disposed) setReady(true);
          }, SEEK_TIMEOUT_MS);
          video.currentTime = targetTime;
        } catch {
          clearSeekTimer();
          seeking = false;
          setFailed(true);
        }
      }
    };

    const onLoadedData = () => {
      if (disposed) return;
      if (duration <= 0) syncInitialFrame();
      if (!seeking) setReady(true);
      if (visible) scheduleStep();
    };

    const onError = () => {
      if (!disposed) setFailed(true);
    };

    const visibilityObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting);
              if (visible) {
                measure();
                syncFromScroll();
              } else if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
              }
            },
            { threshold: 0 },
          )
        : null;

    if (visibilityObserver) {
      visibilityObserver.observe(section);
    } else {
      visible = true;
    }

    measure();
    if (video.readyState >= 1) syncInitialFrame();
    if (video.readyState >= 2 && !seeking) setReady(true);

    video.addEventListener("loadedmetadata", syncInitialFrame);
    video.addEventListener("loadeddata", onLoadedData);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      clearSeekTimer();
      if (rafId !== null) cancelAnimationFrame(rafId);
      visibilityObserver?.disconnect();
      video.removeEventListener("loadedmetadata", syncInitialFrame);
      video.removeEventListener("loadeddata", onLoadedData);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
      window.removeEventListener("scroll", syncFromScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [videoAllowed, shouldLoad]);

  // Synchronize the 3-step left rail with the same scroll progress.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const rail = section.querySelector<HTMLElement>(".rail");
    if (!rail) return;

    const steps = Array.from(section.querySelectorAll<HTMLElement>(".step"));
    const dots = Array.from(section.querySelectorAll<HTMLElement>(".step-dot"));
    if (!steps.length || steps.length !== dots.length) return;

    const pinned = window.matchMedia("(min-width: 1000px) and (min-height: 640px)");

    let centers: number[] = [];
    let travel = 1;
    let lastP = -1;
    let lastStep = -1;

    const measure = () => {
      centers = dots.map((dot, index) => steps[index].offsetTop + dot.offsetTop + dot.offsetHeight / 2);
      travel = Math.max(1, section.offsetHeight - window.innerHeight);
      rail.style.top = `${centers[0]}px`;
      rail.style.height = `${Math.max(0, centers[centers.length - 1] - centers[0])}px`;
      lastP = -1;
    };

    const update = () => {
      let p = 1;
      if (fullMode && pinned.matches) p = clamp(-section.getBoundingClientRect().top / travel);
      if (p === lastP) return;
      lastP = p;

      const lineEnd =
        p < 0.36
          ? centers[0] + (centers[1] - centers[0]) * ease(p, 0.03, 0.36)
          : centers[1] + (centers[2] - centers[1]) * ease(p, 0.38, 0.72);
      rail.style.setProperty("--filled", `${Math.max(0, lineEnd - centers[0]).toFixed(1)}px`);

      const current = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
      if (current !== lastStep) {
        lastStep = current;
        steps.forEach((step, index) => step.classList.toggle("is-on", index <= current));
      }
    };

    const refresh = () => {
      measure();
      update();
    };
    measure();
    const stop = subscribeScroll(update);
    window.addEventListener("resize", refresh);
    document.fonts?.ready.then(refresh).catch(() => {});
    return () => {
      stop();
      window.removeEventListener("resize", refresh);
    };
  }, [fullMode]);

  const showVideo = videoAllowed && shouldLoad;
  const posterSrc = videoAllowed ? START_POSTER_SRC : STATIC_IMAGE_SRC;

  return (
    <section ref={sectionRef} id="process" className="process tone-dark sheet">
      <div className="process-stage">
        <div className="wrap process-grid">
          <div className="process-left">
            <RevealWords className="t-section" text={workflow.title} />
            <div className="rail-wrap">
              <span className="rail" aria-hidden="true">
                <i />
              </span>
              <ol>
                {workflow.steps.map((step, index) => (
                  <li key={step.title} className="step">
                    <span className="step-dot">{index + 1}</span>
                    <div>
                      <h3 className="t-h3">{step.title}</h3>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="process-right">
            <div className="process-media">
              <Image
                className={`process-media-poster${showVideo && ready ? " is-hidden" : ""}`}
                src={posterSrc}
                alt="ASCEND STUDIO — процесс разработки"
                fill
                sizes="(max-width: 999px) 96vw, 56vw"
              />
              {showVideo ? (
                <video
                  ref={videoRef}
                  className={`process-media-video${ready ? " is-ready" : ""}`}
                  src={VIDEO_SRC}
                  poster={START_POSTER_SRC}
                  muted
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  disableRemotePlayback
                  aria-hidden="true"
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
