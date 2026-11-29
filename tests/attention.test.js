import test from "node:test";
import assert from "node:assert/strict";
import { getAttentionItems, seedDemoData } from "../src/attention.js";

const hour = 60 * 60 * 1000;
const day = 24 * hour;

test("flags unassigned, stale, unreported, overdue, and payment-unreported records", () => {
  const now = Date.now();
  const state = {
    settings: { interfaceLanguage: "en" },
    jobs: [
      { id: "new", customerName: "Asha", status: "new", createdAt: new Date(now - 72 * hour).toISOString() },
      { id: "assigned", customerName: "Kiran", status: "assigned", createdAt: new Date(now - 48 * hour).toISOString(), updatedAt: new Date(now - 36 * hour).toISOString() },
      { id: "completed", customerName: "Meena", status: "completed", createdAt: new Date(now - day).toISOString(), paymentReportedAt: null }
    ],
    credits: [{ id: "credit", customerName: "Arun", balance: 500, updatedAt: new Date(now - 8 * day).toISOString() }]
  };

  const items = getAttentionItems(state, now);
  assert.deepEqual(new Set(items.map(item => item.kind)), new Set([
    "unassigned", "open_too_long", "no_report", "payment_not_reported", "credit_overdue"
  ]));
});

test("demo seeding is idempotent and uses stable record ids", () => {
  const state = { jobs: [], technicians: [], credits: [], inventory: [], transactions: [], settings: {} };
  let nextId = 0;
  const makeId = prefix => `${prefix}-${nextId++}`;

  assert.equal(seedDemoData(state, makeId), true);
  const counts = [state.jobs.length, state.technicians.length, state.credits.length, state.inventory.length, state.transactions.length];
  assert.equal(seedDemoData(state, makeId), false);
  assert.deepEqual([state.jobs.length, state.technicians.length, state.credits.length, state.inventory.length, state.transactions.length], counts);
});
