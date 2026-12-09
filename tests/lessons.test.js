import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { acceptsMove, cards, germanSAN, lessons, lessonsById, lessonsByPhase, positionAt } from '../src/training/lessons.js';
import stats from '../src/training/opening-stats.json' with { type: 'json' };

test('every line replays legally from its starting position and practice uses the player’s color', () => {
  assert.deepEqual(Object.values(lessonsByPhase).map(group => group.length), [12, 6, 5]);
  assert.equal(cards.length, new Set(cards.map(card => card.id)).size);
  for (const lesson of lessons) {
    const game = new Chess(lesson.plies[0].before);
    for (const [index, move] of lesson.plies.entries()) {
      assert.equal(positionAt(lesson, index).fen(), game.fen());
      assert.equal(game.move(move.san).after, move.after);
      assert.ok(move.title && move.explanation);
    }
    const final = positionAt(lesson, lesson.plies.length);
    assert.equal(final.fen(), game.fen());
    if (lesson.goal === 'mate') assert.equal(final.isCheckmate(), true, lesson.id);
    assert.equal(lesson.plies.at(-1).color, lesson.side);
    assert.deepEqual(lesson.cards.map(card => card.ply),
      lesson.plies.flatMap((move, index) => move.color === lesson.side ? [index] : []));
  }
});

test('each recommended opening has a matching lesson and an eligible observed prefix', () => {
  assert.equal(stats.games, Object.values(stats.gamesByMonth).reduce((sum, value) => sum + value, 0));
  for (const side of ['w', 'b']) {
    assert.equal(stats.recommended[side].length, 5);
    for (const id of stats.recommended[side]) {
      const lesson = lessonsById[id];
      const entry = stats.entries[id];
      assert.equal(lesson.side, side);
      assert.equal(entry.side, side);
      assert.deepEqual(lesson.plies.slice(0, entry.sequence.length).map(move => move.san), entry.sequence);
      assert.equal(entry.wins + entry.draws + entry.losses, entry.games);
      assert.ok(entry.games >= stats.minimumGames);
    }
  }
  assert.deepEqual(stats.recommended.b.map(id => stats.entries[id].sequence[0]), ['e4', 'e4', 'e4', 'e4', 'd4']);
});

test('promotion choices are graded by piece as well as destination', () => {
  const lesson = lessonsById.promotion;
  const game = positionAt(lesson, 0);
  const movements = game.moves({ square: 'e7', verbose: true });
  assert.equal(movements.length, 4);
  assert.deepEqual(movements.filter(move => acceptsMove(lesson, 0, move)).map(move => move.promotion), ['q']);
});

test('German notation translates pieces and promotion', () => {
  assert.equal(germanSAN('Nf3'), 'Sf3');
  assert.equal(germanSAN('Bxc4+'), 'Lxc4+');
  assert.equal(germanSAN('a8=Q#'), 'a8=D#');
  assert.equal(germanSAN('O-O'), 'O-O');
});
