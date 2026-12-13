# Project Instructions

## About
Pawn Up: free chess-improvement website. Static files only; own name, design and lesson text.

## Tech Stack
- Plain HTML, CSS and JavaScript modules, no build step
- Vendored in `src/vendor/`: chess.js (rules), Stockfish 19 lite single-thread (engine, GPL-3.0), cburnett pieces
- Puzzles: sample of the Lichess database (CC0) in `src/data/puzzles.json`

## Conventions
- Pure logic goes in `src/js/logic.js` so node can test it
- Build DOM with `el()` from `src/js/ui.js`; never put user text in innerHTML
- Openings, lessons and drills are data in `src/js/content.js`; tests check their moves

## Commands
- Run: `python -m http.server 8137 --directory src`
- Test: `node --test tests/site.test.mjs`
- Assets: `node scripts/get_assets.mjs`
