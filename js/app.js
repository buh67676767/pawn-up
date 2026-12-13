import { account, privacy, startSync } from './account.js';
import * as analysis from './analysis.js';
import { createBoard } from './board.js';
import { endgames, vision } from './drills.js';
import * as play from './play.js';
import * as puzzles from './puzzles.js';
import { lessons, openings } from './study.js';
import { el, replaceStore, store, validData } from './ui.js';

function home(root) {
  const preview = createBoard({ coords: false });
  preview.el.setAttribute('inert', '');
  root.append(el('div', { class: 'hero' },
    preview.el,
    el('div', {},
      el('h1', {}, 'Get better at chess. Everything is free.'),
      el('p', { class: 'dim' }, 'No account needed, no daily limits, no ads. Sign in only if you want your progress on every device.'),
      [['play', 'Play the computer'], ['puzzles', 'Solve puzzles'], ['learn', 'Learn'], ['analysis', 'Review a game']]
        .map(([hash, title], i) => el('a', { class: `cta wide${i === 0 ? ' primary' : ''}`, href: `#${hash}` }, title)))));
}

function ratingGraph(history) {
  if (history.length < 2) return el('p', { class: 'dim' }, 'Solve a few rated puzzles to see a graph.');
  const low = Math.min(...history);
  const span = Math.max(1, Math.max(...history) - low);
  const points = history.map((r, i) => `${(i / (history.length - 1)) * 300},${95 - ((r - low) / span) * 90}`).join(' ');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 300 100');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Puzzle rating went from ${history[0]} to ${history.at(-1)}`);
  const line = document.createElementNS(svg.namespaceURI, 'polyline');
  line.setAttribute('points', points);
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', 'var(--accent)');
  line.setAttribute('stroke-width', '2');
  svg.append(line);
  return svg;
}

function progress(root) {
  const p = store.puzzle;
  const count = (outcome) => store.games.filter((g) => g.outcome === outcome).length;
  const message = el('p', { role: 'status' });

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(store)], { type: 'application/json' }));
    el('a', { href: url, download: 'pawn-up-backup.json' }).click();
    URL.revokeObjectURL(url);
  };
  const file = el('input', {
    type: 'file', accept: '.json', 'aria-label': 'Restore a backup file',
    onchange: async () => {
      try {
        const data = JSON.parse(await file.files[0].text());
        if (!validData(data)) throw new Error('shape');
        if (!confirm('Replace your current progress with this backup?')) return;
        replaceStore(data);
        route();
      } catch {
        message.textContent = 'That file is not a Pawn Up backup.';
      }
    },
  });

  root.append(
    el('h1', {}, 'Your progress'),
    el('div', { class: 'cards' },
      [['Puzzle rating', p.rating], ['Puzzles solved', `${p.solved}/${p.attempts}`], ['Best streak', p.bestStreak],
        ['Games W / L / D', `${count('win')} / ${count('loss')} / ${count('draw')}`], ['Lessons done', store.lessons.length], ['Endgames mastered', store.endgames.length]]
        .map(([label, value]) => el('div', { class: 'card' }, el('span', { class: 'dim' }, label), el('div', { class: 'big' }, String(value))))),
    el('h2', {}, 'Puzzle rating'), ratingGraph(p.history),
    el('h2', {}, 'Recent games'),
    store.games.length
      ? el('table', {}, store.games.slice(0, 20).map((g) => el('tr', {},
        el('td', {}, String(g.date)), el('td', {}, String(g.level)), el('td', {}, `${g.outcome}${g.aided ? ' (with help)' : ''}`),
        el('td', {}, el('button', { onclick: () => { sessionStorage.setItem('review', String(g.pgn)); location.hash = 'analysis'; } }, 'Review')))))
      : el('p', { class: 'dim' }, 'No finished games yet.'),
    el('h2', {}, 'Backup'),
    el('div', { class: 'row' }, el('button', { onclick: download }, 'Download backup'), file,
      el('button', { onclick: () => { if (confirm('Erase all progress? This cannot be undone.')) { replaceStore({}); route(); } } }, 'Reset progress')),
    message,
  );
}

const views = { home, play: play.mount, puzzles: puzzles.mount, analysis: analysis.mount, openings, learn: lessons, endgames, vision, progress, account, privacy };
const app = document.getElementById('app');
let cleanup;

function route() {
  const [name, arg] = location.hash.slice(1).split('/');
  const view = Object.hasOwn(views, name) ? name : 'home';
  cleanup?.();
  app.replaceChildren();
  cleanup = views[view](app, arg);
  const section = ['openings', 'endgames', 'vision'].includes(view) ? 'learn' : view;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === `#${section}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', route);
route();
startSync(route);
