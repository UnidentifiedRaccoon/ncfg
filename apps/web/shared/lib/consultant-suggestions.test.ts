import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getConsultantSuggestions } from "../api/consultant-suggestions";
import { localConsultantQuestions, readQuestions } from "../data/consultant-questions";
import catalog from "../data/consultant-suggestions.json";

test("seed matches the 20 allowed sources, titles and default set", () => {
  const snapshot = readFileSync(new URL("../../features/website-consultant/materials.md", import.meta.url), "utf8");
  const expected = new Map(Array.from(snapshot.matchAll(/^## S\d+ — (.+)\nhttps:\/\/ncfg\.ru(\/[^\n]*)$/gm),
    ([, title, path]) => [path, title]));
  assert.equal(expected.size, 20);
  assert.equal(catalog.length, 21);
  assert.equal(new Set(catalog.map((row) => row.pageKey)).size, 21);
  for (const row of catalog) {
    if (row.pageKey !== "default") assert.equal(row.title, expected.get(row.pageKey));
    assert.ok(readQuestions(row));
  }
});

test("published page and default are fetched together, preserve order and typography, with whole-set fallback", async (t) => {
  const savedSource = process.env.STRAPI_SOURCE;
  const savedUrl = process.env.STRAPI_LOCAL_URL;
  const savedToken = process.env.STRAPI_LOCAL_API_TOKEN;
  Object.assign(process.env, { STRAPI_SOURCE: "local", STRAPI_LOCAL_URL: "http://localhost:1337", STRAPI_LOCAL_API_TOKEN: "synthetic" });
  t.after(() => {
    for (const [key, value] of [["STRAPI_SOURCE", savedSource], ["STRAPI_LOCAL_URL", savedUrl], ["STRAPI_LOCAL_API_TOKEN", savedToken]] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const page = "/companies/financial-games";
  const general = { pageKey: "default", question1: "Кто?", question2: "Когда?", question3: "Что?" };
  const games = { ...general, pageKey: page, question1: "Что за игры?" };
  let data = [general, games];
  let url = "";
  const reader = t.mock.method(global, "fetch", async (input: RequestInfo | URL) => {
    url = String(input);
    return Response.json({ data });
  });
  assert.deepEqual(await getConsultantSuggestions(page + "/"), [games.question1, games.question2, games.question3]);
  const params = new URL(url).searchParams;
  assert.equal(params.get("filters[pageKey][$in][0]"), page);
  assert.equal(params.get("filters[pageKey][$in][1]"), "default");
  assert.equal(params.get("status"), "published");
  assert.equal(reader.mock.callCount(), 1);
  const defaultQuestions = [general.question1, general.question2, general.question3];
  data = [general, { ...games, question2: "  Что   за игры?  " }];
  assert.deepEqual(await getConsultantSuggestions(page), defaultQuestions);
  data = [general];
  for (const path of [page, "/blog/article", "/vacancies/123", "/other"]) assert.deepEqual(await getConsultantSuggestions(path), defaultQuestions);
  data = [];
  assert.deepEqual(await getConsultantSuggestions(page), localConsultantQuestions("default"));
  reader.mock.mockImplementation(async () => { throw new Error("offline"); });
  assert.deepEqual(await getConsultantSuggestions(page), localConsultantQuestions(page));
  assert.deepEqual(await getConsultantSuggestions("/blog/article"), localConsultantQuestions("default"));
});
