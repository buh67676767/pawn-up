// Openings trainer and lessons.
import { Chess } from '../vendor/chess.js';
import { createBoard } from './board.js';
import { LESSONS, OPENINGS } from './content.js';
import { course, stars } from './path.js';
import { el, save, store } from './ui.js';

export function openings(root) {
  let alive = true;
  let timer;
  let opening = OPENINGS[0];
  let moves = [];
  let ply = 0;
  let practising = false;
  const board = createBoard({ onMove: play });
  const title = el('h2');
  const idea = el('p');
  const status = el('p', { class: 'big', role: 'status' });
  const line = el('p', { class: 'dim' });
  const actions = el('div', { class: 'row' });

  function show(text) {
    const chess = new Chess();
    for (const san of moves.slice(0, ply)) chess.move(san);
    const mine = practising && ply < moves.length && chess.turn() === opening.side;
    board.set({ chess, flipped: opening.side === 'b', movable: mine ? opening.side : null, last: chess.history({ verbose: true }).at(-1) || null, hint: null });
    line.textContent = practising ? '' : moves.map((san, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ''}${i === ply - 1 ? `[${san}]` : san}`).join(' ');
    status.textContent = text ?? (practising ? 'Your move' : '');
    actions.replaceChildren(...(practising
      ? [el('button', { onclick: hint, disabled: !mine }, 'Hint'), el('button', { onclick: watch }, 'Back to study')]
      : [
        el('button', { onclick: () => step(-1), disabled: ply === 0, 'aria-label': 'Previous move' }, '◀'),
        el('button', { onclick: () => step(1), disabled: ply === moves.length, 'aria-label': 'Next move' }, '▶'),
        el('button', { class: 'primary', onclick: practise }, 'Practise from memory'),
      ]));
  }

  function step(by) { ply = Math.min(moves.length, Math.max(0, ply + by)); show(); }

  function hint() {
    const chess = new Chess();
    for (const san of moves.slice(0, ply)) chess.move(san);
    board.set({ hint: chess.move(moves[ply]).from });
  }

  // Plays the opponent's moves until it is your turn or the line ends.
  function advance() {
    clearTimeout(timer);
    if (ply >= moves.length) {
      store.openings[opening.name] = (store.openings[opening.name] || 0) + 1;
      save();
      renderList();
      return show('Line complete!');
    }
    const myTurn = (ply % 2 === 0) === (opening.side === 'w');
    show(myTurn ? undefined : '');
    if (!myTurn) timer = setTimeout(() => { if (alive) { ply++; advance(); } }, 500);
  }

  function play(move) {
    const chess = new Chess();
    for (const san of moves.slice(0, ply)) chess.move(san);
    if (chess.move(move).san !== moves[ply]) return show('Not the book move. Try again.');
    ply++;
    advance();
  }

  function practise() { practising = true; ply = 0; advance(); }
  function watch() { clearTimeout(timer); practising = false; ply = 0; show(); }

  function select(value) {
    opening = value;
    moves = value.line.split(' ');
    title.textContent = value.name;
    idea.textContent = value.idea;
    watch();
  }

  const list = el('div', { class: 'cards' });
  function renderList() {
    list.replaceChildren(...OPENINGS.map((o) => el('button', { class: 'card', onclick: () => { select(o); title.scrollIntoView({ block: 'nearest' }); } },
      el('strong', {}, o.name),
      el('span', { class: 'dim' }, `You play ${o.side === 'w' ? 'White' : 'Black'} · drilled ${store.openings[o.name] || 0}×`))));
  }

  root.append(
    el('h1', {}, 'Openings trainer'),
    el('div', { class: 'layout' },
      el('div', { class: 'board-wrap' }, board.el),
      el('div', { class: 'panel' }, title, idea, status, actions, line)),
    el('h2', {}, 'Choose an opening'), list,
  );
  renderList();
  select(opening);
  return () => { alive = false; clearTimeout(timer); };
}

export function lessons(root, id) {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) return course(root);

  let alive = true;
  let timer;
  let index = 0;
  let chess;
  let step = 0; // how many moves of the challenge have been played
  let slips = 0; // wrong moves and hints, across the whole lesson
  const board = createBoard({ onMove: play });
  const counter = el('p', { class: 'dim small' });
  const bubble = el('div', { class: 'bubble', role: 'status' });
  const actions = el('div', { class: 'row' });
  const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];
  const say = (...content) => bubble.replaceChildren(...content);
  const exercise = () => lesson.exercises[index];
  // The student's moves sit at even steps, the replies at odd ones.
  const line = () => [exercise().solution[0], ...(exercise().then ?? [])];

  function load() {
    clearTimeout(timer);
    chess = new Chess(exercise().fen);
    step = 0;
    board.set({ chess, movable: chess.turn(), flipped: chess.turn() === 'b', last: null, hint: null });
    counter.textContent = `Challenge ${index + 1} of ${lesson.exercises.length} · ${chess.turn() === 'w' ? 'White' : 'Black'} to move`;
    say(el('strong', {}, exercise().prompt));
    actions.replaceChildren(el('button', { onclick: hint }, 'Hint'), el('button', { onclick: load }, 'Restart'));
  }

  function hint() {
    slips++;
    board.set({ hint: new Chess(chess.fen()).move(line()[step]).from });
  }

  function play(move) {
    const before = chess.fen();
    const played = chess.move(move);
    const accepted = step === 0 ? exercise().solution.includes(played.san) : played.san === line()[step];
    if (!accepted && !chess.isCheckmate()) {
      chess.load(before);
      slips++;
      say(el('strong', { class: 'wrong' }, `${played.san} is not it. Try again.`), el('p', {}, exercise().prompt));
      return;
    }
    board.set({ last: played, hint: null, movable: null });
    step++;
    // An accepted alternative may not fit the scripted follow-up, so it ends the challenge.
    const scripted = played.san === line()[step - 1];
    if (!chess.isCheckmate() && scripted && step < line().length) {
      say(el('strong', {}, 'Good. Keep going.'));
      timer = setTimeout(() => {
        if (!alive) return;
        const reply = chess.move(line()[step++]);
        board.set({ last: reply, movable: chess.turn() });
      }, 600);
      return;
    }
    solved();
  }

  function solved() {
    const praise = el('strong', { class: 'right' }, 'Correct!');
    const why = exercise().why ? el('p', {}, exercise().why) : '';
    if (index < lesson.exercises.length - 1) {
      say(praise, why);
      actions.replaceChildren(el('button', { class: 'primary', onclick: () => { index++; load(); } }, 'Next challenge'));
      return;
    }
    const earned = Math.max(1, 3 - slips);
    if (!store.lessons.includes(lesson.id)) store.lessons.push(lesson.id);
    store.stars[lesson.id] = Math.max(earned, store.stars[lesson.id] || 0);
    save();
    say(praise, why, el('p', { class: 'stars', role: 'img', 'aria-label': `${earned} of 3 stars` }, stars(earned)));
    actions.replaceChildren(
      ...(nextLesson ? [el('a', { class: 'cta primary', href: `#learn/${nextLesson.id}` }, `Next: ${nextLesson.title}`)] : []),
      el('button', { onclick: () => { index = 0; slips = 0; load(); } }, 'Replay'));
  }

  root.append(
    el('div', { class: 'layout' },
      el('div', { class: 'board-wrap' }, board.el),
      el('div', { class: 'panel' },
        el('a', { href: '#learn' }, '← All lessons'),
        el('h1', {}, lesson.title),
        lesson.text.map((t) => el('p', {}, t)),
        counter, bubble, actions)),
  );
  load();
  return () => { alive = false; clearTimeout(timer); };
}
