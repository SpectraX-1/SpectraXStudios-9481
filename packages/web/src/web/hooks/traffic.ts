import { useEffect } from "react";
import { client } from "../lib/api";
let memory:
  | {
      visitor: string;
      session: string;
      stamp: number;
      source: "Direct" | "Search" | "Social" | "Referral";
    }
  | undefined;
function source() {
  try {
    const ref = new URL(document.referrer).hostname;
    if (/instagram|facebook|tiktok|twitter|t\.co|pinterest|reddit|youtube/i.test(ref))
      return "Social" as const;
    if (/google\.|bing\.|duckduckgo\.|yahoo\.|baidu\./i.test(ref)) return "Search" as const;
    return ref === location.hostname ? ("Direct" as const) : ("Referral" as const);
  } catch {
    return "Direct" as const;
  }
}
export function track(type: "page" | "product" | "contact" | "heartbeat", path: string, item = "") {
  if (
    !/^\/(?:[a-z0-9/-]){0,134}$/.test(path) ||
    path.startsWith("/admin") ||
    navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
  )
    return;
  let stored = memory;
  try {
    if (!stored) stored = JSON.parse(localStorage.getItem("sx-visit") ?? "null") ?? undefined;
  } catch {
    /* Storage unavailable */
  }
  const now = Date.now();
  if (!stored || !stored.visitor || now - stored.stamp > 90 * 86400000)
    stored = {
      visitor: crypto.randomUUID(),
      session: crypto.randomUUID(),
      stamp: now,
      source: source(),
    };
  else if (now - stored.stamp > 1800000)
    stored = { ...stored, session: crypto.randomUUID(), source: source() };
  memory = { ...stored, stamp: now };
  try {
    localStorage.setItem("sx-visit", JSON.stringify(memory));
  } catch {
    /* Storage unavailable */
  }
  void client.traffic
    .track({
      visitor: memory.visitor,
      session: memory.session,
      source: memory.source,
      type,
      path,
      item,
      device: matchMedia("(max-width: 767px), (pointer: coarse)").matches ? "Mobile" : "Desktop",
    })
    .catch(() => undefined);
}
let last = "";
export function useTrafficPage(path: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (last !== path) {
      last = path;
      track("page", path);
      if (path.startsWith("/product/")) track("product", path, path.split("/").at(-1));
    }
    const id = setInterval(() => {
      if (document.visibilityState === "visible") track("heartbeat", path);
    }, 15000);
    return () => clearInterval(id);
  }, [path, enabled]);
}
