import { Chess } from '../vendor/chess.js';
import { premoveTargets } from './logic.js';
import { el } from './ui.js';

export const NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const FILES = 'abcdefgh';

export const pieceEl = ({ type, color }) =>
  el('img', { class: 'piece', src: `vendor/pieces/${color}${type.toUpperCase()}.svg`, alt: '', draggable: 'false' });

// onMove({from,to,promotion}) is called for legal moves only. onSquare(name) receives every click.
// With `premovable` set, that colour can queue moves while it is not their turn (see shiftPremove).
export function createBoard({ onMove, onSquare, coords = true } = {}) {
  const root = el('div', { class: 'board', role: 'group', 'aria-label': 'Chess board' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 8 8');
  const state = { chess: new Chess(), flipped: false, movable: null, premovable: null, last: null, selected: null, hint: null, arrow: null, badge: null, focus: 'e2' };
  const squares = [];
  let premoves = [];
  let marks = []; // planning arrows and circles: {from, to}
  let shown = new Map(); // square -> piece code currently on screen
  let dragged = null; // {from, to}: a piece the user already carried there, so do not animate it
  let drag = null;

  const xy = (sq) => {
    const x = FILES.indexOf(sq[0]);
    const y = 8 - Number(sq[1]);
    return state.flipped ? [7 - x, 7 - y] : [x, y];
  };
  const nameAt = (x, y) => (state.flipped ? FILES[7 - x] + (y + 1) : FILES[x] + (8 - y));
  const premoving = () => Boolean(state.premovable) && state.chess.turn() !== state.premovable;

  // The position as displayed: the real one with queued premoves applied on top.
  function position() {
    const map = new Map(state.chess.board().flat().filter(Boolean).map((p) => [p.square, { type: p.type, color: p.color }]));
    for (const { from, to } of premoves) {
      const piece = map.get(from);
      if (!piece) continue;
      map.delete(from);
      map.set(to, piece.type === 'p' && (to[1] === '8' || to[1] === '1') ? { ...piece, type: 'q' } : piece);
    }
    return map;
  }

  function canSelect(name) {
    const piece = position().get(name);
    if (!piece) return false;
    if (premoving()) return piece.color === state.premovable;
    return piece.color === state.chess.turn() && (state.movable === 'both' || state.movable === piece.color);
  }

  function targets() {
    if (!state.selected) return [];
    if (!premoving()) return state.chess.moves({ square: state.selected, verbose: true }).map((m) => m.to);
    const piece = position().get(state.selected);
    return piece ? premoveTargets(piece.type, piece.color, state.selected) : [];
  }

  function render() {
    const map = position();
    const moves = targets();
    const next = new Map([...map].map(([sq, p]) => [sq, p.color + p.type]));
    squares.forEach((button, i) => {
      const x = i % 8;
      const y = Math.floor(i / 8);
      const name = nameAt(x, y);
      const piece = map.get(name);
      const classes = ['sq'];
      if ((FILES.indexOf(name[0]) + Number(name[1])) % 2 === 1) classes.push('dark');
      if (state.last && (state.last.from === name || state.last.to === name)) classes.push('last');
      if (state.selected === name) classes.push('sel');
      if (premoves.some((m) => m.from === name || m.to === name)) classes.push('pre');
      if (marks.some((m) => m.from === name && m.to === name)) classes.push('mark');
      if (state.hint === name) classes.push('hint');
      if (moves.includes(name)) classes.push('target');
      if (piece) classes.push('occupied');
      if (piece?.type === 'k' && piece.color === state.chess.turn() && state.chess.inCheck()) classes.push('check');
      button.className = classes.join(' ');
      button.dataset.sq = name;
      button.tabIndex = name === state.focus ? 0 : -1;
      button.setAttribute('aria-label', piece ? `${name}, ${piece.color === 'w' ? 'white' : 'black'} ${NAMES[piece.type]}` : name);
      // Rebuild only when the content changes, so a running slide is not cut off.
      const key = `${name} ${next.get(name) || ''}`;
      if (button.dataset.key !== key) {
        button.dataset.key = key;
        button.replaceChildren(
          ...[
            piece ? pieceEl(piece) : null,
            coords && x === 0 ? el('span', { class: 'coord rank', 'aria-hidden': 'true' }, name[1]) : null,
            coords && y === 7 ? el('span', { class: 'coord file', 'aria-hidden': 'true' }, name[0]) : null,
          ].filter(Boolean),
        );
      }
    });
    slide(shown, next);
    shown = next;
    drawArrows();
  }

  function slide(before, after) {
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((sq) => before.get(sq) !== after.get(sq));
    // A whole new position should just appear.
    if (changed.length > 4 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const to of changed) {
      const code = after.get(to);
      if (!code) continue;
      const from = changed.find((sq) => before.get(sq) === code && after.get(sq) !== code);
      if (!from || (dragged?.from === from && dragged.to === to)) continue;
      const [fx, fy] = xy(from);
      const [tx, ty] = xy(to);
      squares[ty * 8 + tx].querySelector('.piece')?.animate(
        [{ transform: `translate(${(fx - tx) * 100}%, ${(fy - ty) * 100}%)`, zIndex: 3 }, { transform: 'none', zIndex: 3 }],
        { duration: 200, easing: 'ease-out' },
      );
    }
    if (changed.length) dragged = null;
  }

  function arrowPath({ from, to }, color) {
    const [x1, y1] = xy(from).map((v) => v + 0.5);
    const [x2, y2] = xy(to).map((v) => v + 0.5);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const point = (d, side) => `${x2 - d * Math.cos(angle) - side * Math.sin(angle)},${y2 - d * Math.sin(angle) + side * Math.cos(angle)}`;
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', `M${x1},${y1} L${point(0.3, 0)} M${point(0.38, 0.22)} L${x2},${y2} L${point(0.38, -0.22)} Z`);
    path.setAttribute('stroke', color);
    path.setAttribute('fill', color);
    path.setAttribute('stroke-width', '.16');
    return path;
  }

  function drawArrows() {
    svg.replaceChildren(
      ...(state.arrow ? [arrowPath(state.arrow, 'rgba(26,115,232,.75)')] : []),
      ...marks.filter((m) => m.from !== m.to).map((m) => arrowPath(m, 'rgba(255,170,0,.8)')),
      ...(state.badge ? badge(state.badge) : []),
    );
  }

  // {square, text, color}: a small circle on the square's top-right corner.
  function badge({ square, text, color }) {
    const [x, y] = xy(square);
    const cx = Math.min(7.75, x + 0.85);
    const cy = Math.max(0.25, y + 0.15);
    const circle = document.createElementNS(svg.namespaceURI, 'circle');
    for (const [k, v] of Object.entries({ cx, cy, r: 0.24, fill: color })) circle.setAttribute(k, v);
    const label = document.createElementNS(svg.namespaceURI, 'text');
    for (const [k, v] of Object.entries({ x: cx, y: cy + 0.09, 'text-anchor': 'middle', 'font-size': 0.26, 'font-weight': 800, fill: '#fff' })) label.setAttribute(k, v);
    label.textContent = text;
    return [circle, label];
  }

  function choosePromotion(color) {
    return new Promise((resolve) => {
      const dialog = el('dialog', { 'aria-label': 'Choose promotion piece' });
      for (const type of ['q', 'n', 'r', 'b']) {
        dialog.append(el('button', { 'aria-label': NAMES[type], onclick: () => dialog.close(type) }, pieceEl({ type, color })));
      }
      dialog.addEventListener('close', () => { dialog.remove(); resolve(dialog.returnValue || null); });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  async function tryMove(from, to) {
    if (!targets().includes(to)) return false;
    if (premoving()) {
      premoves.push({ from, to });
      state.selected = null;
      render();
      return true;
    }
    const move = state.chess.moves({ square: from, verbose: true }).find((m) => m.to === to);
    state.selected = null;
    const fen = state.chess.fen();
    const promotion = move.promotion ? await choosePromotion(move.color) : undefined;
    // The position may have changed while the dialog was open.
    if (promotion !== null && state.chess.fen() === fen) onMove?.({ from, to, promotion });
    render();
    return true;
  }

  async function click(name) {
    state.focus = name;
    onSquare?.(name);
    if (state.selected && state.selected !== name && (await tryMove(state.selected, name))) return;
    if (state.selected !== name && canSelect(name)) state.selected = name;
    else {
      state.selected = null;
      premoves = []; // clicking elsewhere cancels them
    }
    render();
  }

  for (let i = 0; i < 64; i++) {
    const button = el('button', { type: 'button' });
    // Pointer clicks are handled on pointerdown (for dragging); detail 0 means keyboard.
    button.addEventListener('click', (e) => e.detail === 0 && click(button.dataset.sq));
    squares.push(button);
    root.append(button);
  }
  root.append(svg);

  const squareAt = (e) => {
    const sq = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq');
    return sq && root.contains(sq) ? sq.dataset.sq : null;
  };

  function toggleMark(from, to) {
    const rest = marks.filter((m) => m.from !== from || m.to !== to);
    marks = rest.length === marks.length ? [...marks, { from, to }] : rest;
    render();
  }

  function follow(e) {
    if (!drag?.piece) return;
    drag.piece.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`;
  }

  function release(e) {
    removeEventListener('pointermove', follow);
    removeEventListener('pointerup', release);
    removeEventListener('pointercancel', release);
    const { from, piece, right } = drag;
    drag = null;
    if (piece) {
      piece.style.transform = '';
      piece.classList.remove('dragging');
    }
    const to = e.type === 'pointerup' ? squareAt(e) : null;
    if (!to) return;
    if (right) toggleMark(from, to);
    else if (to !== from) {
      dragged = { from, to };
      tryMove(from, to).then((moved) => { if (!moved) { state.selected = null; dragged = null; render(); } });
    }
  }

  function track(value) {
    drag = value;
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    addEventListener('pointermove', follow);
  }

  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('pointerdown', (e) => {
    const name = e.target.closest('.sq')?.dataset.sq;
    if (!name || drag) return;
    e.target.releasePointerCapture?.(e.pointerId);
    if (e.button === 2) {
      // Right button: cancel premoves first, otherwise draw.
      if (premoves.length) { premoves = []; state.selected = null; render(); }
      else track({ from: name, right: true });
      return;
    }
    if (e.button !== 0) return;
    e.preventDefault();
    if (marks.length) { marks = []; render(); }
    if (canSelect(name) && state.selected !== name) {
      state.selected = name;
      state.focus = name;
      onSquare?.(name);
      render();
      const piece = e.target.closest('.sq').querySelector('.piece');
      piece?.classList.add('dragging');
      track({ from: name, piece, x: e.clientX, y: e.clientY });
    } else click(name);
  });
  root.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step || !e.target.dataset.sq) return;
    e.preventDefault();
    e.stopPropagation();
    const [x, y] = xy(e.target.dataset.sq);
    state.focus = nameAt(Math.min(7, Math.max(0, x + step[0])), Math.min(7, Math.max(0, y + step[1])));
    render();
    squares.find((b) => b.dataset.sq === state.focus).focus();
  });

  render();
  return {
    el: root,
    // movable: 'w', 'b', 'both' or null. premovable: 'w', 'b' or null.
    set(options) {
      const before = state.chess.fen();
      if ('fen' in options) state.chess = new Chess(options.fen);
      if ('chess' in options) state.chess = options.chess;
      for (const key of ['flipped', 'movable', 'premovable', 'last', 'hint', 'arrow', 'badge']) if (key in options) state[key] = options[key];
      if (!state.premovable) premoves = [];
      if (state.selected && !canSelect(state.selected)) state.selected = null;
      // Plans belong to a position. The same object may have been moved on, so compare what is shown.
      const moved = state.chess.fen() !== before || [...position()].some(([sq, p]) => shown.get(sq) !== p.color + p.type);
      if (moved) marks = [];
      render();
    },
    // The oldest queued premove, removed from the queue. The caller plays it if it is legal.
    shiftPremove: () => premoves.shift(),
    clearPremoves() { premoves = []; render(); },
    get flipped() { return state.flipped; },
  };
}
