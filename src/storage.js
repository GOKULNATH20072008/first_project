const STORAGE_KEY = "vaanibiz.prototype.v1";
const EMPTY_STATE = {
  transactions: [],
  jobs: [],
  technicians: [],
  credits: [],
  inventory: [],
  settings: { interfaceLanguage: "en", dateRange: "today" },
  lastRecord: null
};

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

function readStored() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { state: copy(EMPTY_STATE), undoStack: [] };
  let stored;
  try {
    stored = JSON.parse(raw);
  } catch {
    throw new Error("Saved VaaniBiz data is unreadable. Export is not possible until the local data is repaired or cleared.");
  }
  if (!stored || !stored.state || !Array.isArray(stored.state.transactions) || !Array.isArray(stored.state.jobs)) {
    throw new Error("Saved VaaniBiz data has an unsupported format. Clear local data to start fresh.");
  }
  return {
    state: {
      ...copy(EMPTY_STATE),
      ...stored.state,
      settings: {
        interfaceLanguage: stored.state.settings?.interfaceLanguage || EMPTY_STATE.settings.interfaceLanguage,
        dateRange: stored.state.settings?.dateRange || EMPTY_STATE.settings.dateRange
      }
    },
    undoStack: Array.isArray(stored.undoStack) ? stored.undoStack.slice(-20) : []
  };
}

let loaded;
let initialError = "";
try {
  loaded = readStored();
} catch (error) {
  loaded = { state: copy(EMPTY_STATE), undoStack: [] };
  initialError = error.message;
}
let currentState = loaded.state;
let undoStack = loaded.undoStack;

function persist(nextState, nextUndoStack) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: nextState, undoStack: nextUndoStack }));
  } catch (error) {
    throw new Error(`Could not save to this device: ${error.message}`);
  }
  currentState = nextState;
  undoStack = nextUndoStack;
}

export function getState() {
  return copy(currentState);
}

export function getStorageError() {
  return initialError;
}

export function updateState(mutator, options = {}) {
  const next = copy(currentState);
  mutator(next);
  const nextUndoStack = options.undo === false ? undoStack : [...undoStack, copy(currentState)].slice(-20);
  persist(next, nextUndoStack);
  return getState();
}

export function canUndo() {
  return undoStack.length > 0;
}

export function undoState() {
  if (!canUndo()) return false;
  const restored = undoStack[undoStack.length - 1];
  const nextUndoStack = undoStack.slice(0, -1);
  persist(copy(restored), nextUndoStack);
  return true;
}

export function resetState() {
  persist(copy(EMPTY_STATE), []);
}

export function makeId(prefix = "record") {
  const randomPart = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${randomPart}`;
}
