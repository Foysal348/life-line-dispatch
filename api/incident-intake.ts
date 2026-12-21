import { z } from 'zod';

const requestSchema = z.object({ text: z.string().min(1).max(4000), language: z.literal('auto').default('auto') });
const draftSchema = z.object({
  summary: z.string().max(2000), locationCandidate: z.string().nullable(), eventTime: z.string().nullable(),
  missingFields: z.array(z.string()).max(20), duplicateCandidateIds: z.array(z.string()).max(20),
  contradictoryCandidateIds: z.array(z.string()).max(20),
});

export function parseAiDraft(content: unknown): z.infer<typeof draftSchema> {
  if (typeof content !== 'string' || !content.trim()) throw new Error('Model returned an empty response');
  const trimmed = content.trim();
  const fenced = /^```(?:json)?\s*\n([\s\S]*?)\n```$/i.exec(trimmed);
  if (trimmed.includes('```') && !fenced) throw new Error('Ambiguous Markdown response');
  const jsonText = fenced ? fenced[1].trim() : trimmed;
  let value: unknown;
  try { value = JSON.parse(jsonText); } catch { throw new Error('Model response is not valid JSON'); }
  const draft = draftSchema.safeParse(value);
  if (!draft.success) throw new Error('Model output did not match the incident schema');
  return draft.data;
}

export default async function handler(request: { method?: string; body?: unknown }, response: { status: (code: number) => { json: (value: unknown) => void } }) {
  if (request.method === 'GET') {
    response.status(200).json({ available: Boolean(process.env.FIREWORKS_API_KEY && process.env.FIREWORKS_MODEL), runtime: 'serverless' });
    return;
  }
  if (request.method !== 'POST') { response.status(405).json({ error: 'Method not allowed' }); return; }
  const parsed = requestSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: 'Invalid incident text' }); return; }
  const key = process.env.FIREWORKS_API_KEY;
  const model = process.env.FIREWORKS_MODEL;
  if (!key || !model) { response.status(503).json({ error: 'AI intake is not configured' }); return; }
  try {
    const completion = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model, temperature: 0, max_tokens: 700, response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Extract an emergency incident draft from Bengali, English, or Banglish. Return only JSON with summary, locationCandidate, eventTime, missingFields, duplicateCandidateIds, contradictoryCandidateIds. Never invent locations, times, casualties, damage, or certainty. Do not include personal identifiers. Duplicate and contradiction IDs must be empty unless supplied in the report.' },
          { role: 'user', content: parsed.data.text },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!completion.ok) { response.status(502).json({ error: 'Inference request failed' }); return; }
    const payload = await completion.json();
    const content = payload.choices?.[0]?.message?.content;
    const draft = parseAiDraft(content);
    response.status(200).json(draft);
  } catch {
    response.status(503).json({ error: 'AI intake unavailable; use manual entry' });
  }
}
