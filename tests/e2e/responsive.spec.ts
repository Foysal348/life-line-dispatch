import { expect, test } from '@playwright/test';

const widths = [320, 360, 375, 390, 412, 768, 850, 1024, 1366, 1440, 1920];

test('responsive controls do not overlap or create page overflow across the breakpoint matrix', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const metrics = await page.evaluate(() => {
      const topbar = document.querySelector('.topbar')!.getBoundingClientRect();
      const nav = document.querySelector('.sidebar')!.getBoundingClientRect();
      const search = document.querySelector('.global-search')!.getBoundingClientRect();
      return { overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth, topbarBottom: topbar.bottom, navTop: nav.top, searchBottom: search.bottom };
    });
    expect(metrics.overflow, `Horizontal overflow at ${width}`).toBe(false);
    if (width <= 850) {
      expect(metrics.topbarBottom, `Topbar/navigation overlap at ${width}`).toBeLessThanOrEqual(metrics.navTop + 1);
      expect(metrics.searchBottom, `Search/navigation overlap at ${width}`).toBeLessThanOrEqual(metrics.navTop + 1);
    }
    await page.getByRole('button', { name: 'Data quality', exact: true }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Data quality', exact: true })).toBeVisible();
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByTitle('Language').click();
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByTestId('language-toggle')).toContainText('BN');
  const nav = await page.locator('.sidebar').evaluate((element) => ({ scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }));
  expect(nav.scrollHeight).toBeLessThanOrEqual(nav.clientHeight + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await page.screenshot({ path: 'test-results/mobile-bengali-dark.png', fullPage: true });
});
