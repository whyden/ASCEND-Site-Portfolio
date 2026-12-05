"use client";

import { useEffect } from "react";
import { startAdaptiveEffects } from "@/lib/effects";

export function AdaptiveEffects() {
  useEffect(() => startAdaptiveEffects(), []);
  return null;
}
