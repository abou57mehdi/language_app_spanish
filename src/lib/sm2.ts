import type { ReviewRating, ReviewState } from '@/types/vocab';

const DAY_MS = 86_400_000;

function roundEase(ease: number): number {
  return Math.round(ease * 100) / 100;
}

export function createInitialReviewState(
  itemId: string,
  userId: string,
  now: Date = new Date(),
): ReviewState {
  return {
    item_id: itemId,
    user_id: userId,
    ease: 2.5,
    interval_days: 0,
    repetitions: 0,
    lapses: 0,
    due_at: now.toISOString(),
    last_reviewed_at: null,
  };
}

/** For a word the learner already knows: one check in a month, then far apart. */
export function createKnownReviewState(
  itemId: string,
  userId: string,
  now: Date = new Date(),
): ReviewState {
  return {
    ...createInitialReviewState(itemId, userId, now),
    interval_days: 30,
    repetitions: 2,
    due_at: new Date(now.getTime() + 30 * DAY_MS).toISOString(),
    last_reviewed_at: now.toISOString(),
  };
}

export function applySm2(
  state: ReviewState,
  rating: ReviewRating,
  now: Date = new Date(),
): ReviewState {
  let ease = state.ease;
  let intervalDays = state.interval_days;
  let repetitions = state.repetitions;
  let lapses = state.lapses;

  switch (rating) {
    case 'again': {
      repetitions = 0;
      intervalDays = 1;
      ease = Math.max(1.3, roundEase(ease - 0.2));
      lapses += 1;
      break;
    }
    case 'hard': {
      intervalDays =
        repetitions === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
      repetitions += 1;
      ease = Math.max(1.3, roundEase(ease - 0.15));
      break;
    }
    case 'good': {
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 3;
      } else {
        intervalDays = Math.max(1, Math.round(intervalDays * ease));
      }
      repetitions += 1;
      break;
    }
    case 'easy': {
      if (repetitions === 0) {
        intervalDays = 4;
      } else {
        intervalDays = Math.max(1, Math.round(intervalDays * ease * 1.3));
      }
      repetitions += 1;
      ease = roundEase(ease + 0.15);
      break;
    }
  }

  const dueAt = new Date(now.getTime() + intervalDays * DAY_MS).toISOString();

  return {
    ...state,
    ease,
    interval_days: intervalDays,
    repetitions,
    lapses,
    due_at: dueAt,
    last_reviewed_at: now.toISOString(),
  };
}

export function isDue(state: ReviewState | undefined, now: Date = new Date()): boolean {
  if (!state) return true;
  return new Date(state.due_at).getTime() <= now.getTime();
}

/**
 * Orders due items: overdue reviewed items first (oldest due_at), then new items.
 */
export function sortReviewQueue<T extends { id: string; created_at: string }>(
  items: T[],
  statesByItemId: Map<string, ReviewState>,
  now: Date = new Date(),
): T[] {
  const nowMs = now.getTime();
  return [...items].sort((a, b) => {
    const stateA = statesByItemId.get(a.id);
    const stateB = statesByItemId.get(b.id);
    const isNewA = !stateA || stateA.repetitions === 0;
    const isNewB = !stateB || stateB.repetitions === 0;

    if (isNewA !== isNewB) {
      return isNewA ? 1 : -1;
    }

    const dueA = stateA ? new Date(stateA.due_at).getTime() : nowMs;
    const dueB = stateB ? new Date(stateB.due_at).getTime() : nowMs;
    if (dueA !== dueB) {
      return dueA - dueB;
    }

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}
