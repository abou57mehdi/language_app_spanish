import { NextResponse } from 'next/server';
import { aiErrorResponse, rejectAiRequest } from '@/lib/ai-route';
import { isTopic, MAX_EXCLUDED, suggestTopicWords } from '@/lib/topic-words';

/** Writing thirty words takes the model longer than one translation. */
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const rejected = await rejectAiRequest(request);
    if (rejected) return rejected;

    const body = (await request.json().catch(() => null)) as
      | { topic?: unknown; exclude?: unknown }
      | null;
    const topic = body?.topic;
    if (!isTopic(topic)) {
      return NextResponse.json({ error: 'Please choose a category.' }, { status: 400 });
    }
    const exclude = (Array.isArray(body?.exclude) ? body.exclude : [])
      .filter((word): word is string => typeof word === 'string' && word.length <= 60)
      .slice(-MAX_EXCLUDED);

    return NextResponse.json({ words: await suggestTopicWords(topic, exclude) });
  } catch (err) {
    return aiErrorResponse(err);
  }
}
