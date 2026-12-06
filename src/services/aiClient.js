/**
 * Shared AI Client Helper
 * Centralizes provider selection, environment access, OpenAI & Gemini REST calls,
 * and safe response extraction without crashing outside Vite or without API keys.
 */

const getEnv = () => {
    try {
        return import.meta?.env || {};
    } catch {
        return {};
    }
};

const isPlaceholderKey = (key) => {
    if (!key || typeof key !== 'string') return true;
    const trimmed = key.trim();
    return !trimmed || trimmed.toLowerCase().startsWith('your_') || trimmed === 'undefined';
};

/**
 * Execute chat completion against configured AI provider ('openai' or 'gemini').
 * Throws a clear Error if keys are missing/placeholder or network call fails so callers can gracefully fallback.
 */
export async function callAICompletion(messages, { temperature = 0.7, maxTokens = 2000 } = {}) {
    if (typeof window !== 'undefined') {
        try {
            const proxyResponse = await fetch('/api/ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages, temperature, maxTokens }),
            });
            if (proxyResponse.ok) {
                const proxyData = await proxyResponse.json();
                if (proxyData?.content) {
                    return proxyData.content;
                }
            }
        } catch {
            // Proxy unavailable locally; fall through to optional local dev key or offline fallback
        }
    }

    const env = getEnv();
    const provider = (env.VITE_AI_PROVIDER || 'openai').toLowerCase().trim();

    if (provider === 'openai') {
        const apiKey = env.VITE_OPENAI_API_KEY;
        if (isPlaceholderKey(apiKey)) {
            throw new Error('OpenAI API key is not configured');
        }

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: env.VITE_OPENAI_MODEL || 'gpt-4',
                messages,
                temperature,
                max_tokens: maxTokens
            })
        });

        if (!response.ok) {
            throw new Error(`OpenAI API Error (${response.status}): ${response.statusText}`);
        }

        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content;
        if (!content) {
            throw new Error('OpenAI API returned an empty response');
        }
        return content;
    }

    if (provider === 'gemini') {
        const apiKey = env.VITE_GEMINI_API_KEY;
        if (isPlaceholderKey(apiKey)) {
            throw new Error('Gemini API key is not configured');
        }

        const model = env.VITE_GEMINI_MODEL || 'gemini-1.5-flash';
        const systemMessages = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
        const conversationContents = messages
            .filter(m => m.role !== 'system')
            .map(msg => ({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: String(msg.content || '') }]
            }));

        const payload = {
            contents: conversationContents,
            generationConfig: {
                temperature,
                maxOutputTokens: maxTokens
            }
        };

        if (systemMessages) {
            payload.systemInstruction = { parts: [{ text: systemMessages }] };
        }

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            }
        );

        if (!response.ok) {
            throw new Error(`Gemini API Error (${response.status}): ${response.statusText}`);
        }

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            throw new Error('Gemini API returned an empty response');
        }
        return text;
    }

    throw new Error(`Unsupported AI provider: ${provider}`);
}
