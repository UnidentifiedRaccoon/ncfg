import { consultantPageKey } from "@/shared/data/consultant-questions";
import { reachGoal, YM_GOALS } from "@/shared/lib/ym";
import type { ConsultantScope } from "./types";

const goals = {
  shown: YM_GOALS.CONSULTANT_SHOWN,
  opened: YM_GOALS.CONSULTANT_OPENED,
  sent: YM_GOALS.CONSULTANT_SENT,
  first: YM_GOALS.CONSULTANT_FIRST,
  answer: YM_GOALS.CONSULTANT_ANSWER,
  missing: YM_GOALS.CONSULTANT_MISSING,
  unavailable: YM_GOALS.CONSULTANT_ERROR,
  clarify: YM_GOALS.CONSULTANT_CLARIFY,
  form: YM_GOALS.CONSULTANT_FORM,
  closedPending: YM_GOALS.CONSULTANT_CLOSED_PENDING,
} as const;

export function consultantSection(path: string) {
  if (path === "/") return "home";
  const first = path.split("/")[1];
  switch (first) {
    case "companies": case "individuals": case "blog": case "about": case "history":
    case "portfolio": case "rekomendacii": case "vacancies": return first;
    default: return "other";
  }
}

export function trackConsultant(scope: ConsultantScope, event: keyof typeof goals, path: string, elapsedMs?: number) {
  if (scope !== "public") return;
  const section = consultantSection(path);
  let entrySection = section;
  try {
    const key = "ncfg:consultant:entry:v1";
    const saved = sessionStorage.getItem(key);
    if (saved) entrySection = saved === "home" ? "home" : consultantSection(`/${saved}`);
    else if (event === "opened") sessionStorage.setItem(key, section);
  } catch {
    // Tracking still uses the current section when tab storage is unavailable.
  }
  const time = elapsedMs === undefined ? undefined : elapsedMs < 5000 ? "under_5s" :
    elapsedMs < 15000 ? "5_to_15s" : elapsedMs < 30000 ? "15_to_30s" : "over_30s";
  reachGoal(goals[event], { section, entry_section: entrySection, ...(time && { wait: time }) });
}

export function trackSuggestion(scope: ConsultantScope, action: "shown" | "chosen", path: string, position: 1 | 2 | 3, surface: "panel" | "preview") {
  if (scope !== "public") return;
  reachGoal(action === "shown" ? YM_GOALS.CONSULTANT_SUGGESTION_SHOWN : YM_GOALS.CONSULTANT_SUGGESTION, {
    section: consultantSection(path), page_key: consultantPageKey(path), position, surface,
  });
}
