import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import sharp from 'sharp';

test('rescue-boat identity renders in the application and all generated icon sizes', async ({ page }) => {
  for (const file of ['favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png', 'pwa-192.png', 'pwa-512.png', 'pwa-maskable-512.png']) {
    const response = await page.request.get(`/${file}`);
    expect(response.ok()).toBe(true);
    const metadata = await sharp(await response.body()).metadata();
    const expectedSize = file === 'apple-touch-icon.png' ? 180 : Number(file.match(/\d+/)?.[0]);
    expect(metadata.width).toBe(expectedSize);
    expect(metadata.height).toBe(metadata.width);
    const pixels = PNG.sync.read(await response.body());
    const colors = new Set<number>();
    for (let index = 0; index < pixels.data.length; index += 16) colors.add((pixels.data[index] << 16) | (pixels.data[index + 1] << 8) | pixels.data[index + 2]);
    expect(colors.size).toBeGreaterThan(5);
  }
  await page.goto('/');
  const logo = page.locator('.brand img');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.locator('.topbar').screenshot({ path: 'test-results/brand-header.png' });
  await page.goto('/brand/logo-horizontal.svg');
  await page.screenshot({ path: 'test-results/brand-horizontal.png' });
});

test('generated service worker references the new brand assets', async () => {
  const worker = readFileSync('dist/sw.js', 'utf8');
  const html = readFileSync('dist/index.html', 'utf8');
  expect(worker).toContain('brand/favicon.svg');
  expect(worker).toContain('pwa-maskable-512.png');
  expect(html).toContain('/brand/favicon.svg');
  expect(html).toContain('/apple-touch-icon.png');
});
