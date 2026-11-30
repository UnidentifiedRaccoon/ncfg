import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  HISTORY_LIMIT, QUESTION_LIMIT, unavailable,
  type Audience, type Message, type Reply, type Source,
} from "@/features/website-consultant/types";

import { getPublicBudget, reserveConsultantBudget, settleConsultantBudget } from "./budget";
import { recordConsultantTurn } from "./journal";

const model = "GigaChat/GigaChat-4-708B-A41";
const maxTokens = 1024;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMessage(value: unknown): value is Message {
  return record(value) && (value.role === "user" || value.role === "assistant") &&
    typeof value.content === "string" && value.content.trim().length > 0 &&
    value.content.length <= (value.role === "user" ? QUESTION_LIMIT : 3000);
}

function missing(audience: Audience): Reply {
  return { kind: "missing", text: "В материалах сайта не нашлось подтверждённого ответа на этот вопрос.", audience };
}

function parseReply(content: string, sources: Map<string, Source>, pageAudience: Audience): Reply {
  const value: unknown = JSON.parse(content.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ""));
  if (!record(value)) throw new Error("Invalid reply");
  const audience = value.audience === "company" || value.audience === "individual" ? value.audience : pageAudience;
  if (value.kind === "missing") return missing(audience);
  if (typeof value.text !== "string" || !value.text.trim() || value.text.length > 3000) throw new Error("Invalid text");
  if (/https?:\/\/|\bwww\.|\[[^\]]*\]\(/iu.test(value.text)) return missing(audience);
  if (value.kind === "clarify") {
    if (!value.text.trim().endsWith("?") || /[.!?]\s+\S/u.test(value.text.trim())) return missing(audience);
    return { kind: "clarify", text: value.text.trim() };
  }
  if (value.kind !== "answer") throw new Error("Invalid reply kind");
  if (!Array.isArray(value.sources) || !value.sources.length) return missing(audience);
  const verified = new Set<Source>();
  for (const id of value.sources) {
    const source = sources.get(id);
    if (!source) return missing(audience);
    verified.add(source);
  }
  return { kind: "answer", text: value.text.trim(), sources: [...verified] };
}

export async function handleConsultantRequest(request: Request, scope: "public" | "experiment"): Promise<Response> {
  if (scope === "public" && process.env.CONSULTANT_PUBLIC_ENABLED !== "1") {
    return new Response(null, { status: 404 });
  }
  const startedAt = Date.now();
  const body: unknown = await request.json().catch(() => null);
  if (!record(body) || typeof body.question !== "string" || !body.question.trim() ||
      body.question.length > QUESTION_LIMIT || !Array.isArray(body.history) ||
      (body.pagePath !== undefined && (typeof body.pagePath !== "string" || body.pagePath.length > 2048)) ||
      body.history.length > HISTORY_LIMIT || body.history.length % 2 !== 0 ||
      !body.history.every((message, i) => isMessage(message) && message.role === (i % 2 === 0 ? "user" : "assistant"))) {
    return Response.json({ error: "Проверьте текст вопроса." }, { status: 400 });
  }

  const input = body;
  const headers = new Headers({ "Cache-Control": "no-store" });
  let admitted = false;
  async function finish(reply: Reply, status = 200) {
    if (admitted) await recordConsultantTurn(input, startedAt, request.signal.aborted ? null : reply);
    return Response.json(reply, { headers, status });
  }
  const key = process.env.CLOUDRU_FOUNDATION_API_KEY;
  if (!key) return finish(unavailable, 503);
  let pageAudience: Audience = "unknown";
  try {
    const snapshot = await readFile(path.join(process.cwd(), "features/website-consultant/materials.md"), "utf8");
    const start = snapshot.search(/^## S\d+ — /m);
    if (start < 0) throw new Error("Empty snapshot");
    const materials = snapshot.slice(start);
    const sources = new Map<string, Source>();
    // Only a canonical path present in the local snapshot may identify a page.
    let currentSource: string | undefined;
    for (const match of materials.matchAll(/^## (S\d+) — (.+)\r?\n(https:\/\/ncfg\.ru\/[a-zA-Z0-9/-]*)\s*$/gm)) {
      sources.set(match[1], { title: match[2].trim(), url: match[3] });
      const pagePath = new URL(match[3]).pathname;
      if (body.pagePath === pagePath || (pagePath !== "/" && body.pagePath === pagePath + "/")) {
        currentSource = match[1];
        const section = pagePath.split("/")[1];
        if (section === "companies") pageAudience = "company";
        if (section === "individuals") pageAudience = "individual";
      }
    }
    // Keep the provider's user/assistant turn order even for the first question.
    const messages: Message[] = body.history.map(({ role, content }: Message) => ({ role, content }));
    messages.push({ role: "user", content: body.question.trim() });
    messages[0] = { role: "user", content: `Материалы сайта НЦФГ:\n\n${materials}\n\nВопрос посетителя:\n${messages[0].content}` };
    const payload = JSON.stringify({ model, max_tokens: maxTokens, stream: false, messages: [
        { role: "system", content: currentSource
          ? `${snapshot.slice(0, start)}\nПосетитель сейчас на странице ${currentSource}. Учитывай её тему в последнем вопросе, в том числе в первом сообщении без истории.`
          : snapshot.slice(0, start) },
        ...messages,
    ] });
    let reservation: { path: string; id: string } | undefined;
    if (scope === "public" || process.env.NODE_ENV === "production") {
      try {
        const limits = getPublicBudget();
        // Account conservatively before dispatch, including room for preview reasoning.
        const reserve = Buffer.byteLength(payload) + 8192;
        const id = reserveConsultantBudget(limits.path, limits, reserve);
        if (!id) return Response.json({ ...unavailable, audience: pageAudience }, { headers, status: 429 });
        reservation = { path: limits.path, id };
      } catch {
        console.warn("[consultant] quota_unavailable");
        return Response.json({ ...unavailable, audience: pageAudience }, { headers, status: 503 });
      }
    }
    admitted = true;
    const response = await fetch("https://foundation-models.api.cloud.ru/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: payload,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
    });
    if (!response.ok) throw new Error("Provider unavailable");
    const result = await response.json();
    if (reservation && typeof result?.usage?.total_tokens === "number") {
      // Failure to reconcile keeps the original reservation in the ledger.
      try { settleConsultantBudget(reservation.path, reservation.id, result.usage.total_tokens); }
      catch { console.warn("[consultant] quota_settlement_failed"); }
    }
    if (process.env.DEPLOY_ENV === "local" && record(result?.usage)) {
      for (const field of ["prompt_tokens", "completion_tokens", "total_tokens"] as const) {
        const count = result.usage[field];
        if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0) {
          headers.set(`X-Cloudru-${field.replace("_", "-")}`, String(count));
        }
      }
      console.info("[consultant] Cloud.ru usage", Object.fromEntries(headers));
    }
    const content = result?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || result.choices[0].finish_reason === "length") throw new Error("Incomplete response");
    return finish(parseReply(content, sources, pageAudience));
  } catch {
    return finish({ ...unavailable, audience: pageAudience }, 503);
  }
}
