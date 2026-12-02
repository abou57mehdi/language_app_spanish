import type { LearnedStatus, ReviewState } from '@/types/vocab';

export function normalizeText(input: string): string {
  return input.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function stripAccents(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function isLetter(char: string | undefined): boolean {
  if (!char) return false;
  return /\p{L}/u.test(char);
}

/**
 * Replaces the first word-boundary occurrence of `targetText` inside `contextSentence`
 * with `____`, matching case- and accent-insensitively.
 */
export function buildBlankPrompt(
  contextSentence: string,
  targetText: string,
): { masked: string; matched: boolean } {
  const sentence = contextSentence.trim();
  const target = stripAccents(targetText.trim()).toLowerCase();
  if (!sentence || !target) {
    return { masked: sentence, matched: false };
  }

  // Map each character in `sentence` to its stripped lowercase form while tracking original indices.
  const chars = Array.from(sentence);
  const normalizedChars: string[] = [];
  const origIndexMap: number[] = [];

  for (let i = 0; i < chars.length; i++) {
    const stripped = stripAccents(chars[i]).toLowerCase();
    for (const sc of stripped) {
      normalizedChars.push(sc);
      origIndexMap.push(i);
    }
  }

  const normalizedSentence = normalizedChars.join('');
  let searchFrom = 0;

  while (searchFrom <= normalizedSentence.length - target.length) {
    const idx = normalizedSentence.indexOf(target, searchFrom);
    if (idx === -1) break;

    const beforeChar = idx > 0 ? normalizedChars[idx - 1] : undefined;
    const afterIndex = idx + target.length;
    const afterChar =
      afterIndex < normalizedChars.length
        ? normalizedChars[afterIndex]
        : undefined;

    if (!isLetter(beforeChar) && !isLetter(afterChar)) {
      const startOrig = origIndexMap[idx];
      const endOrig = origIndexMap[afterIndex - 1] + 1;
      const masked =
        chars.slice(0, startOrig).join('') +
        '____' +
        chars.slice(endOrig).join('');
      return { masked, matched: true };
    }

    searchFrom = idx + 1;
  }

  return { masked: sentence, matched: false };
}

export function isAnswerCorrect(
  userAnswer: string,
  target: { text: string; lemma?: string },
  accentSensitive: boolean,
): boolean {
  const prepare = (value: string) => {
    const normalized = normalizeText(value);
    return accentSensitive ? normalized : stripAccents(normalized);
  };

  const guess = prepare(userAnswer);
  if (!guess) return false;

  const candidates = [target.text, target.lemma ?? '']
    .map(prepare)
    .filter(Boolean);

  return candidates.includes(guess);
}

export function getLearnedStatus(
  state?: Pick<ReviewState, 'repetitions' | 'interval_days'>,
): LearnedStatus {
  if (!state || state.repetitions === 0) {
    return 'new';
  }
  if (state.interval_days < 7) {
    return 'learning';
  }
  return 'learned';
}
