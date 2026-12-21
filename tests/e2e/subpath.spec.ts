import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { expect, test } from '@playwright/test';

const contentTypes: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json',
};

test('production build works when hosted under an application subpath', async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://127.0.0.1:4173' || !url.pathname.startsWith('/app/')) return route.abort();
    const relative = url.pathname === '/app/' ? 'index.html' : url.pathname.slice('/app/'.length);
    try {
      const body = await readFile(`dist/${relative}`);
      return route.fulfill({ status: 200, body, contentType: contentTypes[extname(relative)] ?? 'application/octet-stream' });
    } catch { return route.fulfill({ status: 404, body: 'Not found' }); }
  });
  await page.goto('/app/');
  await expect(page.locator('.metric-grid')).toBeVisible();
  await expect(page.locator('[data-map-state="ready"]')).toBeVisible();
  await expect.poll(() => page.locator('.map-canvas').getAttribute('data-road-features')).toMatch(/[1-9]\d*/);
});
