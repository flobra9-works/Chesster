import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY, RETRY_INTERVAL, completeLesson, decodeProgress, dueCards, emptyProgress, recordAnswer,
} from '../src/training/progress.js';

const now = Date.UTC(2026, 11, 9);
const first = 'italian:0';
const second = 'italian:2';

test('successful on-time recalls increase the interval up to sixty days', () => {
  let progress = emptyProgress();
  let time = now;
  const intervals = [1, 3, 7, 14, 30, 60, 60];
  for (const [index, days] of intervals.entries()) {
    progress = recordAnswer(progress, first, true, time);
    assert.deepEqual(progress.cards[first], {
      stage: Math.min(index + 1, 6), dueAt: time + days * DAY, successes: index + 1, misses: 0,
    });
    time += days * DAY;
  }
});

test('a miss resets the interval and a practice success before the due time preserves it', () => {
  const started = recordAnswer(emptyProgress(), first, true, now);
  const reviewTime = now + DAY;
  const missed = recordAnswer(started, first, false, reviewTime);
  assert.equal(missed.cards[first].stage, 0);
  assert.equal(missed.cards[first].dueAt, reviewTime + RETRY_INTERVAL);

  const early = recordAnswer(missed, first, true, reviewTime + 1_000);
  assert.equal(early.cards[first].dueAt, missed.cards[first].dueAt);
  assert.equal(early.cards[first].stage, 0);

  const onTime = recordAnswer(early, first, true, reviewTime + RETRY_INTERVAL);
  assert.equal(onTime.cards[first].stage, 1);
  assert.equal(onTime.cards[first].dueAt, reviewTime + RETRY_INTERVAL + DAY);
});

test('due reviews come before new positions and skip positions scheduled later', () => {
  const unseen = { id: 'italian:4' };
  const reviewed = { id: first };
  const missed = { id: second };
  const progress = recordAnswer(recordAnswer(emptyProgress(), first, true, now), second, false, now);
  const all = [unseen, reviewed, missed];
  assert.deepEqual(dueCards(all, progress, now), [unseen]);
  assert.deepEqual(dueCards(all, progress, now + RETRY_INTERVAL), [missed, unseen]);
});

test('valid local progress round-trips and malformed entries are discarded', () => {
  const progress = completeLesson(recordAnswer(emptyProgress(), first, true, now), 'italian');
  assert.deepEqual(decodeProgress(JSON.stringify(progress)), progress);
  assert.equal(completeLesson(progress, 'italian'), progress);
  const partiallyInvalid = { ...progress, cards: { ...progress.cards, [second]: { stage: -1 } } };
  assert.deepEqual(decodeProgress(JSON.stringify(partiallyInvalid)), progress);
  assert.deepEqual(decodeProgress('null'), emptyProgress());
  assert.deepEqual(decodeProgress('{"version":2}'), emptyProgress());
});
