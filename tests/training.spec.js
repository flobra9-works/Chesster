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
  await expect(page.getByText(`1 / ${lessons.length}`, { exact: true })).toBeVisible();
});

test('practice as Black, grade the first answer only and review it when due', async ({ page }) => {
  const now = new Date('2026-12-09T12:00:00Z');
  await page.clock.install({ time: now });
  await page.goto('/');
  await page.getByRole('button', { name: 'Mein Repertoire' }).click();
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

test('the opening catalog exposes five statistical picks for each color', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Mein Repertoire' }).click();
  for (const color of ['Weiß', 'Schwarz']) {
    const section = page.getByRole('region', { name: `Empfehlungen für ${color}` });
    await expect(section.getByRole('button', { name: /Siege.*Partien/ })).toHaveCount(5);
  }
  await page.getByRole('button', { name: /Pirc-Verteidigung/ }).click();
  await expect(page.getByRole('heading', { name: 'Pirc-Verteidigung' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Aktuelle Lektion' }).getByText(/Siege.*Lichess/)).toBeVisible();
});

test('a middlegame drill plays the opponent reply and keeps review in the same phase', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Mittelspieltraining' }).click();
  await expect(page.getByRole('heading', { name: 'Springergabel' })).toBeVisible();
  await play(page, 'd5', 'e7');
  await expect(square(page, 'f8')).toHaveAccessibleName('f8, König (Schwarz)');
  await play(page, 'e7', 'c8');
  await expect(page.getByRole('heading', { name: 'Lektion abgeschlossen' })).toBeVisible();
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  expect(record.cards['knight-fork:0'].successes).toBe(1);
  expect(record.cards['knight-fork:2'].successes).toBe(1);
  await page.getByRole('button', { name: /Wiederholen/ }).click();
  await expect(page.getByRole('heading', { name: 'Fesselung ausnutzen' })).toBeVisible();
  await page.getByRole('button', { name: 'Runde verlassen' }).click();
  await expect(page.getByRole('heading', { name: 'Mittelspieltraining' })).toBeVisible();
});

test('the endgame trainer waits for a promotion choice and saves the real first attempt', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Endspieltraining' }).click();
  await page.getByRole('button', { name: /Sichere Bauernumwandlung/ }).click();

  await play(page, 'e7', 'e8');
  const picker = page.getByRole('group', { name: 'Bauernumwandlung' });
  await expect(picker.getByRole('button', { name: 'Dame' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(picker).toHaveCount(0);
  await expect(square(page, 'e8')).toBeFocused();

  await play(page, 'e7', 'e8');
  await picker.getByRole('button', { name: 'Turm' }).click();
  await expect(page.getByText(/Gesucht ist ein Zug aus der Lösung/)).toBeVisible();
  await play(page, 'e7', 'e8');
  await picker.getByRole('button', { name: 'Dame' }).click();
  await expect(square(page, 'e8')).toHaveAccessibleName('e8, Dame (Weiß)');
  await expect(page.getByRole('heading', { name: 'Lektion abgeschlossen' })).toBeVisible();
  const record = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).cards['promotion:0'], STORAGE_KEY);
  expect(record).toMatchObject({ stage: 0, successes: 0, misses: 1 });
});

test('a different legal mate is accepted and rendered on a small touch screen', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(baseURL);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.getByRole('button', { name: 'Endspieltraining' }).tap();
    await page.getByRole('button', { name: /Matt mit der Dame/ }).tap();
    await square(page, 'g4').tap();
    await square(page, 'h4').tap();
    await expect(square(page, 'h4')).toHaveAccessibleName('h4, Dame (Weiß)');
    await expect(page.getByText('Dieser Zug setzt ebenfalls matt.')).toBeVisible();
    await expect(page.getByLabel('Zugfolge')).toContainText('Dh4#');
  } finally {
    await context.close();
  }
});
