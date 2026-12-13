import { mateToCp, whiteScore } from './logic.js';

let worker;
let listener = null;
let queue = Promise.resolve();

function send(command) { worker.postMessage(command); }

function until(prefix, onLine) {
  return new Promise((resolve, reject) => {
    worker.onerror = () => reject(new Error('The chess engine failed to load.'));
    listener = (line) => {
      onLine?.(line);
      if (line.startsWith(prefix)) { listener = null; resolve(line); }
    };
  });
}

async function start() {
  worker = new Worker('vendor/stockfish-19-lite-single.js');
  worker.onmessage = (e) => listener?.(String(e.data));
  const ready = until('uciok');
  send('uci');
  await ready;
}

let started;

// Returns {best, cp, second} with scores from White's side, or null if stale() says nobody wants it any more.
export function search(chess, { depth = 14, movetime, skill = 20, elo, lines = 1, stale } = {}) {
  const fen = chess.fen();
  const turn = chess.turn();
  const job = queue.then(async () => {
    if (stale?.()) return null;
    await (started ??= start());
    send(`setoption name Skill Level value ${skill}`);
    send(`setoption name MultiPV value ${lines}`);
    send(`setoption name UCI_LimitStrength value ${Boolean(elo)}`);
    if (elo) send(`setoption name UCI_Elo value ${elo}`);
    const ready = until('readyok');
    send('isready');
    await ready;
    const scores = [0, null];
    const done = until('bestmove', (line) => {
      const match = line.match(/^info .*\bscore (cp|mate) (-?\d+)(?!.*bound)/);
      const rank = Number(line.match(/ multipv (\d+) /)?.[1] ?? 1);
      if (match && rank <= 2) scores[rank - 1] = whiteScore(match[1] === 'cp' ? +match[2] : mateToCp(+match[2]), turn);
    });
    send(`position fen ${fen}`);
    send(movetime ? `go depth ${depth} movetime ${movetime}` : `go depth ${depth}`);
    const best = (await done).split(' ')[1];
    return { best: best === '(none)' ? null : best, cp: scores[0], second: scores[1] };
  });
  queue = job.catch(() => { started = undefined; worker?.terminate(); });
  return job;
}

export function stop() { if (worker && listener) send('stop'); }
