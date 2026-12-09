"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { withBase } from "@/config/site";
import { observeMotionMode, prefersLiteEffects, subscribeScroll } from "@/lib/motion";

// Ambient smoked-glass video background replacing the old bokeh circles.
// Two palettes: moody dark glass on black screens, soft inverted silver glass on fog screens.
// Plays a seamless ping-pong loop in full mode while visible; disabled in lite / reduced-motion modes.

type Palette = "dark" | "light";

type SmokeProps = {
  className?: string;
  palette?: Palette;
  /** The first screen: keeps the big logo inside the background wrapper for the dive scene. */
  logo?: boolean;
  /** From 0 to 1: how far the palette has turned light during the dive into the facet. */
  mixRef?: { current: number };
  /** Anything that stands inside the background wrapper (the hero mark). */
  children?: ReactNode;
};

const VIDEO_SRC = withBase("/video/bg-loop.mp4");
const POSTER_SRC = withBase("/video/bg-poster.webp");

export function Smoke({ className = "", palette = "dark", logo = true, mixRef, children }: SmokeProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [fullMode, setFullMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Sync with the existing full/lite quality system without creating a second detector.
  useEffect(() => {
    return observeMotionMode(() => {
      const isFull = !prefersLiteEffects();
      setFullMode(isFull);
      if (!isFull) {
        setReady(false);
        setFailed(false);
      }
    });
  }, []);

  // Auto-play only while the section is in the viewport and the tab is visible.
  useEffect(() => {
    const slot = slotRef.current;
    const video = videoRef.current;
    if (!fullMode || failed || !slot || !video) return;

    let visible = false;
    let disposed = false;

    const syncPlay = () => {
      if (disposed) return;
      if (visible && !document.hidden) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting);
              syncPlay();
            },
            { threshold: 0 },
          )
        : null;

    if (observer) {
      observer.observe(slot);
    } else {
      visible = true;
      syncPlay();
    }

    const onLoadedData = () => {
      if (!disposed) setReady(true);
    };
    const onError = () => {
      if (!disposed) setFailed(true);
    };

    if (video.readyState >= 2) setReady(true);

    document.addEventListener("visibilitychange", syncPlay);
    video.addEventListener("loadeddata", onLoadedData);
    video.addEventListener("error", onError);

    return () => {
      disposed = true;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncPlay);
      video.removeEventListener("loadeddata", onLoadedData);
      video.removeEventListener("error", onError);
      video.pause();
    };
  }, [fullMode, failed]);

  // Crossfade to the fog palette during the hero dive when mixRef is provided.
  useEffect(() => {
    const slot = slotRef.current;
    if (!mixRef || !slot || !fullMode) {
      slot?.style.removeProperty("--light-mix");
      return;
    }

    let last = -1;
    const updateMix = () => {
      const next = Math.min(1, Math.max(0, mixRef.current));
      if (Math.abs(next - last) > 0.002) {
        last = next;
        slot.style.setProperty("--light-mix", next.toFixed(3));
      }
    };
    const stop = subscribeScroll(updateMix);
    return () => {
      stop();
      slot.style.removeProperty("--light-mix");
    };
  }, [mixRef, fullMode]);

  const showVideo = fullMode && !failed;

  return (
    <div className={`smoke is-${palette} ${className}`} aria-hidden="true">
      <div ref={slotRef} className="smoke-light">
        {showVideo ? (
          <video
            ref={videoRef}
            className={`smoke-video${ready ? " is-ready" : ""}`}
            src={VIDEO_SRC}
            poster={POSTER_SRC}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden="true"
          />
        ) : null}
        {mixRef ? <div className="smoke-fog-wash" /> : null}
      </div>
      {logo ? (
        <div className="smoke-lean">
          <div className="smoke-logo">{children}</div>
        </div>
      ) : null}
    </div>
  );
}
