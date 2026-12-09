import test from 'node:test';
import assert from 'node:assert/strict';
import { chessComApi, importLatestGames, latestGames, normalizeChessComGame, outcomeFor, replayGame } from '../src/analysis/games.js';
import snapshot from '../src/analysis/banditole-games.json' with { type: 'json' };

const archiveGame = {
  url: 'https://www.chess.com/game/live/1',
  pgn: '[Result "0-1"]\n\n1. e4 e5 2. Nf3 0-1',
  rated: true,
  time_class: 'rapid',
  time_control: '600',
  rules: 'chess',
  end_time: 1796756694,
  white: { username: 'Opponent' },
  black: { username: 'banditole' },
};

test('a rated ten-minute rapid game replays from a compact normalized record', () => {
  const game = normalizeChessComGame(archiveGame);
  const moves = replayGame(game);
  assert.equal(game.id, archiveGame.url);
  assert.equal(game.playerColor, 'b');
  assert.equal(outcomeFor(game), 'Win');
  assert.equal(game.initialFen, moves[0].before);
  assert.equal(moves[0].after, moves[1].before);
  assert.deepEqual(moves.map(move => move.lan), ['e2e4', 'e7e5', 'g1f3']);
});

test('the normalizer filters different formats and surfaces invalid PGN', () => {
  for (const overrides of [
    { time_class: 'blitz' }, { time_control: '900+10' }, { rules: 'chess960' }, { rated: false },
    { black: { username: 'Other' } }, { pgn: undefined },
  ]) assert.equal(normalizeChessComGame({ ...archiveGame, ...overrides }), null);
  assert.throws(() => normalizeChessComGame({ ...archiveGame, pgn: '1. e5' }));
});

test('archive import keeps the newest 100 distinct games and skips malformed PGN', async () => {
  const november = 'https://api.chess.com/pub/player/banditole/games/2026/11';
  const december = 'https://api.chess.com/pub/player/banditole/games/2026/12';
  const requested = [];
  const games = Array.from({ length: 102 }, (_, index) => ({
    ...archiveGame, end_time: archiveGame.end_time + index, url: `https://www.chess.com/game/live/${index + 1}`,
  }));
  const result = await importLatestGames({
    fetcher: async url => {
      requested.push(url);
      if (url === chessComApi) return Response.json({ archives: [december, november] });
      return Response.json({ games: [games[0], ...games, { ...archiveGame, pgn: '1. e5' }] });
    },
  });
  assert.deepEqual(requested, [chessComApi, december]);
  assert.equal(result.games.length, 100);
  assert.equal(result.games[0].id, games.at(-1).url);
  assert.equal(result.games.at(-1).id, games[2].url);
  assert.equal(result.skipped, 1);
});

test('the preloaded snapshot contains 100 unique games in order and every move replays', () => {
  assert.equal(snapshot.games.length, 100);
  assert.deepEqual(latestGames(snapshot.games), snapshot.games);
  for (const game of snapshot.games) assert.equal(replayGame(game).length, game.moves.length);
});
