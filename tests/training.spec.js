import { expect, test } from '@playwright/test';
import { lessons } from '../src/training/lessons.js';
import { RETRY_INTERVAL, STORAGE_KEY } from '../src/training/progress.js';

const square = (page, name) => page.getByRole('button', { name: new RegExp(`^${name}(,|$)`) });
const play = async (page, from, to) => {
  await square(page, from).click();
  await square(page, to).click();
};

test('learn the Italian, see animation, persist completion and lock the finished board', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Italian Game' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Take the center' })).toBeVisible();

  await page.getByRole('button', { name: 'Next move' }).click();
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, Pawn (White)');
  await expect(square(page, 'e4').locator('.moving')).toHaveCSS('animation-name', 'slide-piece');

  for (let index = 0; index < 4; index += 1) {
    await page.getByRole('button', { name: 'Next move' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  await expect(square(page, 'c4')).toBeDisabled();

  await page.reload();
  await page.getByRole('button', { name: 'Progress' }).click();
  await expect(page.getByText(`1 / ${lessons.length}`, { exact: true })).toBeVisible();
});

test('practice as Black, grade the first answer only and review it when due', async ({ page }) => {
  const now = new Date('2026-12-09T12:00:00Z');
  await page.clock.install({ time: now });
  await page.goto('/');
  await page.getByRole('button', { name: 'My Repertoire' }).click();
  await page.getByRole('button', { name: /Scandinavian Defense/ }).click();
  await expect(page.getByRole('group', { name: /^Chessboard/ }).getByRole('button').first())
    .toHaveAccessibleName('h1, Rook (White)');
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, Pawn (White)');
  await play(page, 'e7', 'e5');
  await expect(page.getByText(/That move is legal/)).toBeVisible();
  await play(page, 'd7', 'd5');
  await expect(square(page, 'd5')).toHaveAccessibleName('d5, Pawn (White)');
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).cards['scandinavian:1'], STORAGE_KEY);
  expect(record).toMatchObject({ stage: 0, successes: 0, misses: 1 });
  expect(record.dueAt).toBeGreaterThanOrEqual(now.getTime() + RETRY_INTERVAL);

  await page.clock.fastForward(RETRY_INTERVAL + 15_000);
  await page.getByRole('button', { name: /Review/ }).click();
  await expect(page.getByRole('heading', { name: 'Scandinavian Defense' })).toBeVisible();
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, Pawn (White)');
  await play(page, 'd7', 'd5');
  await expect(page.getByRole('heading', { name: 'Position solved' })).toBeVisible();
  await page.getByRole('button', { name: 'Next position' }).click();
  await expect(page.getByRole('heading', { name: 'Italian Game' })).toBeVisible();
});

test('a narrow touch viewport fits the board and keeps controls usable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await page.goto(baseURL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const board = page.getByRole('group', { name: /^Chessboard/ });
    await expect(board.getByRole('button')).toHaveCount(64);
    const box = await board.boundingBox();
    expect(box.width).toBeCloseTo(box.height, 0);
    expect(box.width).toBeGreaterThan(300);
    await square(page, 'e2').tap();
    await square(page, 'e4').tap();
    await expect(square(page, 'e4')).toHaveAccessibleName('e4, Pawn (White)');
    await expect(square(page, 'e4').locator('.moving')).toHaveCSS('animation-name', 'none');
  } finally {
    await context.close();
  }
});

test('the opening catalog exposes five statistical picks for each color', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'My Repertoire' }).click();
  for (const color of ['White', 'Black']) {
    const section = page.getByRole('region', { name: `Recommendations for ${color}` });
    await expect(section.getByRole('button', { name: /wins.*games/ })).toHaveCount(5);
  }
  await page.getByRole('button', { name: /Pirc Defense/ }).click();
  await expect(page.getByRole('heading', { name: 'Pirc Defense' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Current lesson' }).getByText(/wins.*Lichess/)).toBeVisible();
});

test('a middlegame drill plays the opponent reply and keeps review in the same phase', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Middlegame Training' }).click();
  await expect(page.getByRole('heading', { name: 'Knight Fork' })).toBeVisible();
  await play(page, 'd5', 'e7');
  await expect(square(page, 'f8')).toHaveAccessibleName('f8, King (Black)');
  await play(page, 'e7', 'c8');
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  expect(record.cards['knight-fork:0'].successes).toBe(1);
  expect(record.cards['knight-fork:2'].successes).toBe(1);
  await page.getByRole('button', { name: /Review/ }).click();
  await expect(page.getByRole('heading', { name: 'Exploit the Pin' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit review' }).click();
  await expect(page.getByRole('heading', { name: 'Middlegame Training' })).toBeVisible();
});

test('the endgame trainer waits for a promotion choice and saves the real first attempt', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Endgame Training' }).click();
  await page.getByRole('button', { name: /Safe Pawn Promotion/ }).click();

  await play(page, 'e7', 'e8');
  const picker = page.getByRole('group', { name: 'Pawn promotion' });
  await expect(picker.getByRole('button', { name: 'Queen' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker).toHaveCount(0);
  await expect(square(page, 'e8')).toBeFocused();

  await play(page, 'e7', 'e8');
  await picker.getByRole('button', { name: 'Rook' }).click();
  await expect(page.getByText(/Try a move from the solution/)).toBeVisible();
  await play(page, 'e7', 'e8');
  await picker.getByRole('button', { name: 'Queen' }).click();
  await expect(square(page, 'e8')).toHaveAccessibleName('e8, Queen (White)');
  await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).cards['promotion:0'], STORAGE_KEY);
  expect(record).toMatchObject({ stage: 0, successes: 0, misses: 1 });
});

test('a different legal mate is accepted and rendered on a small touch screen', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(baseURL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.getByRole('button', { name: 'Endgame Training' }).tap();
    await page.getByRole('button', { name: /Queen Checkmate/ }).tap();
    await square(page, 'g4').tap();
    await square(page, 'h4').tap();
    await expect(square(page, 'h4')).toHaveAccessibleName('h4, Queen (White)');
    await expect(page.getByText('This move also checkmates.')).toBeVisible();
    await expect(page.getByLabel('Move sequence')).toContainText('Qh4#');
  } finally {
    await context.close();
  }
});
