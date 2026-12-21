import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { parseNetwork } from '../../src/data/network';
import { communitySectorId } from '../../src/engines/communities';

const network = parseNetwork(JSON.parse(readFileSync('public/data/feni.json', 'utf8')));

test('local incident parser extracts the report and preserves local-parser provenance', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await expect(page.getByText('AI service is unavailable in this runtime. Use local parsing or manual entry.', { exact: true })).toBeVisible();
  await page.getByLabel('Short title').fill('Bridge damage response');
  await page.getByLabel('Field report').fill('Bridge broken in Sonagazi, 50 people need boat rescue.');
  await page.getByRole('button', { name: 'Parse locally' }).click();
  await expect(page.locator('.ai-draft')).toContainText('Sonagazi');
  await expect(page.locator('.ai-draft')).toContainText('50');
  await expect(page.locator('.ai-draft')).toContainText('Bridge damage');
  await expect(page.locator('.ai-draft')).toContainText('Local parser');
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.incident-list')).toContainText('Bridge damage response');
  await expect(page.locator('.incident-list')).toContainText('Local parser');
  expect(errors).toEqual([]);
});

test('unknown report location is required and never replaced with the default area', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await page.getByLabel('Short title').fill('Unknown location report');
  await page.getByLabel('Field report').fill('Bridge broken somewhere, 12 people need boat rescue.');
  await page.getByRole('button', { name: 'Parse locally' }).click();
  await expect(page.getByLabel('Population area')).toHaveValue('');
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await expect(page.getByRole('alert')).toContainText('Select a known location');
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.incident-list')).not.toContainText('Unknown location report');
});

test('validated AI response is AI-assisted but remains human-unverified', async ({ page }) => {
  await page.route('/api/incident-intake', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ available: true, runtime: 'serverless' }) });
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ summary: 'Bridge damage in Sonagazi', locationCandidate: 'Sonagazi', eventTime: null, missingFields: [], duplicateCandidateIds: [], contradictoryCandidateIds: [] }) });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await expect(page.getByRole('button', { name: 'AI draft', exact: true })).toBeEnabled();
  await page.getByLabel('Short title').fill('AI bridge report');
  await page.getByLabel('Field report').fill('Bridge broken in Sonagazi, 50 people need boat rescue.');
  await page.getByRole('button', { name: 'AI draft', exact: true }).click();
  await expect(page.locator('.ai-draft')).toContainText('AI-assisted');
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.incident-list')).toContainText('AI-assisted');
  await expect(page.locator('.incident-list')).toContainText('Human verification is required before allocation');
});

test('all eight incidents have either a recommendation or a specific reason', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.recommendation').first()).toBeVisible({ timeout: 60000 });
  const recommendations = await page.locator('.recommendation').count();
  const issues = await page.locator('.unmet-row').count();
  expect(recommendations + issues).toBe(8);
  await expect(page.locator('.unmet-row').first()).toContainText(/route|available|verification|waiting|junction|capabilities|priority/i);
});

test('new incidents and river observations survive immediate reloads and safe reset clears them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await page.getByLabel('Short title').fill('Immediate persistence incident');
  await page.getByLabel('Field report').fill('Manual report with a verified test location.');
  await page.getByLabel('Population area').selectOption(network.areas[0].id);
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.incident-list')).toContainText('Immediate persistence incident');

  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await page.getByLabel('Station').fill('Muhuri at Parashuram');
  await page.getByLabel('Water level in metres').fill('7.25');
  await page.getByRole('button', { name: 'Add manual observation' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await expect(page.locator('.observation')).toContainText('7.25 m');
  await page.getByRole('button', { name: 'Reset operational workspace' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Reset without export' }).click();
  await expect(page.locator('.observation')).toHaveCount(0);
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.incident-list')).not.toContainText('Immediate persistence incident');
});

test('undo and redo restore the actual model and timeline step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Satellite only', exact: true }).click();
  await page.locator('.timeline-slider').fill('2');
  await page.getByRole('button', { name: 'Any terrain depth', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Satellite only', exact: true })).toHaveClass('active');
  await expect(page.locator('.timeline-slider')).toHaveValue('2');
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Any terrain depth', exact: true })).toHaveClass('active');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Depth ≥0.5 m', exact: true })).toHaveClass('active');
  await expect(page.locator('.timeline-slider')).toHaveValue('1');
});

test('sector search, no-results dismissal, marker propagation, and fullscreen fallback work', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }));
  await page.goto('/');
  const sector = communitySectorId(network.areas[0].id);
  await page.getByLabel('Search communities, roads, or facilities').fill(sector);
  await expect(page.locator('.search-results')).toContainText(sector);
  await page.getByLabel('Search communities, roads, or facilities').fill('NO-SUCH-PLACE');
  await expect(page.getByText('No matching communities, roads, or facilities')).toBeVisible();
  await page.getByLabel('Search communities, roads, or facilities').press('Escape');
  await expect(page.locator('.search-results')).toHaveCount(0);
  await page.getByLabel('Search communities, roads, or facilities').fill('Feni General Hospital');
  await page.locator('.search-results button').first().click();
  await page.getByRole('button', { name: 'Fullscreen map' }).click();
  await expect(page.locator('.map-shell')).toHaveClass(/map-fallback-fullscreen/);
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(page.locator('.map-shell')).not.toHaveClass(/map-fallback-fullscreen/);
  expect(errors).toEqual([]);
});
