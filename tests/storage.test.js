import test from "node:test";
import assert from "node:assert/strict";

const stored = new Map();
globalThis.localStorage = {
  getItem(key) { return stored.get(key) ?? null; },
  setItem(key, value) { stored.set(key, value); }
};

const { getState, undoState, updateState } = await import("../src/storage.js");

test("undo restores every persisted collection and the last-record summary", () => {
  updateState(state => {
    state.transactions = [{ id: "sale", kind: "sale", amount: 500 }];
    state.jobs = [{ id: "job", chargeAmount: 1200, paidAmount: 0 }];
    state.credits = [{ id: "credit", balance: 300 }];
    state.inventory = [{ id: "stock", quantity: 1, threshold: 2 }];
    state.lastRecord = { type: "sale", amount: 500 };
  }, { undo: false });
  const before = getState();

  updateState(state => {
    state.transactions[0].amount = 0;
    state.jobs[0].paidAmount = 1200;
    state.credits[0].balance = 0;
    state.inventory[0].quantity = 10;
    state.lastRecord = { type: "payment", amount: 1200 };
  });

  assert.equal(undoState(), true);
  assert.deepEqual(getState(), before);
});
