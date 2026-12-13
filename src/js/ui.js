// el('button', {onclick, class}, 'text', child). Strings are always inserted as text, never HTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on') || key === 'value' || key === 'disabled' || key === 'selected') node[key] = value;
    else node.setAttribute(key === 'class' ? 'class' : key, value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

const KEY = 'pawn-up';
const defaults = () => ({
  puzzle: { rating: 400, attempts: 0, solved: 0, streak: 0, bestStreak: 0, seen: [], history: [] },
  rush: { 3: 0, 5: 0 },
  games: [],
  mistakes: [],
  lessons: [],
  stars: {},
  openings: {},
  endgames: [],
  vision: 0,
  updated: 0, // when progress last changed, for syncing
});

// Rejects anything whose shape differs from the defaults (hand-edited storage, bad backup file).
export function validData(data) {
  const base = defaults();
  const kind = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
  const matches = (a, b) => kind(a) === kind(b) && (kind(a) !== 'object' || Object.keys(a).every((k) => matches(a[k], b[k])));
  if (kind(data) !== 'object' || !Object.keys(base).every((k) => !(k in data) || matches(base[k], data[k]))) return false;
  return [...(data.games ?? []), ...(data.mistakes ?? [])].every((entry) => kind(entry) === 'object');
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && validData(data)) return { ...defaults(), ...data };
  } catch { /* unreadable or blocked storage: start fresh */ }
  return defaults();
}

export const store = load();

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch { /* private mode or full: keep playing without saving */ }
}

let listener = () => {};
export const onSave = (fn) => { listener = fn; };

export function save() {
  store.updated = Date.now();
  write();
  listener();
}

// Takes a copy from the account as it is, keeping its timestamp.
export function adoptStore(data) {
  Object.assign(store, defaults(), data);
  write();
}

export function replaceStore(data) {
  Object.assign(store, defaults(), data);
  save();
}
