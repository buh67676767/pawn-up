# Pawn Up

> A free chess training website: play the computer, solve puzzles, review games, learn.

**Play it: https://buh67676767.github.io/pawn-up/**

## Features
- Play Stockfish at 8 strengths, with hints, take-backs and premoves
- Sliding pieces, drag and drop, right-click squares and arrows for planning
- Learn: 45 lessons in Beginner, Intermediate and Advanced levels, with coaching and stars
- Puzzles: rated (by theme), daily, puzzle rush, and your own mistakes
- Game review for any PGN: accuracy, move ratings, eval graph, move-by-move coach and retry
- Openings trainer, endgame drills, board-vision trainer
- Progress page with backup and restore

No account needed: progress is saved in the browser. Optional Google sign-in (Firebase) syncs it between devices; access rules are in `firestore.rules`.

## Run it

```powershell
node --version   # only needed for tests and asset download
python -m http.server 8137 --directory src
```

Then open http://localhost:8137 (opening `index.html` as a file does not work).

## Test

```powershell
node --test tests/site.test.mjs
```

## Publish
`src/` is the whole website, served by GitHub Pages from the `gh-pages` branch. After committing, update it with:

```powershell
git push origin main
```

```powershell
git subtree push --prefix src origin gh-pages
```
Stockfish is GPL-3.0, so keep the source public and keep the licence files in `src/vendor/`.
Pieces are "cburnett" by Colin M.L. Burnett (see `src/vendor/pieces/LICENSE.txt`).

## Refresh the engine, library and puzzles

```powershell
node scripts/get_assets.mjs
```

## Not included
Online play against people, leaderboards, videos and computer "personalities".
