import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('measure readiness, closure recalculation, community rendering, and memory', async ({ page }) => {
  const started = performance.now();
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  const readyMs = performance.now() - started;
  await expect(page.locator('[data-map-state="ready"]')).toBeVisible();
  const mapReadyMs = performance.now() - started;

  await page.getByLabel('Search communities, roads, or facilities').fill('Feni - Sonagazi');
  await page.locator('.search-results button').first().click();
  const closureStarted = performance.now();
  await page.getByRole('button', { name: 'Close road', exact: true }).click();
  await expect(page.locator('.map-header .badge')).toContainText('Updated in');
  const closureMs = performance.now() - closureStarted;

  const communityStarted = performance.now();
  await page.getByRole('button', { name: 'Communities', exact: true }).click();
  await expect(page.locator('.community-card').first()).toBeVisible();
  const communityMs = performance.now() - communityStarted;
  expect(await page.locator('.community-card').count()).toBeLessThanOrEqual(50);
  const environment = await page.evaluate(() => ({
    userAgent: navigator.userAgent,
    hardwareConcurrency: navigator.hardwareConcurrency,
    deviceMemory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    heapBytes: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize,
  }));
  const result = {
    measuredAt: new Date().toISOString(), dataset: { roads: 19004, areas: 1116 },
    viewport: { width: 1440, height: 900 }, environment,
    measurements: { readyMs, mapReadyMs, closureMs, communityMs },
  };
  await writeFile('test-results/benchmarks.json', JSON.stringify(result, null, 2), 'utf8');
  console.log('Benchmark measurements', JSON.stringify(result.measurements));
});
