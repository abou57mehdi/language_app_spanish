'use client';

import React from 'react';
import { SpeakButton } from '@/components/SpeakButton';
import { ActionBar } from '@/components/StepLayout';
import { withArticle, type CoreWord } from '@/lib/core';

/** One new word with its meaning and example, and the choice to learn it. */
export function WordCard({
  word,
  busy,
  onSave,
}: {
  word: CoreWord;
  busy: boolean;
  onSave: (known: boolean) => void;
}) {
  return (
    <>
      <section key={word.key} className="card-3d flashcard-face p-5 space-y-5">
        {!word.custom && (
          <p className="text-xs font-bold text-[var(--muted)]">{word.topic}</p>
        )}
        <div className="space-y-1 text-center">
          <div className="flex items-center justify-center gap-3">
            <h1 lang="es" className="text-[32px] leading-tight font-black">
              {withArticle(word)}
            </h1>
            <SpeakButton text={withArticle(word)} />
          </div>
          <p className="text-lg">{word.translation}</p>
        </div>
        <div className="flex items-center gap-3 bg-[var(--surface-subtle)] px-3 py-2">
          <SpeakButton text={word.example} />
          <div className="min-w-0">
            <p lang="es" className="font-black leading-snug">
              {word.example}
            </p>
            <p className="text-sm text-[var(--muted)]">{word.exampleMeaning}</p>
          </div>
        </div>
      </section>
      <ActionBar>
        <button type="button" disabled={busy} onClick={() => onSave(true)} className="btn-secondary">
          I know this
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onSave(false)}
          className="btn-primary flex-1"
        >
          Learn it
        </button>
      </ActionBar>
    </>
  );
}
