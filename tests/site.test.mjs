// Run: node --test tests/site.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Chess } from '../src/vendor/chess.js';
import { ENDGAMES, LESSONS, OPENINGS, TIERS } from '../src/js/content.js';
import { bookMoves, classify, fromUci, isReachable, mergeProgress, isSacrifice, pickPuzzle, premoveTargets, reviewGame, updateRating, whiteScore } from '../src/js/logic.js';
import { validData } from '../src/js/ui.js';

test('opening lines are legal', () => {
  for (const o of OPENINGS) {
    const chess = new Chess();
    for (const san of o.line.split(' ')) assert.equal(chess.move(san).san, san, o.name);
  }
});

test('lesson solutions are legal and written as chess.js writes them', () => {
  for (const lesson of LESSONS) {
    for (const { fen, solution, then = [] } of lesson.exercises) {
      for (const san of solution) assert.equal(new Chess(fen).move(san).san, san, lesson.id);
      const chess = new Chess(fen);
      for (const san of [solution[0], ...then]) assert.equal(chess.move(san).san, san, `${lesson.id}: ${san}`);
      assert.equal(then.length % 2, 0, `${lesson.id} must end on the student's move`);
    }
  }
});

test('endgame positions are playable', () => {
  for (const d of ENDGAMES) assert.equal(new Chess(d.fen).isGameOver(), false, d.id);
});

test('every puzzle line replays', () => {
  const puzzles = JSON.parse(readFileSync(new URL('../src/data/puzzles.json', import.meta.url)));
  assert.ok(puzzles.length > 1000);
  for (const [id, fen, moves] of puzzles) {
    const chess = new Chess(fen);
    assert.doesNotThrow(() => moves.split(' ').forEach((m) => chess.move(fromUci(m))), id);
  }
});

test('review labels and accuracy', () => {
  assert.equal(classify(30, false), 'blunder');
  assert.equal(classify(30, true), 'best');
  const [white, black] = reviewGame([{ color: 'w', from: 'e2', to: 'e4' }, { color: 'b', from: 'e7', to: 'e5' }], [0, -600, -600], ['d2d4', 'e7e5']);
  assert.equal(white.label, 'blunder');
  assert.equal(black.label, 'best');
  assert.ok(white.accuracy < 30 && black.accuracy > 99);
  assert.equal(whiteScore(120, 'b'), -120);
});

test('puzzle rating and selection', () => {
  assert.ok(updateRating(800, 800, true, 0) > 800);
  assert.ok(updateRating(800, 800, false, 0) < 800);
  const rows = [['a', '', '', 500, 'fork'], ['b', '', '', 2000, 'pin']];
  assert.equal(pickPuzzle(rows, 500, new Set(), '')[0], 'a');
  assert.equal(pickPuzzle(rows, 500, new Set(['a']), '')[0], 'b');
  assert.equal(pickPuzzle(rows, 500, new Set(), 'pin')[0], 'b');
  assert.equal(pickPuzzle(rows, 500, new Set(), 'none'), null);
});

test('bad saved data is rejected', () => {
  assert.equal(validData({ lessons: ['fork'] }), true);
  assert.equal(validData({ games: 'x' }), false);
  assert.equal(validData({ puzzle: { rating: '800' } }), false);
  assert.equal(validData(null), false);
  assert.equal(validData({ games: [null] }), false);
});

test('premove patterns', () => {
  assert.deepEqual(premoveTargets('n', 'w', 'b1').sort(), ['a3', 'c3', 'd2']);
  assert.deepEqual(premoveTargets('p', 'w', 'e2').sort(), ['d3', 'e3', 'e4', 'f3']);
  assert.deepEqual(premoveTargets('p', 'b', 'a7').sort(), ['a5', 'a6', 'b6']);
  assert.ok(premoveTargets('k', 'b', 'e8').includes('g8'));
  assert.ok(!premoveTargets('k', 'w', 'e4').includes('g4'));
});

test('lesson ids are unique and every unit is grouped', () => {
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  assert.deepEqual([...new Set(LESSONS.map((l) => l.level))], TIERS.flatMap(([, units]) => units));
  const units = LESSONS.map((l) => l.level).filter((level, i, all) => level !== all[i - 1]);
  assert.equal(new Set(units).size, units.length);
});

test('book, sacrifice and special move ratings', () => {
  assert.deepEqual(bookMoves(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'h6'], OPENINGS), { plies: 5, name: 'Ruy Lopez' });
  assert.equal(bookMoves(['a4'], OPENINGS).plies, 0);

  const sacrifice = (fen, san) => { const chess = new Chess(fen); const move = chess.move(san); return isSacrifice(move, chess); };
  assert.equal(sacrifice('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'Bxf7+'), true);
  assert.equal(sacrifice('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Nf3'), false);

  const moves = [{ color: 'w', from: 'a2', to: 'a3' }, { color: 'b', from: 'a7', to: 'a6' }];
  assert.equal(reviewGame(moves, [0, -400, -400], ['b1c3', 'a7a6'], { seconds: [null, 100] })[1].label, 'great');
  assert.equal(reviewGame(moves, [0, -400, 0], ['b1c3', 'd7d5'])[1].label, 'miss');
  assert.equal(reviewGame(moves, [0, 0, 0], ['a2a3', 'a7a6'], { bookPlies: 2 })[0].label, 'book');
  assert.equal(reviewGame(moves, [0, 0, 0], ['a2a3', 'h7h6'], { sacrifices: [true, false] })[0].label, 'brilliant');
});

test('lesson and endgame positions are possible', () => {
  for (const l of LESSONS) for (const e of l.exercises) assert.ok(isReachable(new Chess(e.fen)), l.id);
  for (const d of ENDGAMES) assert.ok(isReachable(new Chess(d.fen)), d.id);
  assert.equal(isReachable(new Chess('4k3/8/8/8/8/8/4Q3/6K1 w - - 0 1')), false);
});

test('merging a device with an account loses nothing', () => {
  const blank = { puzzle: { rating: 400, attempts: 0, bestStreak: 0, seen: [] }, rush: { 3: 0 }, games: [], mistakes: [], lessons: [], stars: {}, openings: {}, endgames: [], vision: 0 };
  const phone = { ...blank, puzzle: { rating: 900, attempts: 30, bestStreak: 4, seen: ['a'] }, lessons: ['rook'], stars: { rook: 2 }, games: [{ pgn: '1. e4', date: '2026-01-01' }] };
  const laptop = { ...blank, puzzle: { rating: 500, attempts: 5, bestStreak: 5, seen: ['b'] }, lessons: ['pin'], stars: { rook: 3 }, games: [{ pgn: '1. e4', date: '2026-01-01' }, { pgn: '1. d4', date: '2026-02-01' }], vision: 7 };
  const merged = mergeProgress(laptop, phone);
  assert.equal(merged.puzzle.rating, 900);
  assert.equal(merged.puzzle.bestStreak, 5);
  assert.deepEqual(merged.puzzle.seen.sort(), ['a', 'b']);
  assert.deepEqual(merged.lessons.sort(), ['pin', 'rook']);
  assert.equal(merged.stars.rook, 3);
  assert.deepEqual(merged.games.map((g) => g.pgn), ['1. d4', '1. e4']);
  assert.equal(merged.vision, 7);
  assert.deepEqual(mergeProgress(phone, {}).lessons, ['rook']);
});
