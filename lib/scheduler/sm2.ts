/**
 * SM-2 (SuperMemo-2) spaced repetition parameters and logic.
 * Used to compute next interval and ease factor after a review.
 */

const INITIAL_EASE = 2.5;
const REPETITIONS_TO_LEARNED = 4;

export interface SM2Params {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
}

export interface SM2Result {
  nextReviewDate: string; // YYYY-MM-DD
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  status: "new" | "learning" | "learned";
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Compute next state after a successful review (SM-2 style).
 */
export function sm2OnSuccess(params: SM2Params, today: string): SM2Result {
  let { intervalDays, repetitions } = params;
  const { easeFactor } = params;

  if (repetitions === 0 && intervalDays <= 0) {
    intervalDays = 1;
    repetitions = 1;
  } else if (intervalDays <= 0) {
    intervalDays = 1;
    repetitions += 1;
  } else {
    intervalDays = Math.round(intervalDays * easeFactor);
    if (intervalDays < 1) intervalDays = 1;
    repetitions += 1;
  }

  const nextReviewDate = addDays(today, intervalDays);
  const newReps = repetitions >= REPETITIONS_TO_LEARNED ? REPETITIONS_TO_LEARNED : repetitions;
  const status = newReps >= REPETITIONS_TO_LEARNED ? "learned" : "learning";

  return {
    nextReviewDate,
    intervalDays,
    easeFactor,
    repetitions: newReps,
    status,
  };
}

/**
 * Compute next state after a failed review: reset to learning.
 */
export function sm2OnFail(today: string): SM2Result {
  return {
    nextReviewDate: today,
    intervalDays: 0,
    easeFactor: INITIAL_EASE,
    repetitions: 0,
    status: "learning",
  };
}

export function getInitialParams(): SM2Params {
  return {
    intervalDays: 0,
    easeFactor: INITIAL_EASE,
    repetitions: 0,
  };
}
