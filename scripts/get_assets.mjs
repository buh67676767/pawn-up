// Fetches the engine, rules library and a puzzle sample into src/. Run: node scripts/get_assets.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createZstdDecompress } from 'node:zlib';

const out = (p) => new URL(`../src/${p}`, import.meta.url);
const SF = 'https://unpkg.com/stockfish@19.0.2';

async function get(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function save(url, path, sha256) {
  const buf = await get(url);
  if (sha256 && createHash('sha256').update(buf).digest('base64') !== sha256) throw new Error(`hash mismatch: ${url}`);
  writeFileSync(out(path), buf);
  console.log(path, buf.length);
}

await save(`${SF}/bin/stockfish-19-lite-single.js`, 'vendor/stockfish-19-lite-single.js', 'Lsuod1DcTb1HCFwZdWEJgPDO26h+urLkepH0O6XDQEw=');
await save(`${SF}/bin/stockfish-19-lite-single.wasm`, 'vendor/stockfish-19-lite-single.wasm', '7k8RW9stMsrflsraEEoFtewlfXrW9XWCGQtJvHHwlt4=');
await save(`${SF}/Copying.txt`, 'vendor/stockfish-LICENSE.txt');
await save('https://unpkg.com/chess.js@1.4.0/dist/esm/chess.js', 'vendor/chess.js');
await save('https://unpkg.com/chess.js@1.4.0/LICENSE', 'vendor/chess-LICENSE.txt');

// Only the first 8 MB of the database: rows are in random id order, so it is a fair sample.
const part = await get('https://database.lichess.org/lichess_db_puzzle.csv.zst', { Range: 'bytes=0-8388607' });
const chunks = [];
await new Promise((done) => {
  const z = createZstdDecompress();
  z.on('data', (c) => chunks.push(c));
  z.on('error', done); // expected: the stream is cut off mid-frame
  z.on('end', done);
  z.end(part);
});
const rows = Buffer.concat(chunks).toString().split('\n').slice(1, -1);

// PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,...
const bands = new Map();
for (const row of rows) {
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = row.split(',');
  if (+popularity < 85 || +plays < 500 || +deviation > 90) continue;
  const band = Math.floor(+rating / 100);
  if (!bands.has(band)) bands.set(band, []);
  if (bands.get(band).length < 300) bands.get(band).push([id, fen, moves, +rating, themes]);
}
const puzzles = [...bands.values()].flat().sort((a, b) => a[3] - b[3]);
if (puzzles.length < 1000) throw new Error(`only ${puzzles.length} puzzles from ${rows.length} rows`);
writeFileSync(out('data/puzzles.json'), JSON.stringify(puzzles));
console.log(`data/puzzles.json: ${puzzles.length} puzzles from ${rows.length} rows, ratings ${puzzles[0][3]}-${puzzles.at(-1)[3]}`);

// Pieces: "cburnett" by Colin M.L. Burnett (GPLv2+ / BSD), see src/vendor/pieces/LICENSE.txt.
mkdirSync(out('vendor/pieces'), { recursive: true });
for (const piece of ['w', 'b'].flatMap((c) => [...'KQRBNP'].map((p) => c + p))) {
  await save(`https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/cburnett/${piece}.svg`, `vendor/pieces/${piece}.svg`);
}
