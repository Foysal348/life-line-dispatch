import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('loads real local data, calculates access, and renders the map without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page.getByText('Life Line Dispatch', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Reachable population', { exact: true })).toBeVisible();
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('.metric-danger strong')).not.toHaveText('0');
  await expect(page.locator('.hospital-marker')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('supports road closure, hospital simulation, and dispatch lifecycle', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  await page.getByLabel('Search communities, roads, or facilities').fill('Feni - Sonagazi');
  await page.locator('.search-results button').first().click();
  await expect(page.locator('.selection-card')).toBeVisible();
  await page.getByRole('button', { name: 'Close road', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reopen road', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reopen road', exact: true }).click();

  await page.getByRole('button', { name: 'Facilities', exact: true }).click();
  const status = page.getByLabel('Status for Feni General Hospital');
  await status.selectOption('unavailable');
  await expect(status).toHaveValue('unavailable');
  await status.selectOption('operational');

  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  const approve = page.getByRole('button', { name: 'Approve assignment' }).first();
  await expect(approve).toBeVisible();
  await approve.click();
  await expect(page.getByText('Active assignments (1)', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'departed', exact: true }).click();
  await expect(page.getByRole('button', { name: 'arrived', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'arrived', exact: true }).click();
  await page.getByRole('button', { name: 'resolved', exact: true }).click();
  await expect(page.getByText('Active assignments (0)', { exact: true })).toBeVisible();
});

test('runs joint repair and camp analysis in workers', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Infrastructure', exact: true }).click();
  await page.getByRole('button', { name: 'Run repair analysis' }).click();
  await expect(page.getByText('Single-road repairs', { exact: true })).toBeVisible({ timeout: 60000 });
  await expect(page.getByText('Joint repairs', { exact: true })).toBeVisible();
  expect(await page.locator('.repair-card').count()).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Facilities', exact: true }).click();
  await page.getByRole('button', { name: 'Analyze candidate camps' }).click();
  await expect(page.locator('.camp-list article').first()).toBeVisible({ timeout: 60000 });
  expect(await page.locator('.camp-list article').count()).toBeGreaterThan(0);
});

test('prepared application reloads offline and preserves dispatch state', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await page.getByRole('button', { name: 'Approve assignment' }).first().click();
  await expect(page.getByText('Active assignments (1)', { exact: true })).toBeVisible();
  await page.waitForTimeout(1000);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();
  await expect(page.locator('.metric-grid')).toBeVisible();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.getByText('Active assignments (1)', { exact: true })).toBeVisible();
  await context.setOffline(false);
});

test('mobile layout, language switch, and serious accessibility checks', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  await page.getByTitle('Language').click();
  await expect(page.getByRole('button', { name: '\u09b8\u09be\u09b0\u09b8\u0982\u0995\u09cd\u09b7\u09c7\u09aa', exact: true })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = results.violations.filter((violation) => violation.impact === 'critical' || violation.impact === 'serious');
  expect(serious).toEqual([]);
});
