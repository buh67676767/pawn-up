import { Chess } from '../vendor/chess.js';
import { createBoard, NAMES, pieceEl } from './board.js';
import { search, stop } from './engine.js';
import { fromUci } from './logic.js';
import { el, save, store } from './ui.js';

// random: chance of playing any legal move, which is what makes the low levels beatable.
export const LEVELS = [
  { name: 'Beginner (~250)', depth: 1, skill: 0, random: 0.55 },
  { name: 'Novice (~500)', depth: 2, skill: 0, random: 0.3 },
  { name: 'Casual (~800)', depth: 3, skill: 1, random: 0.12 },
  { name: 'Improver (~1100)', depth: 5, skill: 3, random: 0 },
  { name: 'Club (~1500)', depth: 10, elo: 1500, random: 0 },
  { name: 'Strong club (~1900)', depth: 14, elo: 1900, random: 0 },
  { name: 'Expert (~2300)', depth: 16, elo: 2300, random: 0 },
  { name: 'Maximum', depth: 18, random: 0 },
];

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };
// A short pause even when the answer is instant: it reads as a move, and leaves time to premove.
const MIN_THINK_MS = 600;

export function resultOf(chess) {
  if (chess.isCheckmate()) return { score: chess.turn() === 'w' ? '0-1' : '1-0', why: 'checkmate' };
  if (chess.isStalemate()) return { score: '1/2-1/2', why: 'stalemate' };
  if (chess.isThreefoldRepetition()) return { score: '1/2-1/2', why: 'threefold repetition' };
  if (chess.isInsufficientMaterial()) return { score: '1/2-1/2', why: 'insufficient material' };
  if (chess.isDraw()) return { score: '1/2-1/2', why: 'fifty-move rule' };
  return null;
}

export async function engineMove(chess, level, stale) {
  const legal = chess.moves({ verbose: true });
  if (Math.random() < (level.random || 0)) return legal[Math.floor(Math.random() * legal.length)];
  const found = await search(chess, { ...level, movetime: 1500, stale });
  return found?.best ? fromUci(found.best) : null;
}

let game = null; // survives switching tabs
let prefs = { level: 2, color: 'w' };

