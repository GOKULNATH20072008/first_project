import test from "node:test";
import assert from "node:assert/strict";
import { getAttentionItems, seedDemoServiceJobs } from "../src/attention.js";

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

test("service demo seeding is idempotent and leaves unrelated records untouched", () => {
  const state = { jobs: [], technicians: [], credits: [], inventory: [], transactions: [], settings: {} };

  assert.equal(seedDemoServiceJobs(state), true);
  assert.equal(state.jobs.length, 3);
  assert.equal(state.technicians.length, 1);
  assert.equal(state.jobs.find(job => job.id === "demo-job-ravi").problem, "Not draining");
  assert.equal(state.jobs.filter(job => job.technicianId === "demo-technician").length, 2);
  assert.deepEqual([state.credits.length, state.inventory.length, state.transactions.length], [0, 0, 0]);
  assert.equal(seedDemoServiceJobs(state), false);
  assert.equal(state.jobs.length, 3);
});
