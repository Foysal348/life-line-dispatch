import { z } from 'zod';
import type { Language } from '../i18n/messages';

const preferenceSchema = z.object({ language: z.enum(['en', 'bn']), theme: z.enum(['light', 'dark']) });
const KEY = 'life-line-dispatch-preferences-v1';

export function loadPreferences(): { language: Language; theme: 'light' | 'dark' } {
  try {
    const parsed = preferenceSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    return parsed.success ? parsed.data : { language: 'en', theme: 'light' };
  } catch { return { language: 'en', theme: 'light' }; }
}

export function savePreferences(language: Language, theme: 'light' | 'dark'): void {
  try { localStorage.setItem(KEY, JSON.stringify({ language, theme })); } catch { /* Storage may be unavailable; the current session remains usable. */ }
}
