import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { translate, translationCatalogs } from '../../src/i18n/messages';

function tsxFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? tsxFiles(join(directory, entry.name)) : entry.name.endsWith('.tsx') ? [join(directory, entry.name)] : []);
}

describe('localization integrity', () => {
  it('has identical English and Bengali keys and valid interpolation', () => {
    expect(Object.keys(translationCatalogs.bn).sort()).toEqual(Object.keys(translationCatalogs.en).sort());
    expect(translate('bn', 'dispatch')).toBe('\u09a1\u09bf\u09b8\u09cd\u09aa\u09cd\u09af\u09be\u099a');
    expect(translate('bn', 'priority')).toBe('\u0985\u09b7\u09cd\u09b0\u09be\u09a7\u09bf\u0995\u09be\u09b0');
    expect(translate('bn', 'engineering')).toBe('\u09aa\u09cd\u09b0\u0995\u09cc\u09b6\u09b2');
    expect(translate('bn', 'departed')).toBe('\u09b0\u0993\u09a8\u09be \u09b9\u09af\u09bc\u09c7\u099b\u09c7');
    expect(translate('bn', 'immediateReview')).toBe('\u099c\u09b0\u09c1\u09b0\u09bf \u09aa\u09b0\u09cd\u09af\u09be\u09b2\u09cb\u099a\u09a8\u09be');
    expect(translate('en', 'pageOf', { page: 2, pages: 5 })).toBe('Page 2 of 5');
    expect(translate('bn', 'pageOf', { page: 2, pages: 5 })).not.toContain('{page}');
  });

  it('stores no literal Bengali characters in the source catalog', () => {
    expect(readFileSync('src/i18n/messages.ts', 'utf8')).not.toMatch(/[\u0980-\u09ff]/);
  });

  it('uses translation keys for user-facing JSX text and common static attributes', () => {
    const failures: string[] = [];
    for (const file of tsxFiles('src')) {
      if (file.endsWith('DataQualityPanel.tsx')) continue; // Proper source and license names are intentionally preserved.
      const source = readFileSync(file, 'utf8');
      const textNodes = source.matchAll(/>\s*([A-Z][A-Za-z][^<>{}\n]*)</g);
      for (const match of textNodes) if (match[1].trim()) failures.push(`${file}: ${match[1].trim()}`);
      for (const match of source.matchAll(/(?:placeholder|aria-label|title)="([A-Za-z][^"]*)"/g)) failures.push(`${file}: ${match[1]}`);
    }
    expect(failures).toEqual([]);
  });
});
