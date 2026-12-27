module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const k = (process.env.GEMINI_API_KEY || '').trim();
  if (req.method === 'GET') return res.status(200).json({ ok: true, configured: !!k, model: 'gemini-2.0-flash' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!k) return res.status(503).json({ error: 'missing_key' });
  let b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const contents = Array.isArray(b.contents) ? b.contents.slice(-12) : [];
  if (!contents.length) return res.status(400).json({ error: 'empty_contents' });
  const sys = b.system_instruction?.parts ? b.system_instruction : { parts: [{ text: 'أنت أستاذ جامعي عبقري في المحاسبة والإدارة والاقتصاد والمالية. أجب بالعربية بوضوح وبخطوات مرتبة.' }] };
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k },
      body: JSON.stringify({ system_instruction: sys, contents }),
    });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream_error', details: (await r.text()).slice(0, 300) });
    const d = await r.json();
    const reply = d?.candidates?.[0]?.content?.parts?.[0]?.text;
    return reply ? res.status(200).json({ ok: true, reply }) : res.status(502).json({ error: 'empty_reply' });
  } catch (e) {
    return res.status(500).json({ error: 'server_error' });
  }
};
