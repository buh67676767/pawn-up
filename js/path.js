// The Learn page: every lesson as a tile on a path that climbs from the bottom of the screen.
import { LESSONS, TIERS } from './content.js';
import { el, store } from './ui.js';

export const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

const COLUMNS = [83, 165, 247]; // tile centres, in px
const WEAVE = [0, 1, 2, 1]; // left, middle, right, middle
const STEP = 62;
const ICONS = {
  rook: 'wR', bishop: 'wB', queen: 'wQ', knight: 'wN', pawn: 'wP', king: 'wK',
  check: '🛡️', castling: '🏰', enpassant: '💨', promotion: '🌟', backrank: 'wR', ladder: '🪜', rookmate: '🏆', queenmate: '👑', smothered: 'wN',
  scholar: '🎓', foolsmate: '⚡', forktrick: '🎩', elephant: '🐘', legal: '🎭',
  hanging: '🎁', fork: '🍴', pin: '📌', skewer: '🍢', discovered: '🔦', defender: '✂️',
  arabian: '🌙', anastasia: '🗡️', boden: '❌', epaulette: '🎖️', battery: '🔋', principles: '🧭', opposition: '⚔️',
  seventh: '7️⃣', outpost: '🚩', doubled: '⏸️', doublecheck: '‼️', decoy: '🦆', trapped: '🕸️', pinattack: '🔨', underpromotion: '🐴',
  square: '📐', keysquares: '🔑', bridge: '🌉', skewerpromo: '🚀',
};

const svg = (tag, attributes, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
  node.append(...children);
  return node;
};

const DIAMOND = 'M45 4 Q52 0 59 4 L98 31 Q104 37 98 43 L59 70 Q52 74 45 70 L6 43 Q0 37 6 31 Z';
const tile = (round) => svg('svg', { viewBox: '0 0 104 84', 'aria-hidden': 'true' },
  ...[['edge', 8], ['face', 0]].map(([kind, dy]) => (round
    ? svg('ellipse', { class: kind, cx: 52, cy: 37 + dy, rx: 44, ry: 34 })
    : svg('path', { class: kind, d: DIAMOND, transform: `translate(0 ${dy})` }))));

export function course(root) {
  const done = (l) => store.lessons.includes(l.id);
  const next = LESSONS.find((l) => !done(l));
  const finished = LESSONS.filter(done).length;

  // Bottom-to-top order: each unit's lessons, then its checkpoint.
  const stops = TIERS.flatMap(([tier, units]) => units.flatMap((unit) => {
    const inUnit = LESSONS.filter((l) => l.level === unit);
    return [...inUnit.map((lesson) => ({ lesson })), { tier, unit, inUnit }];
  }));
  const height = stops.length * STEP + 110;
  const path = el('div', { class: 'path', style: `height:${height}px` });
  let current = null;

  stops.forEach(({ lesson, tier, unit, inUnit }, i) => {
    const column = WEAVE[i % WEAVE.length];
    const top = height - 90 - (i + 1) * STEP;
    const at = `left:${COLUMNS[column]}px;top:${top}px`;
    const label = el('div', { class: 'stop-label', style: `top:${top + 16}px` });

    if (lesson) {
      const state = done(lesson) ? 'done' : lesson === next ? 'next' : 'ahead';
      const icon = ICONS[lesson.id] || 'wP';
      const earned = store.stars[lesson.id];
      const node = el('a', {
        class: `stop ${state}`, style: at, href: `#learn/${lesson.id}`,
        'aria-label': `${lesson.title}${state === 'done' ? ', completed' : state === 'next' ? ', next lesson' : ''}`,
      }, tile(false),
      icon.length === 2 && icon.startsWith('w')
        ? el('img', { class: 'glyph', src: `vendor/pieces/${icon}.svg`, alt: '' })
        : el('span', { class: 'glyph', 'aria-hidden': 'true' }, icon),
      state === 'done' ? el('span', { class: 'tick', 'aria-hidden': 'true' }, '✓') : null,
      state === 'next' ? el('span', { class: 'flag', 'aria-hidden': 'true' }, 'Next') : null);
      if (state === 'next') current = node;
      label.className += ` ${state}`;
      label.append(el('strong', {}, lesson.title), earned ? el('span', { class: 'stars', role: 'img', 'aria-label': `${earned} of 3 stars` }, stars(earned)) : '');
      path.append(node, label);
    } else {
      const count = inUnit.filter(done).length;
      const complete = count === inUnit.length;
      label.className += ' unit';
      label.append(el('span', { class: 'dim small' }, tier), el('strong', {}, unit), el('span', { class: 'small' }, `${count} of ${inUnit.length}`));
      path.append(el('div', { class: `stop checkpoint ${complete ? 'done' : 'ahead'}`, style: at, 'aria-hidden': 'true' }, tile(true), el('span', { class: 'glyph cap' }, '🎓')), label);
    }

    // A chess piece stands across from every tile on the outer columns.
    if (column !== 1) {
      path.append(el('img', { class: 'decor', alt: '', style: `left:${COLUMNS[2 - column]}px;top:${top - 6}px`, src: `vendor/pieces/w${'PRNBQ'[Math.floor(i / 2) % 5]}.svg` }));
    }
  });

  const scroller = el('div', { class: 'path-scroll', tabindex: '0', 'aria-label': 'Lesson path' }, path);
  root.append(el('div', { class: 'learn' },
    scroller,
    el('div', { class: 'panel' },
      el('h1', {}, 'Learn chess'),
      el('div', { class: 'rating' }, `${Math.round((finished / LESSONS.length) * 100)}%`),
      el('progress', { max: LESSONS.length, value: finished, 'aria-label': 'Course progress' }),
      el('p', {}, `${finished} of ${LESSONS.length} lessons complete`),
      next ? el('a', { class: 'cta primary wide', href: `#learn/${next.id}` }, `Continue: ${next.title}`) : el('p', { class: 'good' }, 'Course complete!'),
      ),
    el('div', { class: 'panel practise' },
      el('h2', {}, 'Practise'),
      [['openings', 'Openings trainer'], ['endgames', 'Endgame practice'], ['vision', 'Board vision']].map(([hash, title]) => el('a', { class: 'cta wide', href: `#${hash}` }, title)))));

  // Scale the pixel drawing with the interface, but never wider than its column.
  const fit = () => {
    const size = parseFloat(getComputedStyle(document.documentElement).fontSize);
    path.style.zoom = Math.min(size / 16, scroller.clientWidth / 500);
  };
  fit();
  new ResizeObserver(fit).observe(scroller);

  // Open the path where the learner is: the next lesson, or the summit.
  if (current) scroller.scrollTop += current.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientHeight * 0.6;
}
