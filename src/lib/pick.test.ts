import { describe, expect, it } from 'vitest';
import { jarWindowSize, pickJarMessage, pickOpenWhen, pickRandom, type Rng } from './pick';

const msgs = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `m${i}` }));
const fixed = (value: number): Rng => () => value;

describe('pickRandom', () => {
  it('returns null for an empty list and clamps out-of-range rng values', () => {
    expect(pickRandom([], fixed(0.5))).toBeNull();
    expect(pickRandom(['a', 'b'], fixed(1))).toBe('b');
    expect(pickRandom(['a', 'b'], fixed(-1))).toBe('a');
  });

  it('is deterministic with a stubbed rng', () => {
    expect(pickRandom(['a', 'b', 'c'], fixed(0.5))).toBe('b');
    expect(pickRandom(['a', 'b', 'c'], fixed(0.99))).toBe('c');
  });
});

describe('pickOpenWhen', () => {
  const two = msgs(2);

  it('prefers unread messages', () => {
    for (const r of [0, 0.5, 0.99]) {
      expect(pickOpenWhen(two, { m0: 1 }, fixed(r))?.id).toBe('m1');
    }
  });

  it('allows any message once all are read', () => {
    const reads = { m0: 1, m1: 2 };
    expect(pickOpenWhen(two, reads, fixed(0))?.id).toBe('m0');
    expect(pickOpenWhen(two, reads, fixed(0.99))?.id).toBe('m1');
  });

  it('ignores inherited keys and returns null for an empty category', () => {
    const reads = Object.create({ m0: 1 }) as Record<string, number>;
    expect(pickOpenWhen(two, reads, fixed(0))?.id).toBe('m0');
    expect(pickOpenWhen([], {}, fixed(0))).toBeNull();
  });
});

describe('jar selection', () => {
  it('uses a window of 1 for n = 6 and 15 for n = 30', () => {
    expect(jarWindowSize(6)).toBe(1);
    expect(jarWindowSize(30)).toBe(15);
    expect(jarWindowSize(10)).toBe(1);
    expect(jarWindowSize(100)).toBe(20);
  });

  it('never repeats immediately with a small pool (n = 6)', () => {
    const all = msgs(6);
    let recent: string[] = [];
    let previous: string | null = null;
    for (let i = 0; i < 50; i++) {
      const result = pickJarMessage(all, recent, fixed((i * 0.37) % 1));
      expect(result).not.toBeNull();
      if (result === null) return;
      expect(result.chosen.id).not.toBe(previous);
      expect(result.nextRecentIds).toHaveLength(1);
      previous = result.chosen.id;
      recent = result.nextRecentIds;
    }
  });

  it('avoids the last 15 with n = 30 and keeps the history at the window size', () => {
    const all = msgs(30);
    const recent = Array.from({ length: 15 }, (_, i) => `m${i}`);
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const result = pickJarMessage(all, recent, fixed(r));
      expect(Number(result?.chosen.id.slice(1))).toBeGreaterThanOrEqual(15);
      expect(result?.nextRecentIds).toHaveLength(15);
      expect(result?.nextRecentIds.at(-1)).toBe(result?.chosen.id);
    }
  });

  it('resets the history when every message is recent', () => {
    const all = msgs(1);
    const result = pickJarMessage(all, ['m0'], fixed(0));
    expect(result?.chosen.id).toBe('m0');
    expect(result?.nextRecentIds).toEqual(['m0']);
  });

  it('returns null for an empty pool and never mutates its inputs', () => {
    expect(pickJarMessage([], ['x'], fixed(0))).toBeNull();
    const all = Object.freeze(msgs(3));
    const recent = Object.freeze(['m0']);
    expect(() => pickJarMessage(all, recent, fixed(0))).not.toThrow();
  });

  it('is deterministic with a stubbed rng', () => {
    const all = msgs(6);
    expect(pickJarMessage(all, ['m0'], fixed(0))?.chosen.id).toBe('m1');
    expect(pickJarMessage(all, ['m0'], fixed(0.99))?.chosen.id).toBe('m5');
  });
});
