import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parseNetwork } from '../../src/data/network';
import { baselineScenario, computeAccessibility } from '../../src/engines/accessibility';

const network = parseNetwork(JSON.parse(readFileSync('public/data/feni.json', 'utf8')));

function expected(hospitalId: string) {
  const result = computeAccessibility(network, baselineScenario({ floodFlag: 'dep_peak', hospitalStatuses: { [hospitalId]: 'unavailable' } }));
  return { reachable: Math.round(result.summary.reachablePopulation).toLocaleString('en-US'), disconnected: Math.round(result.summary.newlyDisconnectedPopulation).toLocaleString('en-US') };
}

for (const hospitalId of ['H0', 'H8']) {
  test(`hospital ${hospitalId} unavailability matches independent accessibility totals`, async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.metric-grid')).toBeVisible();
    await page.getByRole('button', { name: 'Facilities', exact: true }).click();
    const hospital = network.hospitals.find((item) => item.id === hospitalId)!;
    await page.getByLabel(`Status for ${hospital.name}`).selectOption('unavailable');
    await page.getByRole('button', { name: 'Overview', exact: true }).click();
    const result = expected(hospitalId);
    await expect(page.locator('.metric-success strong')).toHaveText(result.reachable);
    await expect(page.locator('.metric-danger strong')).toHaveText(result.disconnected);
    await expect(page.locator('.map-header .badge')).toContainText('Updated in');
  });
}
