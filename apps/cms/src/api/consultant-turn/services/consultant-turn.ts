import { isDeepStrictEqual } from "node:util";
import { errors } from "@strapi/utils";

const uid = "api::consultant-turn.consultant-turn";
const table = "consultant_turns";
export const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
const modes = ["typed", "suggestion", "unknown"];
const outcomes = ["answer", "clarify", "missing", "unavailable", "cancelled"];
const audiences = ["company", "individual", "unknown"];
const formUrls = [
  "/consultation",
  "/consultation?audience=company",
  "/consultation?audience=individual",
  // Older turns retain the form link the visitor actually saw.
  "/companies#lead-form",
  "/individuals#lead-form",
];
const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const oneOf = (v: unknown, allowed: string[]): v is string => typeof v === "string" && allowed.includes(v);
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isPath = (v: unknown) => isText(v, 2048) && /^\/(?:[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*\/?)?$/u.test(v);

function parseLinks(value: unknown, forms: boolean) {
  if (!Array.isArray(value) || value.length > (forms ? 2 : 20)) return null;
  const links: {title: string; url: string}[] = [];
  for (const link of value) {
    if (!isObject(link) || !isText(link.title, 300) || typeof link.url !== "string") return null;
    if (forms ? !formUrls.includes(link.url) : !(link.url.startsWith("https://ncfg.ru/") && isPath(link.url.slice("https://ncfg.ru".length)))) return null;
    links.push({ title: link.title, url: link.url });
  }
  return links;
}

function parseReply(value: unknown, outcome: string) {
  if (!isObject(value) || value.kind !== outcome || !isText(value.text, 3000)) return null;
  if (outcome === "answer") {
    const sources = parseLinks(value.sources, false);
    return sources?.length ? { kind: outcome, text: value.text, sources } : null;
  }
  if (outcome === "clarify") return { kind: outcome, text: value.text };
  if (oneOf(value.audience, audiences)) return { kind: outcome, text: value.text, audience: value.audience };
  return null;
}

function parse(body: unknown) {
  if (!isObject(body) || !isText(body.turnId, 36) || !uuid.test(body.turnId) ||
      !isText(body.conversationId, 36) || !uuid.test(body.conversationId) || !isText(body.question, 1000) ||
      !isPath(body.pagePath) || !oneOf(body.inputMode, modes) || !oneOf(body.outcome, outcomes) ||
      !isText(body.startedAt, 32) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(body.startedAt) || !Number.isFinite(Date.parse(body.startedAt)) ||
      typeof body.durationMs !== "number" || !Number.isInteger(body.durationMs) || body.durationMs < 0 || body.durationMs > 2147483647) return null;
  if (body.inputMode === "suggestion") {
    if (typeof body.position !== "number" || ![1, 2, 3].includes(body.position) || !oneOf(body.surface, ["preview", "panel"])) return null;
  } else if (body.position != null || body.surface != null) return null;
  const reply = parseReply(body.reply, body.outcome);
  if (body.outcome === "cancelled" ? body.reply !== null : !reply) return null;
  const formLinks = parseLinks(body.formLinks, true);
  if (!formLinks || (formLinks.length && !["missing", "unavailable"].includes(body.outcome))) return null;
  return {
    turnId: body.turnId.toLowerCase(), conversationId: body.conversationId.toLowerCase(),
    startedAt: new Date(body.startedAt).toISOString(), durationMs: body.durationMs, pagePath: body.pagePath,
    inputMode: body.inputMode, position: body.position ?? null, surface: body.surface ?? null,
    question: body.question, outcome: body.outcome, reply, formLinks,
  };
}

function pagination(query: Record<string, unknown>) {
  const page = Number(query.page ?? 1);
  const pageSize = Number(query.pageSize ?? 25);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new errors.ValidationError("Некорректная страница.");
  }
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export default ({ strapi }) => ({
  parse,
  async record(turn: NonNullable<ReturnType<typeof parse>>) {
    const docs = strapi.documents(uid);
    try {
      await docs.create({ data: turn });
      return true;
    } catch (err) {
      // The database unique index arbitrates concurrent deliveries of the same turn.
      const existing = await docs.findFirst({ filters: { turnId: turn.turnId } });
      if (!existing) throw err;
      return isDeepStrictEqual(parse(existing), turn);
    }
  },
  async list(query) {
    const { page, pageSize, offset } = pagination(query);
    const db = strapi.db.connection;
    const matched = db(table).distinct("conversation_id");
    for (const [key, column, valid] of [
      ["pagePath", "page_path", isPath(query.pagePath)],
      ["inputMode", "input_mode", modes.includes(query.inputMode)],
      ["outcome", "outcome", outcomes.includes(query.outcome)],
    ] as const) {
      if (query[key] === undefined) continue;
      if (!valid) throw new errors.ValidationError("Некорректный фильтр.");
      matched.where(column, query[key]);
    }
    // Select matching conversations first, then summarize all their turns.
    const ranked = db(table).whereIn("conversation_id", matched.clone()).select("conversation_id",
      db.raw("min(started_at) over part as started_at, max(started_at) over part as activity, count(*) over part as turns"),
      db.raw("first_value(page_path) over first_turn as page_path, first_value(question) over first_turn as question"),
      db.raw("first_value(outcome) over last_turn as outcome"))
      .toSQL();
    const windows = " window part as (partition by conversation_id), first_turn as (partition by conversation_id order by started_at, turn_id), last_turn as (partition by conversation_id order by started_at desc, turn_id desc)";
    const [count, rows] = await Promise.all([
      db.from(matched.as("matched")).count("* as total").first(),
      db.distinct("*").from(db.raw("(" + ranked.sql + windows + ") as summary", ranked.bindings))
        .orderBy([{ column: "activity", order: "desc" }, { column: "conversation_id", order: "asc" }]).offset(offset).limit(pageSize),
    ]);
    return { data: rows.map(row => ({
      conversationId: row.conversation_id, startedAt: new Date(row.started_at).toISOString(),
      pagePath: row.page_path, question: row.question, turns: Number(row.turns), outcome: row.outcome,
    })), pagination: { page, pageSize, total: Number(count.total) } };
  },
  async detail(conversationId, query) {
    if (!uuid.test(conversationId)) throw new errors.ValidationError("Некорректный идентификатор.");
    const { page, pageSize, offset } = pagination(query);
    const docs = strapi.documents(uid);
    const filters = { conversationId };
    const [rows, total] = await Promise.all([
      docs.findMany({ filters, sort: ["startedAt:asc", "turnId:asc"], start: offset, limit: pageSize }),
      docs.count({ filters }),
    ]);
    if (!total) throw new errors.NotFoundError("Диалог не найден.");
    return { data: rows.map(parse), pagination: { page, pageSize, total } };
  },
});
