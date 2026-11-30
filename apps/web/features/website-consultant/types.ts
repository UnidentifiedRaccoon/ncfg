export const QUESTION_LIMIT = 1000;
export const HISTORY_LIMIT = 4;

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface Source {
  title: string;
  url: string;
}

export type Audience = "company" | "individual" | "unknown";

export type Reply =
  | { kind: "answer"; text: string; sources: Source[] }
  | { kind: "clarify"; text: string }
  | { kind: "missing" | "unavailable"; text: string; audience: Audience };

export const unavailable = {
  kind: "unavailable",
  text: "Сейчас консультант недоступен. Попробуйте позже или перейдите к форме консультации.",
  audience: "unknown",
} satisfies Reply;

export type { ConsultantQuestions } from "@/shared/data/consultant-questions";
export type ConsultantScope = "experiment" | "public";
export type InputOrigin =
  | { inputMode: "typed" }
  | { inputMode: "suggestion"; position: 1 | 2 | 3; surface: "preview" | "panel" };

export function getConsultationForms(reply: Reply): Source[] {
  if (reply.kind !== "missing" && reply.kind !== "unavailable") return [];
  const url = reply.audience === "company" || reply.audience === "individual"
    ? `/consultation?audience=${reply.audience}`
    : "/consultation";
  return [{ title: "Оставить заявку на консультацию", url }];
}