export function mount(root) {
  let alive = true;
  let thinking = false;
  let message = '';
  const board = createBoard({ onMove: (move) => { game.chess.move(move); afterMove(); } });
  const status = el('p', { class: 'big', role: 'status' });
  const moveList = el('div', { class: 'movetable' });
  const actions = el('div', { class: 'row' });
  const top = el('div', { class: 'player' });
  const bottom = el('div', { class: 'player' });

  const levelSelect = el('select', { 'aria-label': 'Computer strength', onchange: () => { prefs.level = +levelSelect.value; } },
    LEVELS.map((l, i) => el('option', { value: i, selected: i === prefs.level }, l.name)));
  const colorSelect = el('select', { 'aria-label': 'Your colour', onchange: () => { prefs.color = colorSelect.value; } },
    [['w', 'White'], ['b', 'Black'], ['r', 'Random']].map(([v, t]) => el('option', { value: v, selected: v === prefs.color }, t)));

  function newGame() {
    stop();
    const you = prefs.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : prefs.color;
    game = { id: Date.now(), chess: new Chess(), you, level: prefs.level, over: null, aided: false };
    thinking = false;
    message = '';
    board.clearPremoves();
    board.set({ flipped: you === 'b' });
    refresh();
    if (you === 'b') reply();
  }

  function record() {
    const level = LEVELS[game.level];
    const names = [game.you === 'w' ? 'You' : level.name, game.you === 'b' ? 'You' : level.name];
    game.chess.setHeader('White', names[0]);
    game.chess.setHeader('Black', names[1]);
    game.chess.setHeader('Result', game.over.score);
    const outcome = game.over.score === '1/2-1/2' ? 'draw' : (game.over.score === '1-0') === (game.you === 'w') ? 'win' : 'loss';
    store.games = [{ date: new Date().toISOString().slice(0, 10), level: level.name, outcome, aided: game.aided, pgn: game.chess.pgn() }, ...store.games].slice(0, 100);
    save();
  }

  function finish(over) {
    game.over = over;
    record();
    refresh();
  }

  function afterMove() {
    message = '';
    const over = resultOf(game.chess);
    if (over) return finish(over);
    if (game.chess.turn() !== game.you) { refresh(); return reply(); }
    const premove = board.shiftPremove();
    if (premove) {
      try {
        game.chess.move({ ...premove, promotion: 'q' });
        return afterMove();
      } catch {
        board.clearPremoves(); // the opponent's move made it illegal
      }
    }
    refresh();
  }

  async function reply() {
    const current = game;
    const fen = current.chess.fen();
    const stale = () => !alive || game !== current || current.over || current.chess.fen() !== fen;
    thinking = true;
    refresh();
    try {
      const pause = new Promise((resolve) => setTimeout(resolve, MIN_THINK_MS));
      const move = await engineMove(current.chess, LEVELS[current.level], stale);
      await pause;
      if (stale() || !move) return;
      current.chess.move(move);
      thinking = false;
      afterMove();
    } catch (error) {
      thinking = false;
      message = `${error.message} Reload the page to try again.`;
      refresh();
    }
  }

  async function hint() {
    const current = game;
    const fen = current.chess.fen();
    current.aided = true;
    const found = await search(current.chess, { depth: 14, movetime: 1000 });
    if (alive && game === current && current.chess.fen() === fen && found?.best) board.set({ arrow: fromUci(found.best) });
  }

  function takeback() {
    stop();
    thinking = false;
    game.aided = true;
    game.chess.undo();
    if (game.chess.turn() !== game.you) game.chess.undo();
    message = '';
    board.clearPremoves();
    refresh();
    if (game.chess.turn() !== game.you) reply();
  }

  // Name bar with captured pieces and the material lead.
  function playerBar(bar, color, history) {
    const taken = history.filter((m) => m.color === color && m.captured).map((m) => m.captured).sort((a, b) => VALUES[a] - VALUES[b]);
    const material = game.chess.board().flat().filter(Boolean)
      .reduce((sum, p) => sum + (p.color === color ? 1 : -1) * (VALUES[p.type] || 0), 0);
    bar.replaceChildren(
      el('span', { class: 'avatar', 'aria-hidden': 'true' }, color === game.you ? '🙂' : '🤖'),
      el('div', {},
        el('strong', {}, color === game.you ? 'You' : `Computer · ${LEVELS[game.level].name}`),
        el('div', { class: 'captured', role: 'img', 'aria-label': `Captured: ${taken.map((t) => NAMES[t]).join(', ') || 'nothing'}` },
          taken.map((type) => pieceEl({ type, color: color === 'w' ? 'b' : 'w' })),
          material > 0 ? el('span', {}, `+${material}`) : null)),
    );
  }

  function refresh() {
    const history = game.chess.history({ verbose: true });
    const last = history.at(-1) || null;
    const myTurn = !game.over && game.chess.turn() === game.you;
    const you = game.over ? null : game.you;
    board.set({ chess: game.chess, last, movable: you, premovable: you, arrow: null });
    const lower = board.flipped ? 'b' : 'w';
    playerBar(bottom, lower, history);
    playerBar(top, lower === 'w' ? 'b' : 'w', history);
    moveList.replaceChildren(...history.flatMap((m, i) => [i % 2 === 0 ? el('span', { class: 'num' }, `${i / 2 + 1}.`) : null, el('span', {}, m.san)]).filter(Boolean));
    moveList.scrollTop = moveList.scrollHeight;
    status.textContent = message || (game.over
      ? `${game.over.score}: ${game.over.why}`
      : thinking ? 'Computer is thinking…' : myTurn ? 'Your move' : '');
    const canTakeBack = !game.over && history.length > (game.you === 'b' ? 1 : 0);
    actions.replaceChildren(
      el('button', { onclick: hint, disabled: !myTurn }, 'Hint'),
      el('button', { onclick: takeback, disabled: !canTakeBack }, 'Take back'),
      el('button', { onclick: () => { board.set({ flipped: !board.flipped }); refresh(); } }, 'Flip board'),
      el('button', { onclick: () => finish({ score: game.you === 'w' ? '0-1' : '1-0', why: 'resignation' }), disabled: Boolean(game.over) || !history.length }, 'Resign'),
      ...(game.over ? [el('button', { class: 'primary', onclick: () => { sessionStorage.setItem('review', game.chess.pgn()); location.hash = 'analysis'; } }, 'Review this game')] : []),
    );
  }

  root.append(
    el('div', { class: 'layout game' },
      el('div', { class: 'board-col' }, top, el('div', { class: 'board-wrap' }, board.el), bottom),
      el('div', { class: 'panel' },
        el('h1', {}, 'Play the computer'),
        el('div', { class: 'row' }, levelSelect, colorSelect),
        el('button', { class: 'primary wide', onclick: newGame }, 'New game'),
        status, actions, moveList,
        el('p', { class: 'dim small' }, 'Premove while the computer thinks. Right-click to mark squares, right-drag to draw arrows.'))),
  );

  if (!game) newGame();
  else {
    board.set({ flipped: game.you === 'b' });
    refresh();
    if (!game.over && game.chess.turn() !== game.you) reply();
  }
  return () => { alive = false; stop(); };
}
