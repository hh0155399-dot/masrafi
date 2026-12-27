const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite'];
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const k = (process.env.GEMINI_API_KEY || '').trim();
  if (req.method === 'GET') return res.status(200).json({ ok: true, configured: !!k, models: MODELS });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!k) return res.status(503).json({ error: 'missing_key' });
  let b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const contents = Array.isArray(b.contents) ? b.contents.slice(-12) : [];
  if (!contents.length) return res.status(400).json({ error: 'empty_contents' });
  const sys = b.system_instruction?.parts ? b.system_instruction : { parts: [{ text: 'أنت أستاذ جامعي عبقري في المحاسبة والإدارة والاقتصاد والمالية. أجب بالعربية بوضوح وبخطوات مرتبة.' }] };
  let lastErr = '';
  for (const m of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k },
        body: JSON.stringify({ system_instruction: sys, contents }),
      });
      if (!r.ok) { lastErr = (await r.text()).slice(0, 200); continue; }
      const d = await r.json();
      const reply = d?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) return res.status(200).json({ ok: true, model: m, reply });
    } catch (e) { lastErr = String(e).slice(0, 120); }
  }
  return res.status(502).json({ error: 'upstream_error', details: lastErr });
};
