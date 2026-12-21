import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const views = ['overview', 'communities', 'dispatch', 'infrastructure', 'facilities', 'scenarios', 'reports', 'quality'];

test('serious and critical accessibility checks pass across panels, languages, and themes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  for (const language of ['en', 'bn']) {
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.getByTestId('theme-toggle').click();
      if (language === 'bn') await page.getByTestId('language-toggle').click();
      for (const view of views) {
        await page.locator(`[data-view="${view}"]`).click();
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        const serious = results.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical');
        expect(serious, `${language}/${theme}/${view}: ${serious.map((item) => item.id).join(', ')}`).toEqual([]);
      }
    }
  }
});

test('reset confirmation is keyboard focusable and dismisses with Escape', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-view="scenarios"]').click();
  await page.getByRole('button', { name: 'Reset operational workspace' }).click();
  await expect(page.getByRole('alertdialog')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reset operational workspace' })).toBeFocused();
});
