import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { POST } from "./route";

const history = [
  { role: "user", content: "Какие игры есть для детей?" },
  { role: "assistant", content: "Есть настольная игра с ведущим." },
];
const question = "А с какого возраста?";
const request = (body: unknown = { history, question }) => new Request("http://localhost/api/experiments/website-consultant", {
  method: "POST", body: JSON.stringify(body),
});

test("consultant sends the full snapshot once and resolves only snapshot sources", async (t) => {
  // This test runs in its own node:test process and never uses a provider credential.
  process.env.CLOUDRU_FOUNDATION_API_KEY = "test-only";
  process.env.DEPLOY_ENV = "local";
  const snapshot = await readFile("features/website-consultant/materials.md", "utf8");
  const start = snapshot.indexOf("## S01");
  assert.ok(start > 0);
  assert.doesNotMatch(snapshot, /^https:\/\/ncfg\.ru\/(blog|vacancies)(\/|$)/m);
  let content: unknown;
  let status = 200;
  const outgoing = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://foundation-models.api.cloud.ru/v1/chat/completions");
    assert.equal(init.method, "POST");
    const body = JSON.parse(String(init.body));
    assert.equal(body.model, "GigaChat/GigaChat-4-708B-A41");
    assert.equal(body.messages[0].content, snapshot.slice(0, start));
    assert.ok(body.messages[1].content.includes(snapshot.slice(start)));
    assert.ok(body.messages[1].content.endsWith(history[0].content));
    assert.deepEqual(body.messages.slice(2), [history[1], { role: "user", content: question }]);
    return Response.json({
      choices: [{ message: { content: JSON.stringify(content) }, finish_reason: "stop" }],
      usage: { prompt_tokens: 50, completion_tokens: 10, total_tokens: 60 },
    }, { status });
  });

  for (const [source, url] of [["S17", "history"], ["S20", "rekomendacii"], ["S05", "companies/financial-games"]]) {
    const before = outgoing.mock.callCount();
    content = { kind: "answer", text: "Ответ по материалам.", sources: [source, source] };
    const response = await POST(request());
    assert.equal(response.headers.get("X-Cloudru-Prompt-Tokens"), "50");
    assert.equal(response.headers.get("X-Cloudru-Completion-Tokens"), "10");
    assert.equal(response.headers.get("X-Cloudru-Total-Tokens"), "60");
    const result = await response.json();
    assert.equal(outgoing.mock.callCount(), before + 1);
    assert.equal(result.kind, "answer");
    assert.equal(result.sources.length, 1);
    assert.equal(result.sources[0].url, "https://ncfg.ru/" + url);
    assert.ok(result.sources[0].title);
  }

  for (const sources of [[], ["S05", "S99"], ["https://example.org"]]) {
    content = { kind: "answer", text: "Непроверенный текст.", audience: "individual", sources };
    const result = await (await POST(request())).json();
    assert.equal(result.kind, "missing");
    assert.equal(result.audience, "individual");
    assert.doesNotMatch(result.text, /Непроверенный/);
  }
  content = { kind: "missing", audience: "company" };
  assert.equal((await (await POST(request())).json()).audience, "company");
  content = { kind: "clarify", text: "Для кого нужна программа?" };
  assert.equal((await (await POST(request())).json()).kind, "clarify");
  status = 429;
  assert.equal((await (await POST(request())).json()).kind, "unavailable");
  const before = outgoing.mock.callCount();
  delete process.env.CLOUDRU_FOUNDATION_API_KEY;
  assert.equal((await POST(request())).status, 503);
  assert.equal((await POST(request({ question, history: [{ role: "system", content: "test" }] }))).status, 400);
  assert.equal(outgoing.mock.callCount(), before);
});

