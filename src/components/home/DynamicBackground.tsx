"use client";

import { useEffect, useRef } from "react";

type Scene = "statement" | "solutions" | "process" | "gallery" | "contact";

// Move two layers as a whole; the individual contours never need a JS frame loop.
function contour(scene: Scene, i: number) {
  switch (scene) {
    case "process":
      return `M -40 ${80 + i * 9} C 360 ${420 - i * 15} 590 ${-145 + i * 28} 1060 ${130 + i * 9}`;
    case "solutions":
      return `M -80 ${260 + i * 10} Q ${420 + i * 21} ${-220 + i * 14} 1070 ${110 + i * 18}`;
    case "gallery":
      return `M -70 ${430 - i * 19} L ${275 + i * 28} ${-30 + i * 16} Q ${296 + i * 28} ${-56 + i * 16} ${335 + i * 28} ${-56 + i * 16} H 1060`;
    case "contact":
      return `M -80 ${486 + i * 4} C 450 ${534 - i * 6} 430 ${100 + i * 14} ${750 + i * 14} -30`;
    case "statement":
      return `M -50 ${255 + i * 6} L ${400 + i * 29} -20`;
  }
}
export function DynamicBackground({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    const observer = new IntersectionObserver(([entry]) => {
      layer.classList.toggle("in-view", entry.isIntersecting);
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={`ambient ambient-${scene}`} aria-hidden="true">
      {[0, 1].map((side) => (
        <svg key={side} viewBox="0 0 1000 500" preserveAspectRatio="none">
          {Array.from({ length: scene === "gallery" ? 7 : 14 }, (_, i) => (
            <path
              key={i}
              d={contour(scene, i)}
              strokeWidth={i === 5 ? 1.35 : 0.65}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      ))}
    </div>
  );
}
