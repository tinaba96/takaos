import type { VocabEntry } from "./types.js";

/**
 * SM-2 spaced repetition algorithm (simplified).
 * quality: 0-5 (0-2 = incorrect, 3-5 = correct)
 */
export function updateSM2(entry: VocabEntry, quality: number): VocabEntry {
  const q = Math.max(0, Math.min(5, quality));
  let { ease, interval, repetitions } = entry;

  if (q >= 3) {
    // correct
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ease);
    }
    repetitions++;
  } else {
    // incorrect - reset
    repetitions = 0;
    interval = 1;
  }

  // update ease factor
  ease = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ease < 1.3) ease = 1.3;

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + interval);

  return {
    ...entry,
    ease: Math.round(ease * 100) / 100,
    interval,
    repetitions,
    next_review: nextDate.toISOString().slice(0, 10),
    updated_at: new Date().toISOString(),
  };
}
