import { Chess, validateFen } from '../vendor/chess.js';
import { createBoard, NAMES } from './board.js';
import { OPENINGS } from './content.js';
import { search, stop } from './engine.js';
import { average, bookMoves, fromUci, isReachable, isSacrifice, reviewGame, toUci, winChance } from './logic.js';
import { el, save, store } from './ui.js';

// name: [symbol, colour, "Nf3 is ..."]
const RATINGS = {
  brilliant: ['!!', '#1baca6', 'brilliant'],
  great: ['!', '#5c8bb0', 'a great move'],
  best: ['★', '#6a9c3a', 'the best move'],
  excellent: ['✔', '#81a843', 'excellent'],
  good: ['✓', '#7d8c78', 'good'],
  book: ['≡', '#a88865', 'a book move'],
  inaccuracy: ['?!', '#d9a521', 'an inaccuracy'],
  mistake: ['?', '#e07f1f', 'a mistake'],
  miss: ['✕', '#e55b52', 'a miss'],
  blunder: ['??', '#ca3431', 'a blunder'],
};
const KEY_LABELS = ['brilliant', 'great', 'inaccuracy', 'mistake', 'miss', 'blunder'];
const BAD_LABELS = ['inaccuracy', 'mistake', 'miss', 'blunder'];
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

const icon = (label) => el('span', { class: 'rate', style: `background:${RATINGS[label][1]}`, 'aria-hidden': 'true' }, RATINGS[label][0]);
const svgEl = (tag, attributes) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
  return node;
};

