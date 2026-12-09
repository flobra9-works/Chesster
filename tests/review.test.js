import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluationDelta, evaluationLabel, lineAsSan } from '../src/analysis/review.js';
import { parseEngineInfo } from '../src/analysis/uci.js';

const cp = value => ({ score: { type: 'cp', value } });
const mate = value => ({ score: { type: 'mate', value } });

test('review compares scores on opposite sides of the move and recognizes mate swings', () => {
  assert.equal(evaluationDelta(cp(80), cp(-80)), null);
  assert.equal(evaluationDelta(cp(70), cp(180)).severity, 250);
  assert.equal(evaluationDelta(cp(20), mate(2)).label, 'Allowed a forced mate');
  assert.equal(evaluationDelta(mate(2), cp(-20)).label, 'Missed a forced mate');
  assert.equal(evaluationDelta(mate(1), mate(0)), null);
  assert.equal(evaluationLabel(cp(90), 'b'), '-0.90 for White');
  assert.equal(evaluationLabel(mate(-3), 'b'), 'White mates in 3');
});

test('engine info preserves score, depth, and principal variation in standard notation', () => {
  const info = parseEngineInfo('info depth 14 seldepth 18 score cp 35 nodes 1234 pv e2e4 e7e5 g1f3');
  assert.deepEqual(info, { depth: 14, score: { type: 'cp', value: 35 }, pv: ['e2e4', 'e7e5', 'g1f3'] });
  assert.equal(parseEngineInfo('info depth 18 score cp 30 lowerbound pv e2e4'), null);
  assert.equal(lineAsSan('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', info.pv), '1. e4 e5 2. Nf3');
});
