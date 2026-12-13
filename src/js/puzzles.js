import { Chess } from '../vendor/chess.js';
import { createBoard } from './board.js';
import { dailyIndex, fromUci, pickPuzzle, toUci, updateRating } from './logic.js';
import { el, save, store } from './ui.js';

const THEMES = ['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'discoveredAttack', 'hangingPiece', 'trappedPiece', 'sacrifice', 'deflection', 'backRankMate', 'endgame', 'rookEndgame', 'pawnEndgame', 'middlegame', 'opening'];
const words = (theme) => theme.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase();

let database;
const loadPuzzles = () => (database ??= fetch('data/puzzles.json').then((r) => {
  if (!r.ok) throw new Error('Could not load the puzzles.');
  return r.json();
}).catch((error) => { database = undefined; throw error; }));

export function mount(root) {
  let alive = true;
  let puzzles = [];
  let current = null; // { chess, line, step, graded, done, id, rating, themes }
  let mode = 'rated';
  let theme = '';
  let rush = null;
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  const board = createBoard({ onMove: play });
  const status = el('p', { class: 'big', role: 'status' });
  const info = el('p', { class: 'dim' });
  const stats = el('p');
  const rating = el('div', { class: 'rating' });
  let delta = null;
  const actions = el('div', { class: 'row' });

  function say(text, kind = '') { status.textContent = text; status.className = `big ${kind}`; }

  function showStats() {
    const p = store.puzzle;
    rating.replaceChildren(String(p.rating), delta === null ? '' : el('small', { class: delta < 0 ? 'bad' : 'good' }, `${delta < 0 ? '' : '+'}${delta}`));
    rating.hidden = mode !== 'rated';
    stats.textContent = mode === 'rush' && rush
      ? `Score ${rush.score} · Strikes ${rush.strikes}/3 · ${Math.floor(rush.left / 60)}:${String(rush.left % 60).padStart(2, '0')} · Best ${store.rush[rush.minutes]}`
      : `Solved ${p.solved}/${p.attempts} · Streak ${p.streak} (best ${p.bestStreak})`;
  }

  // setup is the opponent move that creates the puzzle (Lichess format); own mistakes have none.
  function start({ fen, setup, line, id = null, rating = null, themes = '' }) {
    clearTimers();
    delta = null;
    current = { fen, chess: new Chess(fen), line, step: 0, graded: false, done: false, id, rating, themes };
    const solver = setup ? (current.chess.turn() === 'w' ? 'b' : 'w') : current.chess.turn();
    current.solver = solver;
    board.set({ chess: current.chess, flipped: solver === 'b', movable: null, last: null, hint: null, arrow: null });
    say(`${solver === 'w' ? 'White' : 'Black'} to move`);
    info.textContent = rating && mode !== 'rush' ? `Puzzle rating ${rating}` : '';
    const ready = () => board.set({ movable: solver });
    if (setup) later(() => { board.set({ last: current.chess.move(fromUci(setup)) }); ready(); }, 500);
    else ready();
    showButtons();
    showStats();
  }

  const fromRow = ([id, fen, moves, rating, themes]) => {
    const [setup, ...line] = moves.split(' ');
    return { id, fen, setup, line, rating, themes };
  };

  function next() {
    if (mode === 'mistakes') {
      const mine = store.mistakes[0];
      if (!mine) return empty('No saved mistakes. Play a game, then use Review game.');
      start({ fen: mine.fen, line: [mine.best] });
      info.textContent = `In your game you played ${mine.played}. Find something better.`;
      return;
    }
    if (mode === 'daily') {
      const today = new Date().toISOString().slice(0, 10);
      start(fromRow(puzzles[dailyIndex(today, puzzles.length)]));
      info.textContent = `Daily puzzle for ${today}`;
      return;
    }
    const target = mode === 'rush' ? 500 + rush.score * 60 : store.puzzle.rating;
    const seen = mode === 'rush' ? rush.seen : new Set(store.puzzle.seen);
    const row = pickPuzzle(puzzles, target, seen, mode === 'rated' ? theme : '');
    if (!row) return empty('No puzzles for that theme.');
    rush?.seen.add(row[0]);
    start(fromRow(row));
  }

  function empty(text) {
    current = null;
    board.set({ movable: null });
    say(text);
    info.textContent = '';
    actions.replaceChildren();
  }

  function grade(solved) {
    if (current.graded || mode !== 'rated') return;
    current.graded = true;
    const p = store.puzzle;
    delta = updateRating(p.rating, current.rating, solved, p.attempts) - p.rating;
    p.rating += delta;
    p.attempts++;
    p.solved += solved ? 1 : 0;
    p.streak = solved ? p.streak + 1 : 0;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
    p.history = [...p.history, p.rating].slice(-200);
    p.seen = [...p.seen, current.id].slice(-3000);
    save();
    showStats();
  }

  function play(move) {
    const puzzle = current;
    const fen = puzzle.chess.fen();
    const played = puzzle.chess.move(move);
    const mates = puzzle.chess.isCheckmate();
    if (toUci(played) !== puzzle.line[puzzle.step] && !mates) {
      puzzle.chess.load(fen);
      say('Not that one', 'bad');
      if (mode === 'rush') return strike();
      grade(false);
      return;
    }
    board.set({ last: played, hint: null, arrow: null });
    puzzle.step += 2;
    if (mates || puzzle.step - 1 >= puzzle.line.length) return solved();
    say('Good, keep going', 'good');
    board.set({ movable: null });
    later(() => {
      const reply = puzzle.chess.move(fromUci(puzzle.line[puzzle.step - 1]));
      board.set({ last: reply, movable: puzzle.solver });
    }, 400);
  }

  function solved() {
    current.done = true;
    board.set({ movable: null });
    grade(true);
    say('Solved!', 'good');
    if (current.themes) info.textContent = `Puzzle rating ${current.rating} · ${current.themes.split(' ').map(words).join(', ')}`;
    if (mode === 'mistakes') { store.mistakes.shift(); save(); }
    if (mode === 'rush') { rush.score++; showStats(); later(next, 400); }
    showButtons();
  }

  function strike() {
    rush.strikes++;
    showStats();
    board.set({ movable: null });
    if (rush.strikes >= 3) endRush();
    else later(next, 700);
  }

  function hint() {
    grade(false);
    board.set({ hint: fromUci(current.line[current.step]).from });
  }

  function solution() {
    grade(false);
    clearTimers();
    current.done = true;
    board.set({ movable: null, hint: null });
    showButtons();
    const step = () => {
      if (current.step >= current.line.length) return say('That was the solution');
      board.set({ last: current.chess.move(fromUci(current.line[current.step++])) });
      later(step, 700);
    };
    step();
  }

  function showButtons() {
    if (mode === 'rush') {
      actions.replaceChildren(el('button', { onclick: () => startRush(3) }, 'Restart 3 min'), el('button', { onclick: () => startRush(5) }, 'Restart 5 min'));
      return;
    }
    actions.replaceChildren(
      el('button', { onclick: hint, disabled: current.done }, 'Hint'),
      el('button', { onclick: solution, disabled: current.done }, 'Show solution'),
      ...(mode === 'daily' ? [] : [el('button', { class: 'primary', onclick: () => { if (mode !== 'mistakes') grade(false); else if (store.mistakes[0]?.fen === current.fen) { store.mistakes.push(store.mistakes.shift()); save(); } next(); } }, current.done ? 'Next' : 'Skip')]),
    );
  }

  function startRush(minutes) {
    clearTimers();
    clearInterval(rush?.timer);
    rush = { minutes, left: minutes * 60, score: 0, strikes: 0, seen: new Set() };
    const ends = Date.now() + minutes * 60_000;
    rush.timer = setInterval(() => {
      rush.left = Math.max(0, Math.round((ends - Date.now()) / 1000));
      showStats();
      if (!rush.left) endRush();
    }, 250);
    next();
  }

  function endRush() {
    clearTimers();
    clearInterval(rush.timer);
    store.rush[rush.minutes] = Math.max(store.rush[rush.minutes], rush.score);
    save();
    board.set({ movable: null });
    say(`Time to stop: you solved ${rush.score}`);
    showStats();
  }

  function setMode(value) {
    mode = value;
    clearTimers();
    clearInterval(rush?.timer);
    rush = null;
    themeSelect.disabled = mode !== 'rated';
    for (const b of tabs.children) b.className = b.dataset.mode === mode ? 'primary' : '';
    if (mode === 'rush') {
      empty('Solve as many as you can. Three strikes and you are out.');
      actions.replaceChildren(el('button', { class: 'primary', onclick: () => startRush(3) }, 'Start 3 min'), el('button', { onclick: () => startRush(5) }, 'Start 5 min'));
      stats.textContent = `Best: ${store.rush[3]} (3 min), ${store.rush[5]} (5 min)`;
    } else { showStats(); next(); }
  }

  const tabs = el('div', { class: 'row' }, [['rated', 'Rated'], ['daily', 'Daily'], ['rush', 'Puzzle rush'], ['mistakes', 'My mistakes']]
    .map(([value, text]) => el('button', { 'data-mode': value, onclick: () => setMode(value) }, text)));
  const themeSelect = el('select', { 'aria-label': 'Puzzle theme', onchange: () => { theme = themeSelect.value; next(); } },
    el('option', { value: '' }, 'All themes'), THEMES.map((t) => el('option', { value: t }, words(t))));

  root.append(
    el('div', { class: 'layout' },
      el('div', { class: 'board-wrap' }, board.el),
      el('div', { class: 'panel' }, el('h1', {}, 'Puzzles'), el('p', { class: 'dim small' }, 'Solve to raise your rating: puzzles get harder as you climb.'), rating, tabs, el('div', { class: 'row' }, themeSelect), status, info, actions, stats)),
  );

  say('Loading puzzles…');
  loadPuzzles().then((data) => { if (alive) { puzzles = data; setMode('rated'); } }, (error) => alive && say(error.message, 'bad'));

  return () => { alive = false; clearTimers(); clearInterval(rush?.timer); };
}
