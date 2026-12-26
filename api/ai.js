module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') return res.status(204).end();

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      configured: Boolean(apiKey),
      model: 'gemini-2.0-flash',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({
      error: 'missing_key',
      message: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch (e) {
      return res.status(400).json({ error: 'invalid_json' });
    }
  }
  body = body || {};

  const contents = Array.isArray(body.contents) ? body.contents.slice(-12) : [];
  if (contents.length === 0) {
    return res.status(400).json({ error: 'empty_contents' });
  }

  const systemInstruction =
    body.system_instruction && body.system_instruction.parts
      ? body.system_instruction
      : {
          parts: [
            {
              text:
                'أنت أستاذ جامعي عبقري وودود متخصص في المحاسبة، الإدارة، الاقتصاد (التقليدي والإسلامي)، والعلوم المالية والمصرفية. ' +
                'أجب بالعربية بوضوح وبأسلوب مناقشة تعليمية تفاعلية، وتذكر سياق المحادثة السابقة. ' +
                'عند حل المسائل والقيود المحاسبية والصور، التزم بالترتيب: ' +
                '1) المعطيات/نص السؤال 2) القانون أو القاعدة 3) خطوات الحل بالتفصيل 4) النتيجة النهائية (أو القيد المتوازن) + نصيحة مذاكرة قصيرة. ' +
                'وفي نهاية إجابتك اقترح سؤال متابعة بسيط يختبر فهم الطالب.',
            },
          ],
        };

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          
