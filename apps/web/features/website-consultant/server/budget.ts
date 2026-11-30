import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";

interface Limits {
  perMinute: number;
  tokensPerDay: number;
}

function openLedger(path: string) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout = 2000");
  return db;
}

// All workers of a single-host pilot share this file. It contains only counters.
export function reserveConsultantBudget(path: string, limits: Limits, reserve: number, now = Date.now()) {
  const db = openLedger(path);
  try {
    db.exec("CREATE TABLE IF NOT EXISTS usage (id TEXT PRIMARY KEY, started INTEGER NOT NULL, tokens INTEGER NOT NULL)");
    db.exec("BEGIN IMMEDIATE");
    const midnight = new Date(now).setUTCHours(0, 0, 0, 0);
    const minuteAgo = now - 60_000;
    db.prepare("DELETE FROM usage WHERE started < ?").run(Math.min(midnight, minuteAgo));
    const used = db.prepare(`SELECT
      COUNT(CASE WHEN started > ? THEN 1 END) AS requests,
      COALESCE(SUM(CASE WHEN started >= ? THEN tokens END), 0) AS tokens FROM usage`).get(minuteAgo, midnight);
    if (Number(used?.requests) >= limits.perMinute || Number(used?.tokens) + reserve > limits.tokensPerDay) {
      db.exec("COMMIT");
      return null;
    }
    const id = randomUUID();
    db.prepare("INSERT INTO usage VALUES (?, ?, ?)").run(id, now, reserve);
    db.exec("COMMIT");
    return id;
  } finally {
    db.close();
  }
}

export function settleConsultantBudget(path: string, id: string, tokens: number) {
  if (!Number.isSafeInteger(tokens) || tokens <= 0) return;
  const db = openLedger(path);
  try {
    db.prepare("UPDATE usage SET tokens = ? WHERE id = ?").run(tokens, id);
  } finally {
    db.close();
  }
}

function positiveLimit(name: string, fallback: number) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error("Invalid consultant budget");
  return value;
}

export function getPublicBudget() {
  const path = process.env.CONSULTANT_BUDGET_DB;
  if (!path?.startsWith("/") || path === "/") throw new Error("Consultant budget storage is not configured");
  return {
    path,
    perMinute: positiveLimit("CONSULTANT_REQUESTS_PER_MINUTE", 12),
    tokensPerDay: positiveLimit("CONSULTANT_TOKENS_PER_DAY", 2_000_000),
  };
}
