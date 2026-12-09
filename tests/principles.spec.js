import { devices, expect, test } from '@playwright/test';

test.use({ ...devices['iPhone SE'], defaultBrowserType: 'chromium', viewport: { width: 320, height: 640 } });

test('compare both exchange orders and continue to a practice lesson', async ({ page }) => {
  await page.goto('/#schachprinzipien');
  await expect(page.getByRole('heading', { name: 'Schachprinzipien' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.getByRole('button', { name: 'Schachprinzipien' })).toHaveAttribute('aria-current', 'page');

  const exchange = page.getByRole('region', { name: 'Angreifer und Verteidiger zählen' });
  const next = exchange.getByRole('button', { name: 'Nächster Zug' });
  const balance = exchange.getByText('Materialbilanz für Weiß', { exact: false });

  await expect(balance).toHaveText('Materialbilanz für Weiß: 0 Punkte');
  await next.tap();
  await next.tap();
  await expect(balance).toHaveText('Materialbilanz für Weiß: 0 Punkte');
  await next.tap();
  await expect(balance).toHaveText('Materialbilanz für Weiß: +1 Punkt');
  await expect(exchange.getByRole('button', { name: 'd5, Turm (Weiß)' })).toBeVisible();
  await expect(next).toBeDisabled();
  await exchange.getByRole('button', { name: 'Zurück' }).tap();
  await expect(exchange.getByRole('button', { name: 'd5, Bauer (Schwarz)' })).toBeVisible();

  await exchange.getByRole('button', { name: 'Turm zuerst' }).tap();
  await expect(balance).toHaveText('Materialbilanz für Weiß: 0 Punkte');
  await next.tap();
  await next.tap();
  await next.tap();
  await expect(balance).toHaveText('Materialbilanz für Weiß: −3 Punkte');
  await expect(exchange.getByRole('button', { name: 'd5, Bauer (Weiß)' })).toBeVisible();

  await page.getByRole('button', { name: 'Ungedeckte Figuren üben' }).tap();
  await expect(page.getByRole('heading', { name: 'Ungedeckte Figur' })).toBeVisible();
  await expect(page).toHaveURL(url => !url.hash);
  await page.getByRole('button', { name: 'Schachprinzipien' }).tap();
  await expect(page).toHaveURL(/#schachprinzipien$/);
});
