import { describe, expect, it } from 'vitest';
import {
  SEED_FUTURE_LETTERS,
  SEED_JAR_MESSAGES,
  SEED_OPEN_WHEN_CATEGORIES,
  SEED_OPEN_WHEN_MESSAGES,
} from './seed';
import { isFutureLetter } from './validate';

describe('seed data', () => {
  it('has unique IDs across every collection', () => {
    const ids = [
      ...SEED_OPEN_WHEN_CATEGORIES,
      ...SEED_OPEN_WHEN_MESSAGES,
      ...SEED_JAR_MESSAGES,
      ...SEED_FUTURE_LETTERS,
    ].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every Open When category at least 2 messages, and every categoryId resolves', () => {
    const categoryIds = new Set(SEED_OPEN_WHEN_CATEGORIES.map((c) => c.id));
    for (const m of SEED_OPEN_WHEN_MESSAGES) expect(categoryIds.has(m.categoryId)).toBe(true);
    for (const c of SEED_OPEN_WHEN_CATEGORIES) {
      expect(SEED_OPEN_WHEN_MESSAGES.filter((m) => m.categoryId === c.id).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('has at least 3 study messages', () => {
    expect(SEED_JAR_MESSAGES.filter((m) => m.category === 'study').length).toBeGreaterThanOrEqual(3);
  });

  it('gives every seed letter all FutureLetter fields, with origin seed', () => {
    for (const letter of SEED_FUTURE_LETTERS) {
      expect(isFutureLetter(letter)).toBe(true);
      expect(Object.keys(letter).sort()).toEqual(['content', 'createdAt', 'id', 'origin', 'title', 'unlockAt']);
      expect(letter.origin).toBe('seed');
    }
  });

  it('uses numeric timestamps equal to their documented ISO values', () => {
    const byId = Object.fromEntries(SEED_FUTURE_LETTERS.map((l) => [l.id, l]));
    expect(byId['seed-fl-welcome']?.createdAt).toBe(Date.parse('2025-01-01T00:00:00Z'));
    expect(byId['seed-fl-welcome']?.unlockAt).toBe(Date.parse('2025-01-01T12:00:00Z'));
    expect(byId['seed-fl-later']?.createdAt).toBe(Date.parse('2025-01-01T00:01:00Z'));
    expect(byId['seed-fl-later']?.unlockAt).toBe(Date.parse('2099-01-01T12:00:00Z'));
  });

  it('uses literal icon paths under /assets/', () => {
    for (const c of SEED_OPEN_WHEN_CATEGORIES) expect(c.icon.startsWith('/assets/')).toBe(true);
  });
});
