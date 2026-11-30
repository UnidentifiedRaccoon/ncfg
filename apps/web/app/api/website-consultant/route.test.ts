import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { POST } from "./route";

test("public gate, admission, final reply journaling, read-only profile and unavailable CMS", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "consultant-public-"));
  const previous = { ...process.env };
  t.after(() => {
    for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
    rmSync(dir, { recursive: true, force: true });
  });
  Object.assign(process.env, {
    CONSULTANT_PUBLIC_ENABLED: "0", CONSULTANT_JOURNAL_ENABLED: "1", STRAPI_WRITE_MODE: "enabled",
    STRAPI_SOURCE: "local", STRAPI_LOCAL_URL: "http://localhost:1337", STRAPI_LOCAL_WRITE_API_TOKEN: "test",
    CLOUDRU_FOUNDATION_API_KEY: "test", CONSULTANT_BUDGET_DB: join(dir, "quota.db"),
    CONSULTANT_REQUESTS_PER_MINUTE: "5", CONSULTANT_TOKENS_PER_DAY: "2000000",
  });
  const group = randomUUID();
  const request = (journalEnabled = true) => new Request("http://localhost/api/website-consultant", {
    method: "POST", body: JSON.stringify({
      question: "Цена для группы?", history: [], pagePath: "/companies/financial-games", conversationId: group,
      turnId: randomUUID(), inputMode: "suggestion", position: 3, surface: "panel",
      journalEnabled: journalEnabled || undefined,
    }),
  });
  let failWrite = false;
  let providers = 0;
  const turns: Record<string, unknown>[] = [];
  const outgoing = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.startsWith("https://foundation-models.")) {
      providers++;
      assert.doesNotMatch(String(init.body), /journalEnabled|journalNoticeVersion|conversationId|turnId|inputMode/);
      return Response.json({ choices: [{message:{content: JSON.stringify({
        kind: "answer", text: "Неподтверждённый результат", sources: ["S99"],
      })}}], usage: {total_tokens: 1234} });
    }
    assert.equal(url, "http://localhost:1337/api/consultant-turns/record");
    assert.ok(init.signal);
    turns.push(JSON.parse(String(init.body)));
    return Response.json(failWrite ? {error:{message:"private detail"}} : {data:{status:"recorded"}}, {status:failWrite ? 503 : 200});
  });
  assert.equal((await POST(request())).status, 404);
  assert.equal(outgoing.mock.callCount(), 0);
  process.env.CONSULTANT_PUBLIC_ENABLED = "1";
  const reply = await (await POST(request())).json();
  assert.equal(reply.kind, "missing");
  assert.deepEqual(turns[0].reply, reply);
  assert.equal(turns[0].conversationId, group);
  assert.equal(turns[0].outcome, "missing");
  assert.equal(turns[0].position, 3);
  assert.deepEqual(turns[0].formLinks, [{title:"Оставить заявку на консультацию",url:"/consultation?audience=company"}]);
  failWrite = true;
  assert.deepEqual(await (await POST(request())).json(), reply);
  assert.equal(turns.length, 2);
  await POST(request(false));
  process.env.STRAPI_WRITE_MODE = "disabled";
  await POST(request());
  process.env.CONSULTANT_JOURNAL_ENABLED = "0";
  await POST(request());
  assert.equal(turns.length, 2);
  process.env.CONSULTANT_JOURNAL_ENABLED = "1";
  process.env.STRAPI_WRITE_MODE = "enabled";
  assert.equal((await POST(request())).status, 429);
  assert.equal(turns.length, 2);
  assert.equal(providers, 5);
  process.env.CONSULTANT_PUBLIC_ENABLED = "0";
  assert.equal((await POST(request())).status, 404);
});

test("records cancelled and timed out requests separately and bounds the wait for the journal", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "consultant-timeout-"));
  const env = {
    CONSULTANT_PUBLIC_ENABLED: "1", CONSULTANT_JOURNAL_ENABLED: "1", CLOUDRU_FOUNDATION_API_KEY: "test",
    CONSULTANT_BUDGET_DB: join(dir, "quota.db"), STRAPI_SOURCE: "local", STRAPI_WRITE_MODE: "enabled",
    STRAPI_LOCAL_URL: "http://localhost:1337", STRAPI_LOCAL_WRITE_API_TOKEN: "test",
  };
  const previous = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  t.after(() => {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    rmSync(dir, { recursive: true, force: true });
  });
  const caller = new AbortController();
  const expired = AbortSignal.abort(new DOMException("timeout", "TimeoutError"));
  const deadlines: number[] = [];
  t.mock.method(AbortSignal, "timeout", (ms: number) => { deadlines.push(ms); return expired; });
  let providerCalls = 0;
  const outcomes: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.startsWith("https://foundation-models.")) {
      if (++providerCalls === 1) caller.abort();
    } else {
      const turn = JSON.parse(String(init.body));
      outcomes.push(turn.outcome);
      assert.equal(turn.pagePath, "/blog/дети");
      if (turn.outcome === "cancelled") assert.equal(turn.reply, null);
      else assert.equal(turn.reply.kind, "unavailable");
    }
    init.signal!.throwIfAborted();
    throw new Error("Missing deadline");
  });
  for (const signal of [caller.signal, undefined]) {
    const r = await POST(new Request("http://localhost/api/website-consultant", { method: "POST", signal,
      body: JSON.stringify({ question: "Тест", history: [], pagePath: "/blog/%D0%B4%D0%B5%D1%82%D0%B8?preview=1", journalNoticeVersion: 1 }),
    }));
    assert.equal(r.status, 503);
    assert.equal((await r.json()).kind, "unavailable");
  }
  assert.equal(providerCalls, 2);
  assert.deepEqual(outcomes, ["cancelled", "unavailable"]);
  assert.deepEqual(deadlines, [90_000, 1000, 90_000, 1000]);
});
