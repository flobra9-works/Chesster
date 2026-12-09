import { devices, expect, test } from '@playwright/test';

test.use({ ...devices['iPhone SE'], defaultBrowserType: 'chromium', viewport: { width: 320, height: 640 } });

test('compare both exchange orders and continue to a practice lesson', async ({ page }) => {
  await page.goto('/#schachprinzipien');
  await expect(page.getByRole('heading', { name: 'Chess Principles' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.getByRole('button', { name: 'Chess Principles' })).toHaveAttribute('aria-current', 'page');

  const exchange = page.getByRole('region', { name: 'Counting attackers and defenders' });
  const next = exchange.getByRole('button', { name: 'Next move' });
  const balance = exchange.getByText('Material balance for White', { exact: false });

  await expect(balance).toHaveText('Material balance for White: 0 points');
  await next.tap();
  await next.tap();
  await expect(balance).toHaveText('Material balance for White: 0 points');
  await next.tap();
  await expect(balance).toHaveText('Material balance for White: +1 point');
  await expect(exchange.getByRole('button', { name: 'd5, Rook (White)' })).toBeVisible();
  await expect(next).toBeDisabled();
  await exchange.getByRole('button', { name: 'Back' }).tap();
  await expect(exchange.getByRole('button', { name: 'd5, Pawn (Black)' })).toBeVisible();

  await exchange.getByRole('button', { name: 'Rook first' }).tap();
  await expect(balance).toHaveText('Material balance for White: 0 points');
  await next.tap();
  await next.tap();
  await next.tap();
  await expect(balance).toHaveText('Material balance for White: −3 points');
  await expect(exchange.getByRole('button', { name: 'd5, Pawn (White)' })).toBeVisible();

  await page.getByRole('button', { name: 'Practice hanging pieces' }).tap();
  await expect(page.getByRole('heading', { name: 'Hanging Piece' })).toBeVisible();
  await expect(page).toHaveURL(url => !url.hash);
  await page.getByRole('button', { name: 'Chess Principles' }).tap();
  await expect(page).toHaveURL(/#principles$/);
});
