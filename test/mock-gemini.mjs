// A tiny fake of the Gemini generateContent endpoint, for tests only.
// It does NOT read images; it returns canned structured answers so we can test everything around the model.
import http from 'node:http';

export const CANNED_EXTRACT = {
  relevance: 'wage_dispute',
  relevance_note: 'ok',
  worker_name: 'Ramesh Kumar',
  employer_name: 'Sunil Patil (Sai Constructions)',
  work_location: 'Hinjewadi, Pune',
  work_type: 'Mason',
  period_start: '1 October 2026',
  period_end: '20 October 2026',
  days_worked: 17,
  daily_rate: 700,
  total_paid: 3000,
  evidence_seen: ['diary page with daily ticks', 'advance of 3000 noted'],
  missing_questions: [],
  source_notes: 'Counted 17 ticks between 1 and 20 October; 3 Sundays marked off. You said 20 days, the diary shows 17.',
  confidence: 'high',
};

export function cannedDraft(calc, steps) {
  const due = new Intl.NumberFormat('en-IN').format(calc.due);
  return {
    plain_summary: `Rs ${due} is still unpaid by this calculation. These are drafts for you to check.`,
    contractor_message: `Namaste Sunil ji, I worked ${calc.days} days at Rs ${calc.rate}. I received Rs ${calc.paid}. Rs ${due} is pending. Please pay it soon.`,
    complaint_letter_en: `To,\nThe Labour Officer, Office of the Labour Commissioner, [District]\n\nSubject: Unpaid wages\n\nMy wages of Rs ${due} remain unpaid after ${calc.days} days of work. I request your office to look into the matter.\n\nEnclosures: diary photo\n\n[signature]\nRamesh Kumar`,
    complaint_letter_local: `सेवा में,\nश्रम अधिकारी\n\nविषय: बकाया मज़दूरी\n\nमेरी ₹${due} मज़दूरी बाकी है। कृपया देखें।\n\n[हस्ताक्षर]`,
    evidence_checklist: ['Diary photo', 'Co-worker names', 'Call history', 'ID card', 'Chat screenshots'],
    next_steps_local: steps.map((s) => 'HI: ' + s),
  };
}

export async function startMock() {
  const calls = [];
  const queue = [];
  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const body = raw ? JSON.parse(raw) : {};
    calls.push({ url: req.url, headers: req.headers, body });
    const forced = queue.shift();
    const send = (status, obj) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(typeof obj === 'string' ? obj : JSON.stringify(obj)); };
    if (forced) return send(forced.status, forced.body);
    const sys = body.systemInstruction?.parts?.[0]?.text || '';
    let out;
    if (sys.includes('READING step')) out = CANNED_EXTRACT;
    else if (sys.includes('DRAFTING step')) {
      const payload = JSON.parse(body.contents[0].parts[0].text.replace(/^[^{]*/, ''));
      out = cannedDraft(payload.calculation, payload.steps_to_translate);
    } else out = {};
    send(200, { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] }, finishReason: 'STOP' }] });
  });
  await new Promise((ok) => server.listen(0, ok));
  const port = server.address().port;
  return {
    baseUrl: `http://127.0.0.1:${port}/v1beta`,
    calls, queue,
    ok: (obj) => ({ status: 200, body: { candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] }, finishReason: 'STOP' }] } }),
    close: () => new Promise((ok) => server.close(ok)),
  };
}
