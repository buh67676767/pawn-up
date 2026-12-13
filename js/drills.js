// Endgame practice against the engine, and the board-vision (coordinates) trainer.
import { Chess } from '../vendor/chess.js';
import { createBoard } from './board.js';
import { ENDGAMES } from './content.js';
import { search, stop } from './engine.js';
import { fromUci } from './logic.js';
import { resultOf } from './play.js';
import { el, save, store } from './ui.js';

export function endgames(root) {
  let alive = true;
  let drill = ENDGAMES[0];
  let chess;
  let version = 0;
  const board = createBoard({ onMove: (move) => { board.set({ last: chess.move(move) }); if (!check()) reply(); } });
  const title = el('h2');
  const tip = el('p');
  const status = el('p', { class: 'big', role: 'status' });
  const list = el('div', { class: 'cards' });

  function say(text, kind = '') { status.textContent = text; status.className = `big ${kind}`; }

  function check() {
    const over = resultOf(chess);
    const you = drill.fen.split(' ')[1];
    const survived = drill.goal === 'draw' && chess.history().length >= 60;
    if (!over && !survived) return false;
    const won = over?.why === 'checkmate' && chess.turn() !== you;
    const success = drill.goal === 'win' ? won : survived || over.score === '1/2-1/2';
    say(success ? 'Done, well played!' : `Not this time: ${over.why}`, success ? 'good' : 'bad');
    board.set({ movable: null, premovable: null });
    if (success &&!store.endgames.includes(drill.id)) { store.endgames.push(drill.id); save(); renderList(); }
    return true;
  }

  async function reply() {
    const mine = version;
    const stale = () => !alive || mine !== version;
    const you = drill.fen.split(' ')[1];
    board.set({ movable: you, premovable: you });
    say('Computer is thinking…');
    try {
      const found = await search(chess, { depth: 18, movetime: 800, stale });
      if (stale() || !found?.best) return;
      const answer = chess.move(fromUci(found.best));
      const premove = board.shiftPremove();
      board.set({ last: answer });
      if (check()) return;
      say('Your move');
      if (!premove) return;
      try {
        board.set({ last: chess.move({ ...premove, promotion: 'q' }) });
        if (!check()) reply();
      } catch {
        board.clearPremoves();
      }
    } catch (error) {
      say(error.message, 'bad');
    }
  }

  function start(value = drill) {
    drill = value;
    version++;
    stop();
    chess = new Chess(drill.fen);
    const you = chess.turn();
    board.clearPremoves();
    board.set({ chess, flipped: you === 'b', movable: you, premovable: null, last: null });
    title.textContent = `${drill.name}: ${drill.goal === 'win' ? 'win it' : 'hold the draw'}`;
    tip.textContent = drill.tip;
    say('Your move');
  }

  function renderList() {
    list.replaceChildren(...ENDGAMES.map((d) => el('button', { class: 'card', onclick: () => { start(d); title.scrollIntoView({ block: 'nearest' }); } },
      el('strong', {}, `${store.endgames.includes(d.id) ? '✓ ' : ''}${d.name}`),
      el('span', { class: 'dim' }, d.goal === 'win' ? 'Win' : 'Draw'))));
  }

  root.append(
    el('h1', {}, 'Endgame practice'),
    el('div', { class: 'layout' },
      el('div', { class: 'board-wrap' }, board.el),
      el('div', { class: 'panel' }, title, tip, status, el('div', { class: 'row' }, el('button', { onclick: () => start() }, 'Restart')))),
    el('h2', {}, 'Choose a drill'), list,
  );
  renderList();
  start();
  return () => { alive = false; version++; stop(); };
}

export function vision(root) {
  let timer;
  let target = null;
  let score = 0;
  let flipped = false;
  const empty = new Chess();
  empty.clear();
  const board = createBoard({ coords: false, onSquare: guess });
  board.set({ chess: empty });
  const status = el('p', { class: 'big', role: 'status' }, 'Find the named square as fast as you can.');
  const info = el('p', {}, `Best: ${store.vision} in 30 seconds`);

  function pick() {
    let next;
    do next = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8));
    while (next === target);
    target = next;
    status.textContent = target;
  }

  function guess(square) {
    if (!timer) return;
    if (square !== target) { info.textContent = `That was ${square}. Score ${score}`; return; }
    score++;
    info.textContent = `Score ${score}`;
    pick();
  }

  function start() {
    clearTimeout(timer);
    score = 0;
    info.textContent = 'Score 0';
    pick();
    timer = setTimeout(() => {
      timer = null;
      store.vision = Math.max(store.vision, score);
      save();
      status.textContent = `Time! You found ${score}.`;
      info.textContent = `Best: ${store.vision} in 30 seconds`;
    }, 30_000);
  }

  root.append(
    el('h1', {}, 'Board vision'),
    el('div', { class: 'layout' },
      el('div', { class: 'board-wrap' }, board.el),
      el('div', { class: 'panel' }, status, info, el('div', { class: 'row' },
        el('button', { class: 'primary', onclick: start }, 'Start 30 seconds'),
        el('button', { onclick: () => { flipped = !flipped; board.set({ flipped }); } }, 'Flip board')))),
  );
  return () => clearTimeout(timer);
}
