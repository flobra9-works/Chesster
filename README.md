# Chesster

Chesster is an English chess trainer for **BanditOle** and 10+0 rapid on Chess.com. The training goal is to improve from roughly 500 to 1500 rapid Elo. The app combines openings, middlegame tactics, endgames, and reviews of your own games.

[Play Chesster online](https://flobra9-works.github.io/Chesster/)

## Review your games

[My Games](https://flobra9-works.github.io/Chesster/#games) opens with the 100 most recent rated 10+0 rapid games retrieved on December 9, 2026. **Refresh latest 100** uses the public Chess.com API to fetch current games, newest first. It skips malformed PGNs, deduplicates by game URL, and keeps the newest 100. Refreshed games are saved in the current browser.

- **Analyze position** asks Stockfish to evaluate the board at depth 14 and show a suggested line.
- **Find turning points** checks your moves at depth 10 and shows up to five large evaluation drops or missed/allowed forced mates. Select a result to see the position before the move.
- Stockfish starts in a browser worker when you request analysis. The single-threaded lite WebAssembly engine downloads on first use and needs no server or account. The evaluation is a fast review estimate, and each search can be canceled.

The initial snapshot in `src/analysis/banditole-games.json` contains public game URLs, opponent names, results, timestamps, starting positions and SAN moves. The engine is Stockfish.js 18.0.6 under GPLv3. [Chess.com public API](https://www.chess.com/news/view/published-data-api) · [Stockfish.js corresponding source](https://github.com/nmrugg/stockfish.js/tree/32d4b5ae40c01db88219bfbe2b82dbe6dec93832) · [GPLv3](https://www.gnu.org/licenses/gpl-3.0.html)

## Train

- **[Chess Principles](https://flobra9-works.github.io/Chesster/#principles)** covers a pre-move routine, calculation, piece values, and an interactive exchange example.
- **Openings** offers five recommendations for each color, plus the Scandinavian Defense and Queen’s Gambit Declined. In **Learn**, follow the explanations or play moves on the board. In **Practice**, recall the moves while Chesster plays the replies.
- **Middlegame** covers six positions, including forks, pins, back-rank mate, hanging pieces, and blocking check. **Endgame** covers five positions on opposition, pawn races, promotion, and mating with a queen or rook.
- **Review** brings up due and new positions. The first attempt sets the schedule. A miss or hint makes the card due in ten minutes. Successful due reviews extend the interval through 1, 3, 7, 14, 30 and 60 days. Progress stays in your browser.

The opening recommendations come from a sample of 6,718 rated Lichess 10+0 games. Both players had a Lichess rating of 400 to 1,199. The sample uses the first 16 MiB of each compressed archive for June, August, September, October, and November 2026. Results are grouped by opening prefix and ranked using the lower 95% Wilson bound of the observed win rate, with at least 50 games per ranked line. Black gets four choices against 1. e4 and one against 1. d4. [Lichess Open Database](https://database.lichess.org/)

Active recall and spaced practice inform the review feature. The intervals are heuristics. [Roediger & Karpicke (2006)](https://doi.org/10.1111/j.1467-9280.2006.01693.x) · [Cepeda et al. (2006)](https://doi.org/10.1037/0033-2909.132.3.354)

## Run locally

Requires Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
npm test
npx playwright install chromium
npm run test:e2e
```

Open [localhost:5173](http://localhost:5173). Playwright serves a production build on port 4173. Set `CHESSTER_CHROMIUM=/path/to/chromium` to use an installed Chromium.

`npm run build:pages` builds for `/Chesster/`. GitHub Pages serves the root of `gh-pages`, including `.nojekyll`. To regenerate the opening statistics, pass the 16-MiB archive prefixes to `python3 scripts/opening-stats.py`.

## Assets

- Chessnut pieces by Alexis Luengas, rendered from the Lichess SVG set. [Original project](https://github.com/LexLuengas/chessnut-pieces) · [Apache 2.0 license](public/pieces/LICENSE.txt)
- Locally hosted DM Sans and Fraunces. [DM Sans SIL Open Font License](public/fonts/OFL-DM-Sans.txt) · [Fraunces SIL Open Font License](public/fonts/OFL-Fraunces.txt)
