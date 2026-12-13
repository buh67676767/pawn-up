// Pure functions only (no DOM), so tests can run them in node.

export const toUci = (m) => m.from + m.to + (m.promotion || '');
export const fromUci = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

// Engine scores are from the side to move; everything in the app is from White's side.
export const whiteScore = (score, turn) => (turn === 'w' ? score : -score);
export const mateToCp = (mate) => (mate > 0 ? 10000 - mate : -10000 - mate);

// False when the side that just moved is still in check, which crashes the engine.
export function isReachable(chess) {
  const waiting = chess.turn() === 'w' ? 'b' : 'w';
  const king = chess.board().flat().find((p) => p?.type === 'k' && p.color === waiting);
  return !chess.isAttacked(king.square, chess.turn());
}

// Lichess's centipawn to win-chance curve (0-100, White).
export const winChance = (cp) => 100 / (1 + Math.exp(-0.00368208 * cp));

export function classify(loss, playedBest) {
  if (playedBest) return 'best';
  if (loss < 2) return 'excellent';
  if (loss < 5) return 'good';
  if (loss < 10) return 'inaccuracy';
  if (loss < 20) return 'mistake';
  return 'blunder';
}

export const moveAccuracy = (loss) =>
  Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

// How many of the game's first moves follow a known line, and that line's name.
export function bookMoves(sans, openings) {
  let plies = 0;
  let name = null;
  for (const opening of openings) {
    const line = opening.line.split(' ');
    let n = 0;
    while (n < sans.length && sans[n] === line[n]) n++;
    if (n > plies) { plies = n; name = opening.name; }
  }
  return { plies, name: plies >= 3 ? name : null };
}

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// True when the move leaves a knight or better to be taken for at least two points less than it cost.
// `after` is a chess.js position following the move.
export function isSacrifice(move, after) {
  if (move.piece === 'p' || move.piece === 'k' || move.promotion) return false;
  if (VALUE[move.piece] - (VALUE[move.captured] || 0) < 2) return false;
  return after.moves({ verbose: true }).filter((reply) => reply.to === move.to).some((reply) => {
    if (VALUE[reply.piece] < VALUE[move.piece]) return true;
    after.move(reply);
    const defended = after.moves({ verbose: true }).some((again) => again.to === move.to);
    after.undo();
    return !defended;
  });
}

// evals[i] is the White centipawn score before move i; evals has one more entry than moves.
// seconds[i] is the score of the engine's second choice there, sacrifices[i] comes from isSacrifice.
export function reviewGame(moves, evals, bestMoves, { seconds = [], sacrifices = [], bookPlies = 0 } = {}) {
  const review = [];
  moves.forEach((m, i) => {
    const forMover = (cp) => (m.color === 'w' ? winChance(cp) : 100 - winChance(cp));
    const before = forMover(evals[i]);
    const after = forMover(evals[i + 1]);
    const loss = Math.max(0, before - after);
    const best = toUci(m) === bestMoves[i];
    let label = classify(loss, best);
    if (i < bookPlies) label = 'book';
    else if (sacrifices[i] && (best || loss < 2) && after >= 45 && before <= 95) label = 'brilliant';
    else if (best && !m.captured && seconds[i] != null && before - forMover(seconds[i]) >= 15) label = 'great';
    // Handing back the chance the opponent just gave.
    else if (loss >= 10 && i > 0 && review[i - 1].loss >= 10) label = 'miss';
    review.push({ color: m.color, loss, label, accuracy: label === 'book' ? 100 : moveAccuracy(loss) });
  });
  return review;
}

export const average = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

const union = (a, b) => [...new Set([...a, ...b])];
const highest = (a, b) => Object.fromEntries(union(Object.keys(a), Object.keys(b)).map((k) => [k, Math.max(a[k] || 0, b[k] || 0)]));
const unique = (a, b, key) => [...new Map([...a, ...b].map((entry) => [key(entry), entry])).values()];

// Combines this device's progress with the account's, losing neither. Missing fields are allowed.
export function mergeProgress(mine, theirs) {
  const a = mine.puzzle;
  const b = theirs.puzzle ?? a;
  const main = b.attempts > a.attempts ? b : a;
  return {
    puzzle: { ...main, bestStreak: Math.max(a.bestStreak, b.bestStreak), seen: union(a.seen, b.seen).slice(-3000) },
    rush: highest(mine.rush, theirs.rush ?? {}),
    games: unique(mine.games, theirs.games ?? [], (g) => g.pgn).sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 100),
    mistakes: unique(mine.mistakes, theirs.mistakes ?? [], (m) => m.fen).slice(0, 100),
    lessons: union(mine.lessons, theirs.lessons ?? []),
    stars: highest(mine.stars, theirs.stars ?? {}),
    openings: highest(mine.openings, theirs.openings ?? {}),
    endgames: union(mine.endgames, theirs.endgames ?? []),
    vision: Math.max(mine.vision, theirs.vision ?? 0),
  };
}

// Squares a piece could ever reach by its movement pattern. Used for premoves, where
// legality is only known after the opponent moves.
export function premoveTargets(type, color, from) {
  const x = 'abcdefgh'.indexOf(from[0]);
  const y = Number(from[1]) - 1;
  const forward = color === 'w' ? 1 : -1;
  const home = color === 'w' ? 0 : 7;
  const reaches = {
    n: (dx, dy) => Math.abs(dx * dy) === 2,
    b: (dx, dy) => Math.abs(dx) === Math.abs(dy),
    r: (dx, dy) => dx === 0 || dy === 0,
    q: (dx, dy) => dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy),
    k: (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy)) === 1 || (x === 4 && y === home && dy === 0 && Math.abs(dx) === 2),
    p: (dx, dy) => (dy === forward && Math.abs(dx) <= 1) || (dx === 0 && dy === 2 * forward && y === home + forward),
  }[type];
  const out = [];
  for (let tx = 0; tx < 8; tx++) {
    for (let ty = 0; ty < 8; ty++) {
      if ((tx !== x || ty !== y) && reaches(tx - x, ty - y)) out.push('abcdefgh'[tx] + (ty + 1));
    }
  }
  return out;
}

export function updateRating(rating, puzzleRating, solved, attempts) {
  const expected = 1 / (1 + 10 ** ((puzzleRating - rating) / 400));
  const k = attempts < 20 ? 60 : 24;
  return Math.max(100, Math.round(rating + k * ((solved ? 1 : 0) - expected)));
}

// A random unseen puzzle within reach of the target rating; widens until one exists.
export function pickPuzzle(puzzles, target, seen, theme, random = Math.random) {
  const themed = theme ? puzzles.filter((p) => p[4].split(' ').includes(theme)) : puzzles;
  const unseen = themed.filter((p) => !seen.has(p[0]));
  const pool = unseen.length ? unseen : themed;
  if (!pool.length) return null;
  for (let width = 50; ; width *= 2) {
    const near = pool.filter((p) => Math.abs(p[3] - target) <= width);
    if (near.length) return near[Math.floor(random() * near.length)];
  }
}

export function dailyIndex(date, length) {
  let hash = 0;
  for (const ch of date) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % length;
}
