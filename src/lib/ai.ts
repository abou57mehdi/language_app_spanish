const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const OPENROUTER_MODEL = 'nvidia/nemotron-3.5-lightning:free';

/** A failure whose message and HTTP status are safe to show to the user. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function assertOk(res: Response): Promise<void> {
  if (res.ok) return;
  if (res.status === 429) {
    throw new AiError('Rate limit reached. Please wait a moment.', 429);
  }
  const errText = await res.text().catch(() => '');
  throw new AiError(`AI service error (${res.status}). ${errText.slice(0, 120)}`.trim(), 502);
}

function parseJson(rawOutput: string): unknown {
  if (!rawOutput) throw new AiError('The AI service returned an empty response.', 502);
  try {
    return JSON.parse(rawOutput);
  } catch {
    throw new AiError('The answer came back unreadable. Try again.', 502);
  }
}

async function askGemini(prompt: string, apiKey: string, timeoutMs: number): Promise<unknown> {
  const model = process.env.GEMINI_MODEL || GEMINI_MODEL;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    },
  );
  await assertOk(res);
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const parts = json.candidates?.[0]?.content?.parts ?? [];
  return parseJson(parts.map((part) => part.text ?? '').join(''));
}

async function askOpenRouter(prompt: string, apiKey: string): Promise<unknown> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || OPENROUTER_MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    }),
  });
  await assertOk(res);
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return parseJson(json.choices?.[0]?.message?.content ?? '');
}

/**
 * Asks for JSON and checks it with `parse`, which throws when the answer is
 * unusable. Gemini first; OpenRouter when Gemini is missing, slow, failing or
 * over its limit.
 */
export async function askAi<T>(
  prompt: string,
  parse: (json: unknown) => T,
  geminiTimeoutMs: number,
): Promise<T> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openRouterKey = process.env.OPENROUTER_API_KEY;

  if (geminiKey) {
    try {
      return parse(await askGemini(prompt, geminiKey, geminiTimeoutMs));
    } catch (err) {
      console.error('Gemini failed:', err instanceof Error ? err.message : err);
      if (!openRouterKey) {
        throw err instanceof AiError
          ? err
          : new AiError('The AI service did not respond. Try again.', 502);
      }
    }
  }
  if (!openRouterKey) {
    throw new AiError('No AI key is configured on the server.', 500);
  }
  return parse(await askOpenRouter(prompt, openRouterKey));
}
