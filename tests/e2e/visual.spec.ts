import { expect, test } from '@playwright/test';

test('capture desktop and mobile operational layouts', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
});
