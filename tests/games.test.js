import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeChessComGame } from '../src/analysis/games.js';

const archiveGame = {
  url: 'https://www.chess.com/game/live/1',
  pgn: '1. e4 e5 2. Nf3 *',
  time_class: 'rapid',
  time_control: '600',
  rules: 'chess',
  white: { username: 'Opponent' },
  black: { username: 'banditole' },
};

test('a ten-minute Rapid game supplies FEN and UCI for an engine adapter', () => {
  const game = normalizeChessComGame(archiveGame);
  assert.equal(game.id, archiveGame.url);
  assert.equal(game.playerColor, 'b');
  assert.equal(game.initialFen, game.moves[0].before);
  assert.equal(game.moves[0].after, game.moves[1].before);
  assert.deepEqual(game.moves.map(move => move.uci), ['e2e4', 'e7e5', 'g1f3']);
});

test('the normalizer filters different formats and surfaces invalid PGN', () => {
  for (const overrides of [
    { time_class: 'blitz' }, { time_control: '900+10' }, { rules: 'chess960' },
    { black: { username: 'Other' } }, { pgn: undefined },
  ]) assert.equal(normalizeChessComGame({ ...archiveGame, ...overrides }), null);
  assert.throws(() => normalizeChessComGame({ ...archiveGame, pgn: '1. e5' }));
});
