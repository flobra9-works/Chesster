import { expect, test } from '@playwright/test';
import { chessComApi } from '../src/analysis/games.js';
import snapshot from '../src/analysis/banditole-games.json' with { type: 'json' };

test('the English app replays preloaded games and runs Stockfish on the current position', async ({ page }) => {
  await page.goto('/#games');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'My Games' })).toBeVisible();
  await expect(page.getByText('100 imported games')).toBeVisible();
  const review = page.getByRole('region', { name: 'Game review' });
  await expect(review.getByRole('heading', { name: `BanditOle vs ${snapshot.games[0].opponent}` })).toBeVisible();
  await review.getByRole('button', { name: 'Next move', exact: true }).click();
  await expect(review.locator('button[aria-current="step"]')).toContainText(snapshot.games[0].moves[0]);
  await page.getByRole('button', { name: 'Analyze position' }).click();
  await expect(review.getByText('Suggested line:', { exact: false })).toBeVisible({ timeout: 45_000 });
  await expect(review.getByText(/for White/)).toBeVisible();
});

test('refresh adds the newest matching game and Stockfish finds its queen blunder', async ({ page }) => {
  const month = 'https://api.chess.com/pub/player/banditole/games/2026/12';
  const newest = {
    url: 'https://www.chess.com/game/live/999999999999',
    pgn: '[Result "0-1"]\n\n1. e4 e5 2. Qh5 Nc6 3. Qxe5+ Nxe5 0-1',
    rated: true, time_control: '600', time_class: 'rapid', rules: 'chess',
    end_time: snapshot.games[0].playedAt + 60,
    white: { username: 'BanditOle' }, black: { username: 'TestOpponent' },
  };
  await page.route(chessComApi, route => route.fulfill({ json: { archives: [month] } }));
  await page.route(month, route => route.fulfill({ json: { games: [newest, { ...newest, rated: false }] } }));
  await page.goto('/#games');
  await page.getByRole('button', { name: 'Refresh latest 100' }).click();
  await expect(page.getByText('Refreshed 100 games.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'BanditOle vs TestOpponent' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'BanditOle vs TestOpponent' })).toBeVisible();
  await page.getByRole('button', { name: 'Find turning points' }).click();
  const turningPoint = page.getByRole('button', { name: /3\. Qxe5\+.*Evaluation dropped/ });
  await expect(turningPoint).toBeVisible({ timeout: 45_000 });
  await turningPoint.click();
  const review = page.getByRole('region', { name: 'Game review' });
  await expect(review.getByRole('button', { name: 'h5, Queen (White)' })).toBeVisible();
});
