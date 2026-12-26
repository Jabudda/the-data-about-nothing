/**
 * Chart Crimes progress. Kept in this browser's localStorage only: nothing is
 * sent anywhere and no personal information is collected.
 */
import { crimes } from '../data/registry';

export interface Progress {
  solved: string[];     // IDs answered correctly at least once
  attempts: number;     // total answers given
  correct: number;      // total correct answers
  streak: number;       // current run of correct answers
  best: number;         // longest run so far
}

export const KEY = 'tdan.crimes.v1';
export const empty = (): Progress => ({ solved: [], attempts: 0, correct: 0, streak: 0, best: 0 });

export function load(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Progress {
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (!saved || !Array.isArray(saved.solved)) return empty();
    const known = new Set(crimes.items.map((c) => c.id));
    return {
      solved: saved.solved.filter((id: unknown): id is string => typeof id === 'string' && known.has(id)),
      attempts: Number(saved.attempts) || 0,
      correct: Number(saved.correct) || 0,
      streak: Number(saved.streak) || 0,
      best: Number(saved.best) || 0,
    };
  } catch {
    return empty();
  }
}

export function save(progress: Progress, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* storage unavailable: progress lasts for this visit only */
  }
}

/** Record one answer and return the new progress. */
export function record(progress: Progress, crimeId: string, isCorrect: boolean): Progress {
  const streak = isCorrect ? progress.streak + 1 : 0;
  return {
    solved: isCorrect && !progress.solved.includes(crimeId) ? [...progress.solved, crimeId] : progress.solved,
    attempts: progress.attempts + 1,
    correct: progress.correct + (isCorrect ? 1 : 0),
    streak,
    best: Math.max(progress.best, streak),
  };
}

export const accuracy = (progress: Progress) => (progress.attempts ? (progress.correct / progress.attempts) * 100 : 0);

export const earned = (progress: Progress) => crimes.achievements.filter((a) => progress.solved.length >= a.solved);

export const currentTitle = (progress: Progress) => earned(progress).at(-1)?.title ?? 'Unranked';
