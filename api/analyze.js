// Vercel serverless function (also used by dev-server.mjs).
// POST { action: 'extract' | 'draft', ... }  ->  { ok: true, data } | { ok: false, error: { code, message } }
// The Gemini key lives ONLY in the GEMINI_API_KEY environment variable. Nothing is stored or logged.
import { runExtract, runDraft, HisaabError, DEFAULT_MODEL, DEFAULT_BASE } from '../lib/core.mjs';

const hits = new Map(); // tiny per-instance rate limit to protect the free quota
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 12;
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const baseUrl = process.env.GEMINI_BASE_URL || DEFAULT_BASE; // override only for tests

  if (req.method === 'GET') return res.status(200).json({ ok: true, serverKey: Boolean(apiKey), model });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: { code: 'METHOD', message: 'Use POST.' } });

  const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  if (limited(ip)) {
    return res.status(429).json({ ok: false, error: { code: 'RATE', message: 'Too many requests. Wait a minute and try again.' } });
  }

  let action = '?';
  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    if (!body || typeof body !== 'object') throw new HisaabError('BAD_REQUEST', 'Send a JSON body.', 400);
    if (!apiKey) throw new HisaabError('NO_KEY', 'The server has no Gemini key yet.', 500);
    action = body.action;
    const ctx = { apiKey, model, baseUrl };
    let data;
    if (body.action === 'extract') data = await runExtract(body, ctx);
    else if (body.action === 'draft') data = await runDraft(body, ctx);
    else throw new HisaabError('BAD_ACTION', 'Unknown action.', 400);
    return res.status(200).json({ ok: true, data });
  } catch (e) {
    const err = e instanceof HisaabError
      ? e
      : new HisaabError('SERVER', 'Something went wrong. Please try again.', 500, `${e?.name || 'Error'}: ${e?.message || ''}`.slice(0, 200));
    console.error('[analyze]', action, err.code, err.detail || err.message); // visible in Vercel > Logs
    return res.status(err.status).json({ ok: false, error: { code: err.code, message: err.message, detail: err.detail || undefined } });
  }
}
