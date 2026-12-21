import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('worker initialization failure recovers through explicit retry', async ({ page }) => {
  let requests = 0;
  await page.route('**/data/feni.json', async (route) => {
    requests += 1;
    if (requests === 2) await route.abort('failed'); else await route.continue();
  });
  await page.goto('/');
  await expect(page.getByText('Analysis could not complete', { exact: true })).toBeVisible();
  await page.unroute('**/data/feni.json');
  await page.getByRole('button', { name: 'Retry calculation' }).click();
  await expect(page.locator('.metric-grid')).toBeVisible();
  await expect(page.locator('.metric-danger strong')).not.toHaveText('0');
});

test('invalid and conflicting snapshots preserve state; valid snapshots restore it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export snapshot' }).click();
  const download = await downloadPromise;
  const snapshot = JSON.parse(await readFile(await download.path()!, 'utf8'));
  const originalName = snapshot.scenario.name;
  const invalid = { ...snapshot, assignments: [{ id: 'bad', incidentId: 'missing', resourceId: 'missing', status: 'assigned', assignedAt: '2026-12-20T00:00:00.000Z' }] };
  let dialogMessage = '';
  page.once('dialog', async (dialog) => { dialogMessage = dialog.message(); await dialog.accept(); });
  await page.locator('input[type="file"]').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) });
  await expect.poll(() => dialogMessage).toContain('current working state was preserved');
  await expect(page.locator('.map-header')).toContainText(originalName);
  await expect(page.getByText('Snapshot imported and recalculated', { exact: true })).toHaveCount(0);

  await page.locator('input[type="file"]').setInputFiles({ name: 'valid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(snapshot)) });
  await expect(page.getByText('Snapshot imported and recalculated', { exact: true })).toBeVisible();

  const conflict = { ...snapshot, scenario: { ...snapshot.scenario, floodFlag: null } };
  await page.locator('input[type="file"]').setInputFiles({ name: 'conflict.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(conflict)) });
  await expect(page.getByText('Snapshot conflict detected', { exact: true })).toBeVisible();
  await expect(page.getByText('same scenario ID but different contents', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.locator('.map-header')).toContainText(originalName);
});

test('repair application, undo, and redo keep road state and snapshots consistent', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Infrastructure', exact: true }).click();
  await page.getByRole('button', { name: 'Run repair analysis' }).click();
  await expect(page.locator('.repair-card').first()).toBeVisible({ timeout: 60000 });
  const repairCard = page.locator('.panel-section').filter({ has: page.getByText('Single-road repairs', { exact: true }) }).locator('.repair-card').first();
  await repairCard.getByRole('button', { name: 'Preview' }).click();
  await repairCard.getByRole('button', { name: 'Apply' }).click();
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export snapshot' }).click();
  const download = await downloadPromise;
  const snapshot = JSON.parse(await readFile(await download.path()!, 'utf8'));
  expect(snapshot.scenario.reopenedRoads.length).toBeGreaterThan(0);
  expect(snapshot.scenario.closedRoads.filter((id: number) => snapshot.scenario.reopenedRoads.includes(id))).toEqual([]);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.locator('.scenario-summary')).toContainText('0 / 0');
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(page.locator('.scenario-summary')).not.toContainText('0 / 0');
});

test('API navigation is excluded from offline app fallback and incident responses are not cached', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  const result = await page.evaluate(async () => {
    try {
      const response = await fetch('/api/incident-intake', { method: 'POST', body: '{}' });
      return response.headers.get('content-type') ?? 'unexpected-response';
    } catch { return 'network-error'; }
  });
  expect(result).toBe('network-error');
  const cachedUrls = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) urls.push(request.url);
    }
    return urls.filter((url) => url.includes('/api/'));
  });
  expect(cachedUrls).toEqual([]);
  await context.setOffline(false);
});

test('language and theme persist offline and invalid preferences recover safely', async ({ page, context }) => {
  await page.goto('/');
  await page.getByTestId('language-toggle').click();
  await page.getByTestId('theme-toggle').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await context.setOffline(false);
  await page.evaluate(() => localStorage.setItem('life-line-dispatch-preferences-v1', '{bad'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
