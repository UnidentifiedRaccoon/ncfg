"use client";

import { useEffect, useRef, type ButtonHTMLAttributes } from "react";
import { trackSuggestion } from "./consultantAnalytics";
import type { ConsultantScope, InputOrigin } from "./types";

export type SuggestionOrigin = Extract<InputOrigin, { inputMode: "suggestion" }>;

export function SuggestionButton({ pagePath, scope, origin, ...button }: ButtonHTMLAttributes<HTMLButtonElement> & {
  pagePath: string;
  scope: ConsultantScope;
  origin: SuggestionOrigin;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const { position, surface } = origin;
  useEffect(() => {
    const element = ref.current;
    if (scope !== "public" || !element) return;
    let seen = false;
    const observer = new IntersectionObserver(([entry]) => {
      const visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.5 && document.visibilityState === "visible");
      if (visible && !seen) trackSuggestion(scope, "shown", pagePath, position, surface);
      seen = visible;
    }, { threshold: [0, 0.5] });
    const onVisibility = () => {
      observer.unobserve(element);
      observer.observe(element);
    };
    observer.observe(element);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [scope, pagePath, position, surface]);
  return <button {...button} ref={ref} type="button" />;
}
