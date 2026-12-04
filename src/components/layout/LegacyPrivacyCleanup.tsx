"use client";

import { useEffect } from "react";

export function LegacyPrivacyCleanup() {
  useEffect(() => {
    try { window.localStorage.removeItem("ascend-analytics-choice-v1"); } catch { /* Storage may be disabled. */ }
    try { window.sessionStorage.removeItem("ascend-intro"); } catch { /* Storage may be disabled. */ }
    const hostParts = window.location.hostname.split(".");
    const domains = [""];
    while (hostParts.length > 1) {
      domains.push(hostParts.join("."), "." + hostParts.join("."));
      hostParts.shift();
    }
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.trim().split("=")[0];
      if (!name.startsWith("_ym_")) continue;
      for (const domain of domains) {
        document.cookie = name + "=; Max-Age=0; Path=/" + (domain ? "; Domain=" + domain : "") + "; SameSite=Lax";
      }
    }
  }, []);
  return null;
}
