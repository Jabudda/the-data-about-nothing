/** Chart Crimes progress tracking and persistence. */
import { describe, expect, it } from 'vitest';
import { crimes } from '../src/data/registry';
import { KEY, accuracy, currentTitle, earned, empty, load, record, save } from '../src/quiz/progress';

const memory = () => {
  const store = new Map<string, string>();
  return { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), store };
};
const ids = crimes.items.map((c) => c.id);

describe('recording answers', () => {
  it('counts attempts, correct answers and streaks', () => {
    let p = empty();
    p = record(p, ids[0], true);
    p = record(p, ids[1], true);
    p = record(p, ids[2], false);
    p = record(p, ids[2], true);
    expect(p.solved).toEqual([ids[0], ids[1], ids[2]]);
    expect(p.attempts).toBe(4);
    expect(p.correct).toBe(3);
    expect(p.streak).toBe(1);
    expect(p.best).toBe(2);
    expect(accuracy(p)).toBe(75);
  });
  it('does not count the same case as solved twice', () => {
    let p = record(empty(), ids[0], true);
    p = record(p, ids[0], true);
    expect(p.solved).toHaveLength(1);
    expect(p.attempts).toBe(2);
  });
  it('awards titles at 1, 4, 7, 10 and 13 solved', () => {
    let p = empty();
    expect(currentTitle(p)).toBe('Unranked');
    const titles: string[] = [];
    for (const id of ids) {
      p = record(p, id, true);
      titles.push(currentTitle(p));
    }
    expect(titles[0]).toBe('Junior Chart Detective');
    expect(titles[3]).toBe('Certified Axis Inspector');
    expect(titles[6]).toBe('Percentage Police');
    expect(titles[9]).toBe('Master of Misleading Metrics');
    expect(titles[12]).toBe('Senior Analyst About Nothing');
    expect(earned(p)).toHaveLength(5);
  });
});

describe('persistence in the browser', () => {
  it('saves and reloads progress', () => {
    const storage = memory();
    const p = record(record(empty(), ids[0], true), ids[1], false);
    save(p, storage);
    expect(storage.store.has(KEY)).toBe(true);
    expect(load(storage)).toEqual(p);
  });
  it('starts fresh when storage is empty or corrupted', () => {
    expect(load(memory())).toEqual(empty());
    const broken = memory();
    broken.setItem(KEY, '{not json');
    expect(load(broken)).toEqual(empty());
  });
  it('drops case IDs that no longer exist', () => {
    const storage = memory();
    storage.setItem(KEY, JSON.stringify({ solved: [ids[0], 'retired-case'], attempts: 2, correct: 2, streak: 2, best: 2 }));
    expect(load(storage).solved).toEqual([ids[0]]);
  });
  it('stores nothing but counts and case IDs', () => {
    const storage = memory();
    save(record(empty(), ids[0], true), storage);
    expect(Object.keys(JSON.parse(storage.store.get(KEY)!)).sort()).toEqual(['attempts', 'best', 'correct', 'solved', 'streak']);
  });
});
