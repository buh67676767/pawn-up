# Project Instructions

## About
Pawn Up: free chess-improvement website. Static files only; own name, design and lesson text.

## Tech Stack
- Plain HTML, CSS and JavaScript modules, no build step
- Optional accounts: Firebase Auth (Google) and Firestore from gstatic, in `src/js/account.js`; rules in `firestore.rules` are pasted into the console by hand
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

## Publishing
- Live site: https://buh67676767.github.io/pawn-up/ (GitHub Pages, `gh-pages` branch = contents of `src/`). The repo is public.
- After committing: `git push origin main`, then `git subtree push --prefix src origin gh-pages`
- After editing a file, the browser may serve the old module: hard refresh (Ctrl+F5)
- A FEN with the side not to move in check crashes the engine; `isReachable` in `logic.js` guards it

## Where we left off
_Last updated: 2026-12-13_

**Current goal:** a free chess-improvement website.

**Status:** live. Optional Google accounts published; real sign-in not yet tested. 12 tests pass. Play, puzzles, game review, 45 lessons on a path, openings, endgames and vision all work in the desktop built-in browser.

**In progress:** nothing.

**Next steps:**
1. (done) `firestore.rules` pasted into the Firebase console
2. User tries sign-in on the live site; fix anything reported

**Open questions for the user:**
- Add the engine source link and piece licence texts? (offered, unanswered)

**Don't retry:** the all-puzzle engine check of opponent replies was cancelled by the user ("nvm"); don't restart it unasked. Puzzle replies are the Lichess database lines.

**Not checked:** real phones/touch (no arrows on touch), Firefox, Safari.

Full history: `.claude/session-log.md`
