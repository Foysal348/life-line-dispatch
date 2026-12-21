import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { parseAiDraft } from '../../api/incident-intake';

const valid = {
  summary: 'Road reported closed', locationCandidate: 'Feni', eventTime: null,
  missingFields: ['Exact time'], duplicateCandidateIds: [], contradictoryCandidateIds: [],
};

function responseRecorder() {
  const result = { code: 0, body: null as unknown };
  return { result, status(code: number) { result.code = code; return { json(value: unknown) { result.body = value; } }; } };
}

afterEach(() => { vi.unstubAllGlobals(); delete process.env.FIREWORKS_API_KEY; delete process.env.FIREWORKS_MODEL; });

describe('AI incident response handling', () => {
  it('accepts plain and properly fenced JSON', () => {
    expect(parseAiDraft(JSON.stringify(valid))).toEqual(valid);
    expect(parseAiDraft(`\`\`\`json\n${JSON.stringify(valid)}\n\`\`\``)).toEqual(valid);
  });
  it('rejects malformed, empty, ambiguous, and invalid-schema responses', () => {
    expect(() => parseAiDraft('{')).toThrow('valid JSON');
    expect(() => parseAiDraft('')).toThrow('empty');
    expect(() => parseAiDraft('```json\n{}')).toThrow('Ambiguous');
    expect(() => parseAiDraft('{}')).toThrow('schema');
  });
  it('reports runtime availability without exposing credentials', async () => {
    const response = responseRecorder();
    await handler({ method: 'GET' }, response);
    expect(response.result.code).toBe(200);
    expect(response.result.body).toEqual({ available: false, runtime: 'serverless' });
  });

  it('returns a manual-fallback status when credentials are unavailable', async () => {
    const response = responseRecorder();
    await handler({ method: 'POST', body: { text: 'Road closed', language: 'auto' } }, response);
    expect(response.result.code).toBe(503);
  });
  it('handles malformed model payloads and timeout/failure without exposing credentials', async () => {
    process.env.FIREWORKS_API_KEY = 'test-not-a-real-key'; process.env.FIREWORKS_MODEL = 'test-open-model';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: '{}' } }] }), { status: 200 })));
    let response = responseRecorder();
    await handler({ method: 'POST', body: { text: 'Road closed', language: 'auto' } }, response);
    expect(response.result.code).toBe(503);
    expect(JSON.stringify(response.result.body)).not.toContain('test-not-a-real-key');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError')));
    response = responseRecorder();
    await handler({ method: 'POST', body: { text: 'Road closed', language: 'auto' } }, response);
    expect(response.result.code).toBe(503);
  });
});
