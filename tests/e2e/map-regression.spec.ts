import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';

async function expectRenderedMap(page: import('@playwright/test').Page) {
  await expect(page.locator('[data-map-state="ready"]')).toBeVisible();
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-road-features')).toMatch(/[1-9]\d*/);
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-area-features')).toMatch(/[1-9]\d*/);
  const dimensions = await page.locator('.map-canvas').evaluate((element) => {
    const rect = element.getBoundingClientRect(); return { width: rect.width, height: rect.height, position: getComputedStyle(element).position };
  });
  expect(dimensions.width).toBeGreaterThan(100);
  expect(dimensions.height).toBeGreaterThan(250);
  expect(dimensions.position).toBe('absolute');
  await expect(page.locator('.hospital-marker:visible')).toHaveCount(6);
  const image = PNG.sync.read(await page.locator('.map-shell').screenshot());
  const colors = new Set<number>();
  for (let index = 0; index < image.data.length; index += 64) colors.add((image.data[index] << 16) | (image.data[index + 1] << 8) | image.data[index + 2]);
  expect(colors.size).toBeGreaterThan(40);
}

test('production map renders real content, survives settling, resize, refresh, and fullscreen', async ({ page }) => {
  await page.goto('/');
  await expectRenderedMap(page);
  await page.waitForTimeout(15000);
  await expectRenderedMap(page);
  await page.screenshot({ path: 'test-results/map-production-settled.png', fullPage: true });
  await page.setViewportSize({ width: 1024, height: 768 });
  await expectRenderedMap(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await expectRenderedMap(page);
  await page.getByRole('button', { name: 'Fullscreen map' }).click();
  await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(page.getByRole('button', { name: 'Fullscreen map' })).toBeVisible();
  await page.reload();
  await expectRenderedMap(page);
  await page.getByRole('button', { name: 'Map layers' }).click();
  await page.getByLabel('population', { exact: true }).uncheck();
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-area-features')).toBe('0');
  await page.getByLabel('population', { exact: true }).check();
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-area-features')).toMatch(/[1-9]\d*/);
  await page.getByRole('button', { name: 'Map layers' }).click();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel('Search communities, roads, or facilities').fill('Feni - Sonagazi');
  await page.locator('.search-results button').first().click();
  await expect(page.locator('.map-canvas')).toHaveAttribute('data-selected-road-visible', 'true');
  await page.getByRole('button', { name: 'Map layers' }).click();
  await page.getByLabel('roads', { exact: true }).uncheck();
  await expect(page.locator('.map-canvas')).toHaveAttribute('data-selected-road-visible', 'false');
});

test('latest scenario and hospital state arrive before lazy map readiness', async ({ page }) => {
  await page.route(/MapView-.*\.js/, async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue(); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await page.locator('.timeline-slider').fill('0');
  await expect(page.locator('.map-header')).toContainText('Dry baseline');
  await expectRenderedMap(page);
  await expect(page.locator('.map-canvas')).toHaveAttribute('data-flood-flag', '');
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.locator('.metric-danger strong')).toHaveText('0');
  await page.getByRole('button', { name: 'Facilities', exact: true }).click();
  await page.getByLabel('Status for Feni General Hospital').selectOption('unavailable');
  await expect(page.locator('[data-hospital-id="H8"]')).toHaveAttribute('data-status', 'unavailable');
  await expect(page.locator('.hospital-marker')).toHaveCount(6);
  await expect(page.locator('.upazila-marker')).toHaveCount(6);
});

test('map failure is explicit and retryable rather than a silent blank canvas', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type === 'webgl' || type === 'webgl2') return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.getByText('Map rendering unavailable', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry map' })).toBeVisible();
});
