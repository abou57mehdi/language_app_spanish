'use client';

import { Volume2 } from 'lucide-react';
import { speakSpanish } from '@/lib/speech';

/** Speaks the Spanish side with the device voice; a no-op where unsupported. */
export function SpeakButton({ text }: { text: string }) {
  return (
    <button
      type="button"
      onClick={() => speakSpanish(text)}
      aria-label="Speak in Spanish"
      title="Speak"
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
    >
      <Volume2 className="h-4 w-4" />
    </button>
  );
}
