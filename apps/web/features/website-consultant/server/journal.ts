import { randomUUID } from "node:crypto";
import { postStrapiWriteJSON } from "@/shared/lib/strapi-write";
import { getConsultationForms, type InputOrigin, type Reply } from "../types";

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

function reportOrigin(body: Record<string, unknown>): InputOrigin | { inputMode: "unknown" } {
  if (body.inputMode === "typed") return { inputMode: "typed" };
  if (body.inputMode === "suggestion" && (body.position === 1 || body.position === 2 || body.position === 3) &&
      (body.surface === "preview" || body.surface === "panel")) {
    return { inputMode: "suggestion", position: body.position, surface: body.surface };
  }
  return { inputMode: "unknown" };
}

export async function recordConsultantTurn(
  body: Record<string, unknown>, startedAt: number, reply: Reply | null
) {
  if (process.env.CONSULTANT_JOURNAL_ENABLED !== "1") return;
  // Tabs opened before the UI update send the previous widget's notice version.
  if (body.journalEnabled !== true && body.journalNoticeVersion !== 1) return;
  let pagePath = "/";
  if (typeof body.pagePath === "string") {
    try {
      const candidate = decodeURI(body.pagePath.split(/[?#]/, 1)[0]);
      if (/^\/(?:[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*\/?)?$/u.test(candidate)) pagePath = candidate;
    } catch { /* Older clients may send a malformed path. */ }
  }
  const safeId = (v: unknown) => typeof v === "string" && uuid.test(v) ? v : randomUUID();
  try {
    const serviceToken = process.env.CONSULTANT_JOURNAL_WRITE_TOKEN;
    if (!serviceToken && process.env.STRAPI_SOURCE !== "local") throw new Error("Missing journal token");
    await postStrapiWriteJSON("/consultant-turns/record", {
      conversationId: safeId(body.conversationId), turnId: safeId(body.turnId),
      startedAt: new Date(startedAt).toISOString(), durationMs: Date.now() - startedAt,
      pagePath, ...reportOrigin(body), question: String(body.question).trim(),
      outcome: reply?.kind ?? "cancelled", reply, formLinks: reply ? getConsultationForms(reply) : [],
    }, { signal: AbortSignal.timeout(1000), serviceToken, redirect: "error" });
  } catch {
    // Upstream errors can include the submitted body; keep application logs text-free.
    console.warn("[consultant] journal_write_failed");
  }
}
