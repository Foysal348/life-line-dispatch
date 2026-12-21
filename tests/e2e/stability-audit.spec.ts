import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parseNetwork } from '../../src/data/network';
import { baselineScenario, computeAccessibility } from '../../src/engines/accessibility';
import { translate } from '../../src/i18n/messages';

const network = parseNetwork(JSON.parse(readFileSync('public/data/feni.json', 'utf8')));

test('scenario changes invalidate stale repair previews and camp results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Infrastructure', exact: true }).click();
  await page.getByRole('button', { name: 'Run repair analysis' }).click();
  await expect(page.locator('.repair-card').first()).toBeVisible({ timeout: 60000 });
  await page.locator('.panel-section').filter({ has: page.getByText('Single-road repairs', { exact: true }) }).locator('.repair-card').first().getByRole('button', { name: 'Preview' }).click();
  await page.getByLabel('Search communities, roads, or facilities').fill('Feni - Sonagazi');
  await page.locator('.search-results button').first().click();
  await page.getByRole('button', { name: 'Close road', exact: true }).click();
  await expect(page.locator('.repair-card')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Apply', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Facilities', exact: true }).click();
  await page.getByRole('button', { name: 'Analyze candidate camps' }).click();
  await expect(page.locator('.camp-list article').first()).toBeVisible({ timeout: 60000 });
  await page.getByLabel('Status for Feni General Hospital').selectOption('limited');
  await expect(page.locator('.camp-list')).toHaveCount(0);
});

test('alternative results cannot appear after selecting a different area', async ({ page }) => {
  await page.goto('/');
  const initialAccess = computeAccessibility(network, baselineScenario({ floodFlag: 'dep_peak' }));
  const reachableAreas = new Set(initialAccess.areas.filter((area) => area.reachable).map((area) => area.areaId));
  const first = network.areas.find((area) => reachableAreas.has(area.id))!;
  const noRoad = network.areas.find((area) => area.junction === null)!;
  await page.getByLabel('Search communities, roads, or facilities').fill(first.id);
  await page.locator('.search-results button').first().click();
  await page.getByRole('button', { name: 'Find alternative route' }).click();
  await page.getByLabel('Search communities, roads, or facilities').fill(noRoad.id);
  await page.locator('.search-results button').first().click();
  await expect(page.getByRole('button', { name: 'Find alternative route' })).toBeDisabled();
  await page.waitForTimeout(1000);
  await expect(page.locator('.alternative-result')).toHaveCount(0);
});

test('route-worker failure is explicit and retryable instead of being labelled unreachable', async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      postMessage(message: { type?: string }, options?: StructuredSerializeOptions | Transferable[]) {
        if (message.type === 'resourceRoutes') setTimeout(() => this.dispatchEvent(new ErrorEvent('error', { message: 'Injected route failure' })), 0);
        else super.postMessage(message, options as StructuredSerializeOptions);
      }
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.getByText('Route calculation failed', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry routes' })).toBeVisible();
  await expect(page.locator('.unmet-row')).toHaveCount(0);
});

test('editing a parsed report invalidates stale metadata and capability changes are exported', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await page.getByLabel('Short title').fill('Editable draft');
  await page.getByLabel('Field report').fill('Bridge broken in Sonagazi, 50 people need boat rescue.');
  await page.getByRole('button', { name: 'Parse locally' }).click();
  await expect(page.locator('.ai-draft')).toBeVisible();
  await page.getByLabel('Required capability').selectOption('relief');
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export snapshot' }).click();
  const download = await downloadPromise;
  const text = await readFile(await download.path()!, 'utf8');
  const snapshot = JSON.parse(text);
  expect(snapshot.incidents.find((item: { title: string }) => item.title === 'Editable draft').requiredCapabilities).toEqual(['relief']);
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await page.getByLabel('Field report').fill('Bridge broken in Sonagazi, 50 people need boat rescue.');
  await page.getByRole('button', { name: 'Parse locally' }).click();
  await page.getByLabel('Field report').fill('Changed report after parsing');
  await expect(page.locator('.ai-draft')).toHaveCount(0);
});

