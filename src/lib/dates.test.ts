import { describe, expect, it } from 'vitest';
import { dateInputToLocalMidnight, isUnlocked } from './dates';

describe('dateInputToLocalMidnight', () => {
  it('accepts only exact YYYY-MM-DD strings', () => {
    for (const bad of ['', '2027-1-05', '2027/01/05', '05-01-2027', '2027-01-05T00:00', ' 2027-01-05', '0099-01-01']) {
      expect(dateInputToLocalMidnight(bad)).toBeNull();
    }
  });

  it('rejects dates that would roll over', () => {
    expect(dateInputToLocalMidnight('2027-02-30')).toBeNull();
    expect(dateInputToLocalMidnight('2027-02-29')).toBeNull();
    expect(dateInputToLocalMidnight('2027-13-01')).toBeNull();
    expect(dateInputToLocalMidnight('2027-04-31')).toBeNull();
    expect(dateInputToLocalMidnight('2028-02-29')).not.toBeNull();
  });

  it('returns local midnight', () => {
    const ms = dateInputToLocalMidnight('2027-03-15');
    expect(ms).toBe(new Date(2027, 2, 15).getTime());
    const d = new Date(ms ?? Number.NaN);
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2027, 2, 15]);
  });

  it('matches the engine on a day whose midnight does not exist (America/Santiago, 2026-09-06)', () => {
    // Meaningful under TZ=America/Santiago (npm run test:tz); a plain identity elsewhere.
    const ms = dateInputToLocalMidnight('2026-09-06');
    expect(ms).toBe(new Date(2026, 8, 6).getTime());
    expect(ms).not.toBeNull();
    if (ms === null) return;
    expect(isUnlocked({ unlockAt: ms }, ms - 1)).toBe(false);
    expect(isUnlocked({ unlockAt: ms }, ms)).toBe(true);
    if (Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Santiago') {
      // 00:00 is skipped there that day; the engine moves forward to 01:00 on the same date.
      const d = new Date(ms);
      expect([d.getDate(), d.getHours()]).toEqual([6, 1]);
    }
  });
});

describe('isUnlocked', () => {
  it('is locked at unlockAt - 1 and unlocked at unlockAt', () => {
    const unlockAt = Date.parse('2030-06-01T00:00:00Z');
    expect(isUnlocked({ unlockAt }, unlockAt - 1)).toBe(false);
    expect(isUnlocked({ unlockAt }, unlockAt)).toBe(true);
    expect(isUnlocked({ unlockAt }, unlockAt + 1)).toBe(true);
  });
});
