import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { reserveConsultantBudget, settleConsultantBudget } from "./budget";

test("reservations survive new connections, respect both budgets, and charge missing usage", () => {
  const dir = mkdtempSync(join(tmpdir(), "consultant-budget-"));
  try {
    const db = join(dir, "quota.db");
    const limits = { perMinute: 2, tokensPerDay: 100 };
    const now = Date.UTC(2026, 10, 30, 9);
    const a = reserveConsultantBudget(db, limits, 60, now);
    assert.ok(a);
    assert.equal(reserveConsultantBudget(db, limits, 60, now), null);
    settleConsultantBudget(db, a, 20);
    const b = reserveConsultantBudget(db, limits, 60, now);
    assert.ok(b);
    assert.equal(reserveConsultantBudget(db, limits, 10, now), null);
    assert.equal(reserveConsultantBudget(db, limits, 30, now + 60_000), null);
    assert.ok(reserveConsultantBudget(db, limits, 20, now + 60_000));
    assert.ok(reserveConsultantBudget(db, limits, 60, now + 86_400_000));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