test('operational changes after export trigger conflict review instead of silent replacement', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export snapshot' }).click();
  const download = await downloadPromise;
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await page.getByLabel('Short title').fill('New work after export');
  await page.getByLabel('Field report').fill('Manual operational change');
  await page.getByLabel('Population area').selectOption(network.areas[0].id);
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: await readFile(await download.path()!) });
  await expect(page.getByText('Snapshot conflict detected', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Dispatch', exact: true }).click();
  await expect(page.locator('.incident-list')).toContainText('New work after export');
});

test('mobile selections stay exclusive, dark contrast passes, and bilingual search works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByLabel('Search communities, roads, or facilities').fill('Feni - Sonagazi');
  await page.locator('.search-results button').first().click();
  const area = network.areas[0];
  await page.getByLabel('Search communities, roads, or facilities').fill(area.id);
  await page.locator('.search-results button').first().click();
  await expect(page.locator('.selection-card')).toHaveCount(1);
  await expect(page.locator('.selection-card .close')).toHaveAttribute('aria-label', 'Close');
  await page.getByTestId('theme-toggle').click();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
  await page.getByTestId('language-toggle').click();
  await page.locator('.global-search input').fill('Feni General Hospital');
  await expect(page.locator('.search-results')).toContainText(translate('bn', 'hospitalH8'));
  await page.locator('.global-search input').press('Escape');
  await page.locator('[data-view="communities"]').click();
  await page.locator('.search-field input').fill('\u09b8\u09cb\u09a8\u09be\u0997\u09be\u099c\u09c0');
  await expect(page.locator('.community-card').first()).toBeVisible();
});

test('facility search selects and focuses the requested facility', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search communities, roads, or facilities').fill('Feni General Hospital');
  await page.locator('.search-results button').first().click();
  await expect(page.locator('[data-facility-id="H8"]')).toHaveClass(/selected-facility/);
  await expect(page.locator('[data-facility-id="H8"]')).toBeFocused();
});

test('Bengali duplicate review works offline with Unicode text', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  const title = '\u09b8\u09c7\u09a4\u09c1 \u09ad\u09c7\u0999\u09c7 \u0997\u09c7\u099b\u09c7';
  const report = '\u09b8\u09cb\u09a8\u09be\u0997\u09be\u099c\u09c0\u09b0 \u09b8\u09c7\u09a4\u09c1 \u09ad\u09c7\u0999\u09c7 \u0997\u09c7\u099b\u09c7';
  await page.getByLabel('Short title').fill(title);
  await page.getByLabel('Field report').fill(report);
  await page.getByLabel('Population area').selectOption(network.areas.find((area) => area.upazila === 'Sonagazi')!.id);
  await page.getByRole('button', { name: 'Create unverified incident' }).click();
  await page.getByLabel('Field report').fill(report);
  await page.getByRole('button', { name: 'Parse locally' }).click();
  await expect(page.locator('.ai-draft')).toContainText(title);
});

test('out-of-order AI responses cannot replace the newer draft', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/incident-intake', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ available: true }) });
    requests += 1;
    const report = JSON.parse(route.request().postData() ?? '{}').text;
    if (requests === 1) await new Promise((resolve) => setTimeout(resolve, 800));
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ summary: report, locationCandidate: 'Sonagazi', eventTime: null, missingFields: [], duplicateCandidateIds: [], contradictoryCandidateIds: [] }) });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Reports & intake', exact: true }).click();
  await page.getByLabel('Short title').fill('Ordered drafts');
  await page.getByLabel('Field report').fill('First bridge report in Sonagazi');
  await page.getByRole('button', { name: 'AI draft', exact: true }).click();
  await page.getByLabel('Field report').fill('Second bridge report in Sonagazi');
  await page.getByRole('button', { name: 'AI draft', exact: true }).click();
  await expect(page.locator('.ai-draft')).toContainText('Second bridge report in Sonagazi');
  await page.waitForTimeout(1000);
  await expect(page.locator('.ai-draft')).toContainText('Second bridge report in Sonagazi');
});
