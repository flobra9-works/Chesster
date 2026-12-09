export const STORAGE_KEY = 'chesster.progress.v1';
export const DAY = 24 * 60 * 60 * 1000;
export const RETRY_INTERVAL = 10 * 60 * 1000;
const intervals = [1, 3, 7, 14, 30, 60];

export function emptyProgress() {
  return { version: 1, cards: {}, completedLessons: [] };
}

const naturalNumber = value => Number.isSafeInteger(value) && value >= 0;

export function decodeProgress(value) {
  const data = JSON.parse(value);
  if (data?.version !== 1) return emptyProgress();
  const validCards = Object.entries(data.cards ?? {}).filter(([id, card]) =>
    /^[\w-]+:\d+$/.test(id) && card && naturalNumber(card.stage) && card.stage <= intervals.length
    && naturalNumber(card.dueAt) && naturalNumber(card.successes) && naturalNumber(card.misses));
  return {
    version: 1,
    cards: Object.fromEntries(validCards),
    completedLessons: Array.isArray(data.completedLessons)
      ? [...new Set(data.completedLessons.filter(id => typeof id === 'string'))]
      : [],
  };
}

export function recordAnswer(progress, cardId, correct, now) {
  const previous = progress.cards[cardId] ?? { stage: 0, dueAt: 0, successes: 0, misses: 0 };
  const entry = {
    ...previous,
    successes: previous.successes + Number(correct),
    misses: previous.misses + Number(!correct),
  };

  if (!correct) {
    entry.stage = 0;
    entry.dueAt = now + RETRY_INTERVAL;
  } else if (previous.dueAt <= now) {
    entry.stage = Math.min(previous.stage + 1, intervals.length);
    entry.dueAt = now + DAY * intervals[entry.stage - 1];
  }

  return { ...progress, cards: { ...progress.cards, [cardId]: entry } };
}

export function dueCards(cards, progress, now) {
  return cards
    .filter(card => (progress.cards[card.id]?.dueAt ?? 0) <= now)
    .map(card => ({ card, entry: progress.cards[card.id] }))
    .sort((a, b) => Number(Boolean(b.entry)) - Number(Boolean(a.entry))
      || (a.entry?.dueAt ?? 0) - (b.entry?.dueAt ?? 0))
    .map(({ card }) => card);
}

export function completeLesson(progress, lessonId) {
  if (progress.completedLessons.includes(lessonId)) return progress;
  return { ...progress, completedLessons: [...progress.completedLessons, lessonId] };
}
