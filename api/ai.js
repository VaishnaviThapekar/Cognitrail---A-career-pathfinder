const isPlaceholderKey = (key) => {
  if (!key || typeof key !== 'string') return true;
  const trimmed = key.trim();
  return !trimmed || trimmed.toLowerCase().startsWith('your_') || trimmed === 'REDACTED_FOR_SECURITY' || trimmed === 'undefined';
};

const readBodyJson = (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return null;
    }
  }
  return null;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = readBodyJson(req);
  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages must be a non-empty array' });
  }

  const rawTemp = Number(body?.temperature);
  const temperature = Number.isFinite(rawTemp) ? Math.min(2, Math.max(0, rawTemp)) : 0.7;
  const rawMaxTokens = Number(body?.maxTokens);
  const maxTokens = Number.isFinite(rawMaxTokens) ? Math.min(4096, Math.max(64, Math.round(rawMaxTokens))) : 2000;

  const openAIKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || '';
  const geminiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';
  const configuredProvider = (process.env.AI_PROVIDER || process.env.VITE_AI_PROVIDER || '').toLowerCase().trim();

  const provider = configuredProvider || (!isPlaceholderKey(geminiKey) && isPlaceholderKey(openAIKey) ? 'gemini' : 'openai');

  try {
    if (provider === 'openai') {
      if (isPlaceholderKey(openAIKey)) {
        return res.status(503).json({ error: 'OpenAI API key is not configured on server' });
      }

      const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAIKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || process.env.VITE_OPENAI_MODEL || 'gpt-4',
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (!upstream.ok) {
        return res.status(502).json({ error: `Upstream OpenAI error (${upstream.status})` });
      }

      const data = await upstream.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        return res.status(502).json({ error: 'Upstream OpenAI returned empty content' });
      }
      return res.status(200).json({ content });
    }

    if (provider === 'gemini') {
      if (isPlaceholderKey(geminiKey)) {
        return res.status(503).json({ error: 'Gemini API key is not configured on server' });
      }

      const model = process.env.GEMINI_MODEL || process.env.VITE_GEMINI_MODEL || 'gemini-1.5-flash';
      const systemMessages = messages
        .filter((m) => m.role === 'system')
        .map((m) => m.content)
        .join('\n\n');
      const contents = messages
        .filter((m) => m.role !== 'system')
        .map((msg) => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(msg.content || '') }],
        }));

      const payload = {
        contents,
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
      };

      if (systemMessages) {
        payload.systemInstruction = { parts: [{ text: systemMessages }] };
      }

      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      if (!upstream.ok) {
        return res.status(502).json({ error: `Upstream Gemini error (${upstream.status})` });
      }

      const data = await upstream.json();
      const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) {
        return res.status(502).json({ error: 'Upstream Gemini returned empty content' });
      }
      return res.status(200).json({ content });
    }

    return res.status(400).json({ error: `Unsupported AI provider: ${provider}` });
  } catch {
    return res.status(502).json({ error: 'Failed to reach upstream AI service' });
  }
}