export function mount(root) {
  let alive = true;
  let startFen = new Chess().fen();
  let players = ['White', 'Black'];
  let moves = []; // verbose chess.js moves
  let ply = 0;
  let review = null; // { ratings, evals, best, opening }
  let view = 'summary'; // or 'coach'
  let retry = false;
  let reviewing = false;
  let version = 0; // bumps on every position change so stale engine results are dropped

  const board = createBoard({ onMove: playMove });
  const bar = el('i');
  const evalbar = el('div', { class: 'evalbar', role: 'img', 'aria-label': 'Evaluation' }, bar);
  const topName = el('div', { class: 'player' });
  const bottomName = el('div', { class: 'player' });
  const status = el('p', { role: 'status' });
  const top = el('div'); // summary or coach
  const graph = el('div', { class: 'graph' });
  const moveList = el('div', { class: 'movetable' });
  const input = el('textarea', { 'aria-label': 'PGN or FEN', placeholder: 'Paste a PGN (a whole game) or a FEN (a single position)' });
  const loader = el('details', {}, el('summary', {}, 'Load or export a game'), input,
    el('div', { class: 'row' },
      el('button', { onclick: () => load(input.value) }, 'Load'),
      el('button', { onclick: () => { input.value = moves.length ? pgnOfLine() : fenAt(ply); input.select(); } }, 'Export')));

  const fenAt = (i) => (i === 0 ? startFen : moves[i - 1].after);
  const evalText = (cp) => (Math.abs(cp) > 9000 ? `Mate ${cp > 0 ? 'for White' : 'for Black'}` : (cp > 0 ? '+' : '') + (cp / 100).toFixed(1));
  const sanOf = (fen, uci) => new Chess(fen).move(fromUci(uci)).san;
  const finalCp = (chess) => (chess.isCheckmate() ? (chess.turn() === 'w' ? -10000 : 10000) : 0);

  function showEval(cp) {
    bar.style.height = `${winChance(cp)}%`;
    evalbar.setAttribute('aria-label', `Evaluation ${evalText(cp)}`);
  }

  function showNames() {
    const [upper, lower] = board.flipped ? [0, 1] : [1, 0];
    topName.textContent = players[upper];
    bottomName.textContent = players[lower];
  }

  function flip() {
    board.set({ flipped: !board.flipped });
    evalbar.classList.toggle('flipped', board.flipped);
    showNames();
  }

  async function evaluate() {
    const mine = ++version;
    // A reviewed position is already evaluated.
    if (review) {
      showEval(review.evals[ply]);
      status.textContent = '';
      return;
    }
    const chess = new Chess(fenAt(ply));
    if (chess.isGameOver()) {
      showEval(finalCp(chess));
      status.textContent = chess.isCheckmate() ? 'Checkmate.' : 'Draw.';
      return;
    }
    status.textContent = 'Analysing…';
    if (!reviewing) stop(); // a running review needs its full search
    try {
      const found = await search(chess, { depth: 16, movetime: 900, stale: () => mine !== version });
      if (!found || mine !== version || !alive) return;
      showEval(found.cp);
      board.set({ arrow: found.best ? fromUci(found.best) : null });
      status.textContent = `Eval ${evalText(found.cp)}. Best: ${found.best ? sanOf(chess.fen(), found.best) : ''}`;
    } catch (error) {
      status.textContent = error.message;
    }
  }

  function renderMoves() {
    const offset = startFen.split(' ')[1] === 'b' ? 1 : 0;
    const first = Number(startFen.split(' ')[5]);
    moveList.replaceChildren(...moves.flatMap((m, i) => {
      const rating = review?.ratings[i].label;
      const number = el('span', { class: 'num' }, `${first + Math.floor((i + offset) / 2)}.`);
      return [
        m.color === 'w' ? number : null,
        m.color === 'b' && i === 0 ? number : null,
        m.color === 'b' && i === 0 ? el('span') : null,
        el('button', { onclick: () => go(i + 1), 'aria-current': String(ply === i + 1), title: rating || '' },
          rating ? icon(rating) : null, m.san),
      ];
    }).filter(Boolean));
    moveList.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }

  function drawGraph() {
    if (!review) return graph.replaceChildren();
    const width = 300;
    const height = 80;
    const x = (i) => (i / moves.length) * width;
    const y = (i) => height - (winChance(review.evals[i]) / 100) * height;
    const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Evaluation through the game. Click to jump to a move.' });
    const area = `M0,${height} ${review.evals.map((_, i) => `L${x(i)},${y(i)}`).join(' ')} L${width},${height} Z`;
    svg.append(
      svgEl('path', { d: area, fill: '#f1f1ee' }),
      svgEl('line', { x1: 0, x2: width, y1: height / 2, y2: height / 2, stroke: '#888', 'stroke-width': 0.6 }),
      svgEl('line', { x1: x(ply), x2: x(ply), y1: 0, y2: height, stroke: '#81b64c', 'stroke-width': 1.5 }),
      ...review.ratings.map((r, i) => (KEY_LABELS.includes(r.label) ? svgEl('circle', { cx: x(i + 1), cy: y(i + 1), r: 2.8, fill: RATINGS[r.label][1] }) : null)).filter(Boolean),
    );
    svg.addEventListener('click', (e) => {
      const box = svg.getBoundingClientRect();
      view = 'coach';
      go(Math.round(((e.clientX - box.left) / box.width) * moves.length));
    });
    graph.replaceChildren(svg);
  }

  function renderSummary() {
    const of = (color) => review.ratings.filter((r) => r.color === color);
    const accuracy = (color) => (of(color).length ? average(of(color).map((r) => r.accuracy)).toFixed(1) : '–');
    top.replaceChildren(
      el('h2', {}, 'Game review'),
      review.opening ? el('p', { class: 'dim small' }, `Opening: ${review.opening}`) : '',
      el('table', { class: 'counts' },
        el('tr', {}, el('th', {}, ''), el('th', {}, players[0]), el('th', {}), el('th', {}, players[1])),
        el('tr', {}, el('td', {}, 'Accuracy'), el('td', {}, el('span', { class: 'accuracy light' }, accuracy('w'))), el('td'), el('td', {}, el('span', { class: 'accuracy' }, accuracy('b')))),
        Object.keys(RATINGS).map((label) => el('tr', {},
          el('td', {}, label[0].toUpperCase() + label.slice(1)),
          el('td', { style: `color:${RATINGS[label][1]}` }, String(of('w').filter((r) => r.label === label).length)),
          el('td', {}, icon(label)),
          el('td', { style: `color:${RATINGS[label][1]}` }, String(of('b').filter((r) => r.label === label).length))))),
      el('button', { class: 'primary wide', onclick: () => { view = 'coach'; go(1); } }, 'Start review'),
    );
  }

  // Why a bad move is bad, from what the engine would do next.
  function reason(i) {
    const reply = review.best[i + 1];
    const mate = (cp) => Math.abs(cp) > 9000;
    const sign = moves[i].color === 'w' ? 1 : -1;
    if (mate(review.evals[i + 1]) && sign * review.evals[i + 1] < 0) return 'It allows a forced checkmate.';
    if (mate(review.evals[i]) && sign * review.evals[i] > 0) return 'There was a forced checkmate.';
    if (reply) {
      const chess = new Chess(moves[i].after);
      const answer = chess.move(fromUci(reply));
      const wins = answer.captured && (VALUE[answer.captured] > VALUE[answer.piece] || !chess.moves({ verbose: true }).some((m) => m.to === answer.to));
      if (wins) return `It allows ${answer.san}, winning a ${NAMES[answer.captured]}.`;
    }
    const better = review.best[i] && new Chess(moves[i].before).move(fromUci(review.best[i]));
    if (better?.captured) return `There was a chance to take a ${NAMES[better.captured]}.`;
    return reply ? `The reply ${sanOf(moves[i].after, reply)} is strong.` : '';
  }

  function renderCoach() {
    const move = moves[ply - 1];
    const rating = move && review.ratings[ply - 1].label;
    const best = move && review.best[ply - 1];
    const nextKey = review.ratings.findIndex((r, i) => i >= ply && KEY_LABELS.includes(r.label));
    const showBetter = move && best && toUci(move) !== best && rating !== 'book';
    let say = 'Step through the game with the arrows.';
    if (rating) {
      say = [el('div', { class: 'verdict' }, icon(rating), el('strong', {}, `${move.san} is ${RATINGS[rating][2]}`), el('span', { class: 'evaltag' }, evalText(review.evals[ply]))),
        BAD_LABELS.includes(rating) ? el('p', {}, reason(ply - 1)) : '',
        rating === 'brilliant' ? el('p', {}, 'A piece is offered, and it works.') : '',
        rating === 'great' ? el('p', {}, 'It was the only move this strong.') : '',
        showBetter ? el('p', { class: 'dim' }, `Best was ${sanOf(move.before, best)}.`) : ''];
    }
    top.replaceChildren(
      el('div', { class: 'bubble', role: 'status' }, say),
      el('div', { class: 'row' },
        showBetter ? el('button', { onclick: showBest }, 'Show best') : '',
        BAD_LABELS.includes(rating) ? el('button', { onclick: startRetry }, 'Retry') : '',
        nextKey >= 0 ? el('button', { onclick: () => go(nextKey + 1) }, 'Next key move') : '',
        el('button', { class: 'primary', onclick: () => go(ply + 1), disabled: ply >= moves.length }, 'Next')),
      el('button', { onclick: () => { view = 'summary'; go(ply); } }, '← Summary'),
    );
  }

  function render() {
    if (review) view === 'coach' ? renderCoach() : renderSummary();
    else if (!reviewing) {
      top.replaceChildren(
        el('h2', {}, 'Game review'),
        el('p', { class: 'dim' }, moves.length ? 'Get accuracy, move ratings and coaching for this game.' : 'Load a game below, or play one and press "Review this game".'),
        el('button', { class: 'primary wide', onclick: runReview, disabled: !moves.length }, 'Review game'));
    }
    renderMoves();
    drawGraph();
  }

  function go(to) {
    ply = Math.min(moves.length, Math.max(0, to));
    retry = false;
    const move = moves[ply - 1] || null;
    const rating = review && move && review.ratings[ply - 1].label;
    board.set({
      fen: fenAt(ply), movable: 'both', last: move, arrow: null,
      badge: rating ? { square: move.to, text: RATINGS[rating][0], color: RATINGS[rating][1] } : null,
    });
    render();
    evaluate();
  }

  function showBest() {
    const i = ply - 1;
    board.set({ fen: moves[i].before, movable: null, last: null, badge: null, arrow: fromUci(review.best[i]) });
  }

  function startRetry() {
    const i = ply - 1;
    retry = true;
    board.set({ fen: moves[i].before, movable: moves[i].color, last: null, arrow: null, badge: null });
    showEval(review.evals[i]);
    top.querySelector('.bubble').replaceChildren(el('strong', {}, `Find a better move than ${moves[i].san}.`));
  }

  function tryAgain(move) {
    const i = ply - 1;
    const chess = new Chess(moves[i].before);
    const played = chess.move(move);
    const right = toUci(played) === review.best[i] || chess.isCheckmate();
    const rating = right ? 'best' : 'mistake';
    board.set({ fen: chess.fen(), movable: null, last: played, badge: { square: played.to, text: RATINGS[rating][0], color: RATINGS[rating][1] } });
    top.querySelector('.bubble').replaceChildren(el('div', { class: 'verdict' }, icon(rating),
      el('strong', {}, right ? `${played.san} is the best move. Well found!` : `${played.san} is not it.`)));
    if (!right) setTimeout(() => alive && retry && ply === i + 1 && startRetry(), 1200);
  }

  function playMove(move) {
    if (retry) return tryAgain(move);
    const chess = new Chess(fenAt(ply));
    const played = chess.move(move);
    // Following the loaded line keeps the review; a different move starts a new branch.
    if (moves[ply] && toUci(moves[ply]) === toUci(played)) return go(ply + 1);
    moves = [...moves.slice(0, ply), played];
    review = null;
    go(ply + 1);
  }

  function load(text) {
    const value = text.trim();
    if (!value) return;
    try {
      if (validateFen(value).ok) {
        if (!isReachable(new Chess(value))) throw new Error('impossible position');
        startFen = value;
        moves = [];
        players = ['White', 'Black'];
      } else {
        const chess = new Chess();
        chess.loadPgn(value);
        const history = chess.history({ verbose: true });
        if (!history.length) throw new Error('no moves');
        moves = history;
        startFen = moves[0].before;
        const headers = chess.getHeaders();
        players = [headers.White, headers.Black].map((name, i) => (name && name !== '?' ? name : ['White', 'Black'][i]));
      }
    } catch {
      status.textContent = 'That is not a valid PGN or FEN.';
      return;
    }
    review = null;
    showNames();
    go(0);
  }

  async function runReview() {
    if (!moves.length || reviewing) return;
    reviewing = true;
    version++;
    stop();
    const line = [...moves];
    const current = () => alive && line.length === moves.length && line.every((m, i) => m === moves[i]);
    const meter = el('progress', { max: line.length + 1, value: 0, 'aria-label': 'Review progress' });
    top.replaceChildren(el('h2', {}, 'Reviewing your game…'), meter);
    const evals = [];
    const best = [];
    const seconds = [];
    try {
      for (let i = 0; i <= line.length; i++) {
        const chess = new Chess(i === 0 ? startFen : line[i - 1].after);
        if (chess.isGameOver()) {
          evals.push(finalCp(chess));
          best.push(null);
          seconds.push(null);
        } else {
          const found = await search(chess, { depth: 14, movetime: 700, lines: 2, stale: () => !current() });
          if (!found) return;
          evals.push(found.cp);
          best.push(found.best);
          seconds.push(found.second);
        }
        if (!current()) return;
        meter.value = i + 1;
      }
      const book = startFen === new Chess().fen() ? bookMoves(line.map((m) => m.san), OPENINGS) : { plies: 0, name: null };
      const sacrifices = line.map((m) => isSacrifice(m, new Chess(m.after)));
      review = { ratings: reviewGame(line, evals, best, { seconds, sacrifices, bookPlies: book.plies }), evals, best, opening: book.name };
      keepMistakes(line);
      view = 'summary';
      reviewing = false;
      go(0);
    } catch (error) {
      top.replaceChildren(el('p', { class: 'bad' }, error.message));
    } finally {
      reviewing = false;
      // The game changed while reviewing: offer it again.
      if (alive && !current()) render();
    }
  }

  // Bad moves become personal puzzles.
  function keepMistakes(line) {
    line.forEach((m, i) => {
      if (['mistake', 'miss', 'blunder'].includes(review.ratings[i].label) && review.best[i] && !store.mistakes.some((x) => x.fen === m.before)) {
        store.mistakes.unshift({ fen: m.before, best: review.best[i], played: m.san });
      }
    });
    store.mistakes = store.mistakes.slice(0, 100);
    save();
  }

  function pgnOfLine() {
    const chess = new Chess(startFen);
    for (const m of moves) chess.move(m.san);
    chess.setHeader('White', players[0]);
    chess.setHeader('Black', players[1]);
    return chess.pgn();
  }

  const onKey = (e) => {
    if (e.target.closest('textarea, input, select, .board')) return;
    if (e.key === 'ArrowLeft') go(ply - 1);
    if (e.key === 'ArrowRight') go(ply + 1);
  };
  document.addEventListener('keydown', onKey);

  root.append(
    el('div', { class: 'layout game' },
      el('div', { class: 'board-col' }, topName, el('div', { class: 'board-wrap' }, evalbar, board.el), bottomName),
      el('div', { class: 'panel' },
        top, graph, status, moveList,
        el('div', { class: 'row nav-row' },
          el('button', { onclick: () => go(0), 'aria-label': 'First move' }, '⏮'),
          el('button', { onclick: () => go(ply - 1), 'aria-label': 'Previous move' }, '◀'),
          el('button', { onclick: () => go(ply + 1), 'aria-label': 'Next move' }, '▶'),
          el('button', { onclick: () => go(moves.length), 'aria-label': 'Last move' }, '⏭'),
          el('button', { onclick: flip }, 'Flip')),
        loader)),
  );

  const pending = sessionStorage.getItem('review');
  sessionStorage.removeItem('review');
  showNames();
  if (pending) {
    load(pending);
    if (players[1] === 'You') flip();
    runReview();
  } else {
    loader.open = true;
    go(0);
  }

  return () => { alive = false; version++; stop(); document.removeEventListener('keydown', onKey); };
}
