import { describe, expect, it, vi } from 'vitest';
import { fetchWithTimeout } from '../../src/utils/fetch';

describe('client request timeout', () => {
  it('aborts a stalled request instead of leaving the UI pending', async () => {
    vi.stubGlobal('fetch', vi.fn((_input, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    })));
    await expect(fetchWithTimeout('/api/test', {}, 20)).rejects.toMatchObject({ name: 'AbortError' });
    vi.unstubAllGlobals();
  });
});
