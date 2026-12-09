import { expect, test } from '@playwright/test';
import { RETRY_INTERVAL, STORAGE_KEY } from '../src/training/progress.js';

const square = (page, name) => page.getByRole('button', { name: new RegExp(`^${name}(,|$)`) });
const play = async (page, from, to) => {
  await square(page, from).click();
  await square(page, to).click();
};

test('learn the Italian, see animation, persist completion and lock the finished board', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Italienische Partie' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Besetze das Zentrum' })).toBeVisible();

  await page.getByRole('button', { name: 'Nächster Zug' }).click();
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, Bauer (Weiß)');
  await expect(square(page, 'e4').locator('.moving')).toHaveCSS('animation-name', 'slide-piece');

  for (let index = 0; index < 4; index += 1) {
    await page.getByRole('button', { name: 'Nächster Zug' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Lektion abgeschlossen' })).toBeVisible();
  await expect(square(page, 'c4')).toBeDisabled();

  await page.reload();
  await page.getByRole('button', { name: 'Lernfortschritt' }).click();
  await expect(page.getByText('1 / 4', { exact: true })).toBeVisible();
});

test('practice as Black, grade the first answer only and review it when due', async ({ page }) => {
  const now = new Date('2026-12-09T12:00:00Z');
  await page.clock.install({ time: now });
  await page.goto('/');
  await page.getByRole('button', { name: /Skandinavische Verteidigung/ }).click();
  await expect(page.getByRole('group', { name: /^Schachbrett/ }).getByRole('button').first())
    .toHaveAccessibleName('h1, Turm (Weiß)');
  await page.getByRole('button', { name: 'Üben', exact: true }).click();
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, Bauer (Weiß)');
  await play(page, 'e7', 'e5');
  await expect(page.getByText(/Der Zug ist legal/)).toBeVisible();
  await play(page, 'd7', 'd5');
  await expect(square(page, 'd5')).toHaveAccessibleName('d5, Bauer (Weiß)');
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).cards['scandinavian:1'], STORAGE_KEY);
  expect(record).toMatchObject({ stage: 0, successes: 0, misses: 1 });
  expect(record.dueAt).toBeGreaterThanOrEqual(now.getTime() + RETRY_INTERVAL);

  await page.clock.fastForward(RETRY_INTERVAL + 15_000);
  await page.getByRole('button', { name: /Wiederholen/ }).click();
  await expect(page.getByRole('heading', { name: 'Skandinavische Verteidigung' })).toBeVisible();
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, Bauer (Weiß)');
  await play(page, 'd7', 'd5');
  await expect(page.getByRole('heading', { name: 'Stellung gelöst' })).toBeVisible();
  await page.getByRole('button', { name: 'Nächste Stellung' }).click();
  await expect(page.getByRole('heading', { name: 'Italienische Partie' })).toBeVisible();
});

test('a narrow touch viewport fits the board and keeps controls usable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await page.goto(baseURL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const board = page.getByRole('group', { name: /^Schachbrett/ });
    await expect(board.getByRole('button')).toHaveCount(64);
    const box = await board.boundingBox();
    expect(box.width).toBeCloseTo(box.height, 0);
    expect(box.width).toBeGreaterThan(300);
    await square(page, 'e2').tap();
    await square(page, 'e4').tap();
    await expect(square(page, 'e4')).toHaveAccessibleName('e4, Bauer (Weiß)');
    await expect(square(page, 'e4').locator('.moving')).toHaveCSS('animation-name', 'none');
  } finally {
    await context.close();
  }
});
