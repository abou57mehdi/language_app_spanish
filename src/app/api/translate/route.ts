import { NextResponse } from 'next/server';
import { aiErrorResponse, rejectAiRequest } from '@/lib/ai-route';
import { translateText } from '@/lib/translate';

const MAX_INPUT_LENGTH = 300;

export async function POST(request: Request) {
  try {
    const rejected = await rejectAiRequest(request);
    if (rejected) return rejected;

    const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      return NextResponse.json({ error: 'Please enter a Spanish word or sentence.' }, { status: 400 });
    }
    if (rawText.length > MAX_INPUT_LENGTH) {
      return NextResponse.json({ error: `Input must be ${MAX_INPUT_LENGTH} characters or fewer.` }, { status: 400 });
    }

    return NextResponse.json(await translateText(rawText));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
