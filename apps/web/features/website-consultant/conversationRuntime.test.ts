import assert from "node:assert/strict";
import test from "node:test";
import type { ThreadMessage } from "@assistant-ui/react";
import { consultantAdapter, restoreConversation } from "./conversationRuntime";
import { createConsultantTurn, turnsStorageKey } from "./consultantSession";
import { getConsultationForms, type ConsultantScope } from "./types";
import { trackConsultant, trackSuggestion } from "./consultantAnalytics";

const pagePath = "/companies/financial-games";
const question = "Одинаковый синтетический текст";
function message(custom: Record<string, unknown>): ThreadMessage {
  return {
    id: crypto.randomUUID(), createdAt: new Date(), role: "user", attachments: [],
    content: [{ type: "text", text: question }], metadata: { custom },
  };
}
function run(messages: ThreadMessage[], signal: AbortSignal, journal: boolean, scope: ConsultantScope) {
  return consultantAdapter(pagePath, scope, journal).run({
    messages, context: {}, runConfig: {}, abortSignal: signal,
    unstable_getMessage: () => messages[messages.length - 1],
  });
}

test("each click or typed submission supplies its own origin, id and recording notice", async t => {
  const calls: { url: string; data: Record<string, unknown> }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, data: JSON.parse(String(init.body)) });
    return Response.json({ kind: "clarify", text: "Какой формат?" });
  });
  const first = createConsultantTurn("public", { inputMode: "suggestion", surface: "preview", position: 1 });
  const second = createConsultantTurn("public", { inputMode: "typed" });
  const third = createConsultantTurn("experiment", { inputMode: "suggestion", surface: "panel", position: 3 });
  const controller = new AbortController();
  await run([message(first)], controller.signal, true, "public");
  await run([message(first), message(second)], controller.signal, false, "public");
  await run([message(third)], controller.signal, true, "experiment");
  assert.equal(first.conversationId, second.conversationId);
  assert.notEqual(first.conversationId, third.conversationId);
  assert.notEqual(first.turnId, second.turnId);
  assert.deepEqual(calls[0], { url: "/api/website-consultant", data: { question, history: [], pagePath, ...first, journalNoticeVersion: 1 } });
  assert.deepEqual(calls[1], { url: "/api/website-consultant", data: { question, history: [], pagePath, ...second } });
  assert.deepEqual(calls[2], { url: "/api/experiments/website-consultant", data: { question, history: [], pagePath, ...third, journalNoticeVersion: 1 } });
});

test("cancelled response is discarded even when the mock transport finishes", async t => {
  const ctl = new AbortController();
  t.mock.method(globalThis, "fetch", async () => {
    ctl.abort();
    return Response.json({ kind: "clarify", text: "Ответ после отмены?" });
  });
  await assert.rejects(async () => { await run([message({})], ctl.signal, false, "experiment"); }, { name: "AbortError" });
});

test("legacy transcript restores as history with sources, without importing any journal records", t => {
  const reply = { kind: "answer", text: "Ответ", sources: [{ title: "Игры", url: "https://ncfg.ru/companies/financial-games" }] };
  const legacy = JSON.stringify([{ questionId: "q1", answerId: "a1", question, reply }]);
  t.mock.method(globalThis, "fetch", () => { assert.fail("restore must never contact the journal or model"); });
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: (key: string) => key === turnsStorageKey("experiment") ? legacy : null,
  } });
  try {
    const restored = restoreConversation("experiment");
    assert.deepEqual(restored.map(row => row.id), ["q1", "a1"]);
    assert.deepEqual(restored[1].metadata?.custom?.reply, reply);
    assert.deepEqual(restoreConversation("public"), []);
  } finally {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

test("analytics carries only closed section values and latency bands; experiments are silent", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  const calls: unknown[][] = [];
  const id = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID;
  process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID = "123";
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    location: { pathname: "/companies" }, ym: (...args: unknown[]) => calls.push(args), dispatchEvent() {},
  } });
  try {
    trackConsultant("experiment", "shown", "/blog/private-segment");
    trackConsultant("public", "answer", "/blog/private-segment", 7301);
    trackSuggestion("public", "shown", "/blog/private-segment", 1, "preview");
    trackSuggestion("public", "chosen", pagePath, 3, "panel");
    assert.deepEqual(calls, [
      [123, "reachGoal", "consultant_answer", { section: "blog", entry_section: "blog", wait: "5_to_15s" }],
      [123, "reachGoal", "consultant_suggestion_shown", { section: "blog", page_key: "default", position: 1, surface: "preview" }],
      [123, "reachGoal", "consultant_suggestion", { section: "companies", page_key: pagePath, position: 3, surface: "panel" }],
    ]);
  } finally {
    if (id) process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID = id;
    else delete process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID;
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("UI and journal offer exactly the forms corresponding to the final reply", () => {
  const missing = { kind: "missing", text: "Нет цены", audience: "unknown" } as const;
  const title = "Оставить заявку на консультацию";
  const company = { title, url: "/consultation?audience=company" };
  const individual = { title, url: "/consultation?audience=individual" };
  assert.deepEqual(getConsultationForms(missing), [{ title, url: "/consultation" }]);
  assert.deepEqual(getConsultationForms({ ...missing, audience: "company" }), [company]);
  assert.deepEqual(getConsultationForms({ ...missing, kind: "unavailable", audience: "individual" }), [individual]);
  assert.deepEqual(getConsultationForms({ kind: "clarify", text: "Кому?" }), []);
});