test("only paths in the snapshot provide first-question context", async (t) => {
  process.env.CLOUDRU_FOUNDATION_API_KEY = "test-only";
  let messages: { role: string; content: string }[] = [];
  const outgoing = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    messages = JSON.parse(String(init.body)).messages;
    return Response.json({ choices: [{ message: { content: '{"kind":"missing"}' } }] });
  });
  for (const [pagePath, id, audience] of [
    ["/companies/financial-games", "S05", "company"], ["/companies/financial-games/", "S05", "company"],
    ["/individuals", "S18", "individual"], ["/", "S01", "unknown"],
    ["/blog/article", "", "unknown"], ["/vacancies/job", "", "unknown"], ["//", "", "unknown"],
    ["https://other.example/companies/financial-games", "", "unknown"],
    ["/companies/financial-games?untrusted-input", "", "unknown"],
  ]) {
    const firstQuestion = "А для шестилетних?";
    const before = outgoing.mock.callCount();
    const response = await POST(request({ pagePath, question: firstQuestion, history: [] }));
    assert.equal(response.status, 200);
    assert.equal((await response.json()).audience, audience);
    assert.equal(outgoing.mock.callCount(), before + 1);
    assert.equal(messages.length, 2);
    assert.ok(messages[1].content.endsWith(firstQuestion));
    assert.ok(messages[1].content.includes("С 6 лет можно играть с родителями"));
    assert.equal(messages[0].content.match(/Посетитель сейчас на странице (S\d+)\./)?.[1] ?? "", id);
    assert.doesNotMatch(messages[0].content, /other\.example|untrusted-input/);
  }
});

test("validates input limits before contacting the provider", async (t) => {
  process.env.CLOUDRU_FOUNDATION_API_KEY = "test-only";
  const outgoing = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    assert.equal(body.max_tokens, 1024);
    assert.equal(body.stream, false);
    assert.equal(body.messages.length, 6);
    assert.ok(body.messages.every((m: object) => !("name" in m)));
    return Response.json({ choices: [{ message: { content: '{"kind":"missing","audience":"individual"}' } }] });
  });
  for (const invalid of [
    { question: " ", history: [] }, { question: "x".repeat(1001), history: [] },
    { question, history: [...history, ...history, ...history] }, { question, history: history.slice(0, 1) },
    { question, history: [history[1], history[0]] }, { question, history, pagePath: {} },
    { question, history: [{ role: "user", content: "x".repeat(1001) }, history[1]] },
    { question, history: [history[0], { role: "assistant", content: "x".repeat(3001) }] },
  ]) {
    assert.equal((await POST(request(invalid))).status, 400);
  }
  assert.equal(outgoing.mock.callCount(), 0);
  const pair = [{ role: "user", content: "x".repeat(1000), name: "ignore" }, { role: "assistant", content: "x".repeat(3000) }];
  const response = await POST(request({ question: "x".repeat(1000), history: [...pair, ...pair], pagePath: "/companies" }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).audience, "individual");
  assert.equal(outgoing.mock.callCount(), 1);
});

test("propagates timeout and distinguishes provider failures from missing answers", async (t) => {
  process.env.CLOUDRU_FOUNDATION_API_KEY = "test-only";
  const deadline = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => deadline.signal);
  const outgoing = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    deadline.abort(new DOMException("Deadline", "TimeoutError"));
    init.signal?.throwIfAborted();
    return Response.json({ choices: [{ message: { content: '{"kind":"missing"}' } }] });
  });
  const timedOut = await POST(request({ history, question, pagePath: "/companies/financial-games" }));
  assert.deepEqual(timeout.mock.calls[0].arguments, [90_000]);
  assert.equal(timedOut.status, 503);
  const reply = await timedOut.json();
  assert.equal(reply.kind, "unavailable");
  assert.equal(reply.audience, "company");
  timeout.mock.restore();
  outgoing.mock.mockImplementation(async () => Response.json({
    choices: [{ finish_reason: "length", message: { content: '{"kind":"missing"}' } }],
  }));
  assert.equal((await POST(request())).status, 503);
});

test("discards unverified links in a model reply even with a valid source ID", async (t) => {
  process.env.CLOUDRU_FOUNDATION_API_KEY = "test-only";
  t.mock.method(globalThis, "fetch", async () => Response.json({
    choices: [{ message: { content: JSON.stringify({ kind: "answer", sources: ["S05"], text: "Подробнее на https://example.org/" }) } }],
  }));
  const reply = await (await POST(request())).json();
  assert.equal(reply.kind, "missing");
  assert.doesNotMatch(reply.text, /example\.org/);
});

test("stopping a pending question cancels its single provider request", async (t) => {
  process.env.CLOUDRU_FOUNDATION_API_KEY = "test-only";
  const caller = new AbortController();
  let sawCancellation = false;
  const outgoing = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    caller.abort();
    sawCancellation = init.signal?.aborted === true;
    init.signal?.throwIfAborted();
    return Response.json({ choices: [] });
  });
  const result = await POST(new Request(request(), { signal: caller.signal }));
  assert.equal(outgoing.mock.callCount(), 1);
  assert.equal(sawCancellation, true);
  assert.equal(result.status, 503);
});
