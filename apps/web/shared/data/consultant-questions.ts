import catalog from "./consultant-suggestions.json";

export type ConsultantQuestions = readonly [string, string, string];

const byKey = new Map(catalog.map((row) => [row.pageKey, row]));

export function consultantPageKey(path: string) {
  const canonical = path.replace(/([^/])\/$/, "$1");
  return byKey.has(canonical) ? canonical : "default";
}

export function readQuestions(row: unknown): ConsultantQuestions | undefined {
  if (!row || typeof row !== "object" || !("question1" in row) || !("question2" in row) || !("question3" in row)) return;
  const { question1, question2, question3 } = row;
  if (typeof question1 !== "string" || typeof question2 !== "string" || typeof question3 !== "string") return;
  const questions: ConsultantQuestions = [question1, question2, question3];
  const normalized = questions.map((text) => text.trim().replace(/\s+/gu, " "));
  if (normalized.every(Boolean) && new Set(normalized).size === 3) return questions;
}

export function localConsultantQuestions(path: string): ConsultantQuestions {
  const row = byKey.get(consultantPageKey(path));
  if (!row) throw new Error("Missing default consultant questions");
  return [row.question1, row.question2, row.question3];
}
