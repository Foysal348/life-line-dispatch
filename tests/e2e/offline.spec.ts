import { expect, test } from '@playwright/test';

test('every core section and geographic dataset survives a prepared offline reload', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.locator('[data-map-state="ready"]')).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-road-features')).toMatch(/[1-9]\d*/);
  const sections = [
    ['Communities', 'Community verification'], ['Dispatch', 'Dispatch coordination'],
    ['Infrastructure', 'Infrastructure intelligence'], ['Facilities', 'Healthcare facilities'],
    ['Scenarios', 'Scenario laboratory'], ['Reports & intake', 'Reports and situation output'],
    ['Data quality', 'Data quality and provenance'], ['Overview', 'Reachable population'],
  ];
  for (const [button, content] of sections) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.getByText(content, { exact: true }).first()).toBeVisible();
  }
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await expect(page.getByRole('button', { name: 'AI draft' })).toBeDisabled();
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export snapshot' }).click();
  expect((await download).suggestedFilename()).toMatch(/^life-line-.*\.json$/);
  await context.setOffline(false);
});
