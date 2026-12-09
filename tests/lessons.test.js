import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { cards, germanSAN, lessons, positionAt } from '../src/training/lessons.js';

test('the opening lines replay legally and every practice card belongs to the player', () => {
  assert.equal(lessons.length, 4);
  assert.equal(cards.length, new Set(cards.map(card => card.id)).size);
  for (const lesson of lessons) {
    const game = new Chess();
    for (const [index, move] of lesson.plies.entries()) {
      assert.equal(positionAt(lesson, index).fen(), game.fen());
      assert.equal(game.move(move.san).after, move.after);
      assert.ok(move.title && move.explanation);
    }
    assert.equal(positionAt(lesson, lesson.plies.length).fen(), game.fen());
    assert.equal(lesson.plies.at(-1).color, lesson.side);
    assert.deepEqual(lesson.cards.map(card => card.ply),
      lesson.plies.flatMap((move, index) => move.color === lesson.side ? [index] : []));
  }
});

test('German notation translates pieces and promotion', () => {
  assert.equal(germanSAN('Nf3'), 'Sf3');
  assert.equal(germanSAN('Bxc4+'), 'Lxc4+');
  assert.equal(germanSAN('a8=Q#'), 'a8=D#');
  assert.equal(germanSAN('O-O'), 'O-O');
});
