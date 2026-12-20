import { mkdir } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const views = ['overview', 'communities', 'dispatch', 'infrastructure', 'facilities', 'scenarios', 'reports', 'quality'];

async function prepareView(page: import('@playwright/test').Page, view: string) {
  await page.locator(`[data-view="${view}"]`).click();
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-road-features')).toMatch(/[1-9]\d*/);
  if (view === 'infrastructure') {
    await page.locator('.operations-panel > button.wide').click();
    await expect(page.locator('.repair-card').first()).toBeVisible({ timeout: 60000 });
  }
  if (view === 'facilities') {
    await page.locator('.panel-section button.wide').click();
    await expect(page.locator('.camp-list article').first()).toBeVisible({ timeout: 60000 });
  }
  if (view === 'dispatch') await expect(page.locator('.recommendation').first()).toBeVisible({ timeout: 60000 });
  await page.waitForTimeout(250);
}

test('capture every major screen in desktop English and mobile Bengali dark modes', async ({ page }) => {
  await mkdir('docs/images', { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('[data-map-state="ready"]')).toBeVisible();
  for (const view of views) {
    await prepareView(page, view);
    await page.screenshot({ path: `test-results/desktop-${view}.png`, fullPage: true });
    if (['overview', 'dispatch', 'infrastructure'].includes(view)) await page.screenshot({ path: `docs/images/desktop-${view}.png`, fullPage: true });
  }
  await page.getByTestId('language-toggle').click();
  await page.getByTestId('theme-toggle').click();
  await page.setViewportSize({ width: 375, height: 800 });
  for (const view of views) {
    await prepareView(page, view);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.screenshot({ path: `test-results/mobile-bn-${view}.png`, fullPage: true });
  }
  await page.locator('[data-view="overview"]').click();
  await page.screenshot({ path: 'docs/images/mobile-bengali-overview.png', fullPage: true });
});
