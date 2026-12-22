import type { FutureLetter } from '../data/types';

/** A letter is unlocked exactly when now >= unlockAt. */
export function isUnlocked(letter: Pick<FutureLetter, 'unlockAt'>, now: number): boolean {
  return now >= letter.unlockAt;
}

const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/**
 * Converts an exact YYYY-MM-DD string to local midnight in epoch milliseconds.
 * Returns null for any other format and for dates that would roll over
 * (for example 2027-02-30). The calendar check is plain arithmetic, so the
 * string is never parsed as UTC. Where local midnight does not exist (a DST
 * jump at 00:00), the result is whatever the JS engine gives for
 * new Date(y, m - 1, d).
 */
export function dateInputToLocalMidnight(s: string): number | null {
  const match = DATE_INPUT.exec(s);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  // Years below 100 would be mapped to 19xx by the Date constructor.
  if (year < 100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return new Date(year, month - 1, day).getTime();
}
