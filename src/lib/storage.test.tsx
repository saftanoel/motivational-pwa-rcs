import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StorageBanner } from '../components/StorageBanner';
import { STORAGE_MESSAGES } from '../components/storageMessages';
import type { CustomizationPreferences, RecoveryRecord, StorageMeta } from '../data/types';
import { isCustomizationPreferences, isJarHistory } from '../data/validate';
import { bootstrapLocalData, getStorageState, readJSON, resetStorageForTests, writeJSON } from './storage';

const NS = 'cozy:v1:';
const PREFS: CustomizationPreferences = {
  theme: 'cozy_night',
  spritePack: 'floral',
  backgroundDensity: 'low',
  reduceMotion: true,
};
const DEFAULT_PREFS: CustomizationPreferences = {
  theme: 'default_cozy',
  spritePack: 'cozy',
  backgroundDensity: 'normal',
  reduceMotion: false,
};

function quota(): DOMException {
  return new DOMException('The quota has been exceeded.', 'QuotaExceededError');
}

/** Every localStorage entry, sorted, for byte-for-byte comparisons. */
function snapshot(): [string, string][] {
  const out: [string, string][] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key !== null) out.push([key, localStorage.getItem(key) ?? '']);
  }
  return out.sort(([a], [b]) => a.localeCompare(b));
}

function recovery(key: string): RecoveryRecord {
  const raw = localStorage.getItem(`${NS}recovery:${key}`);
  if (raw === null) throw new Error(`no recovery copy for ${key}`);
  return JSON.parse(raw) as RecoveryRecord;
}

describe('storage', () => {
  it('reads back exactly what was written', () => {
    expect(writeJSON('prefs', PREFS)).toBe(true);
    expect(readJSON('prefs', DEFAULT_PREFS, isCustomizationPreferences)).toEqual(PREFS);
    expect(localStorage.getItem(`${NS}prefs`)).toBe(JSON.stringify(PREFS));
  });

  it('returns the fallback for a missing key without warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(readJSON('prefs', DEFAULT_PREFS, isCustomizationPreferences)).toBe(DEFAULT_PREFS);
    expect(warn).not.toHaveBeenCalled();
    expect(getStorageState()).toEqual({ status: 'ok', recovered: [] });
  });

  it.each([
    ['unparsable JSON', '{not json'],
    ['valid JSON of the wrong shape', '{"theme":"neon","spritePack":"cozy"}'],
  ])('preserves %s: fallback, one warning, recovery copy, original untouched, banner', (_label, raw) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}prefs`, raw);
    render(<StorageBanner />);

    act(() => {
      bootstrapLocalData(1_000);
    });
    expect(readJSON('prefs', DEFAULT_PREFS, isCustomizationPreferences)).toBe(DEFAULT_PREFS);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).not.toContain(raw); // warnings never echo stored values
    expect(recovery('prefs')).toEqual({ raw, detectedAt: 1_000 });
    expect(localStorage.getItem(`${NS}prefs`)).toBe(raw);
    expect(getStorageState().recovered).toEqual(['prefs']);
    expect(screen.getByRole('status')).toHaveTextContent(STORAGE_MESSAGES.recovered);
  });

  it('lets an ordinary write replace an unreadable value only after the copy exists', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}prefs`, '{broken');
    const order: string[] = [];
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      order.push(key);
      setItem.call(this, key, value);
    });

    // No bootstrap: the write itself must make the copy first.
    expect(writeJSON('prefs', PREFS)).toBe(true);

    const appKeys = order.filter((k) => !k.endsWith('__probe__'));
    expect(appKeys).toEqual([`${NS}recovery:prefs`, `${NS}prefs`]);
    expect(recovery('prefs').raw).toBe('{broken');
    expect(localStorage.getItem(`${NS}prefs`)).toBe(JSON.stringify(PREFS));
    expect(getStorageState().status).toBe('ok');
  });

  it('keeps the original and refuses writes when the recovery copy cannot be made', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}prefs`, '{broken');
    readJSON('jarHistory', { recentIds: [] }, isJarHistory); // opens the store (probe) normally
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key.startsWith(`${NS}recovery:`)) throw quota();
      setItem.call(this, key, value);
    });

    expect(writeJSON('prefs', PREFS)).toBe(false);
    expect(writeJSON('prefs', PREFS)).toBe(false);

    expect(localStorage.getItem(`${NS}prefs`)).toBe('{broken');
    expect(localStorage.getItem(`${NS}recovery:prefs`)).toBeNull();
    expect(getStorageState().status).toBe('degraded');
    // Other keys still work.
    expect(writeJSON('jarHistory', { recentIds: ['a'] })).toBe(true);
  });

  it('keeps the first copy and adds a timestamped one for a second, different corruption', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}prefs`, '{first');
    bootstrapLocalData(1_000);
    expect(recovery('prefs')).toEqual({ raw: '{first', detectedAt: 1_000 });

    // A later session finds a different unreadable value.
    resetStorageForTests();
    localStorage.setItem(`${NS}prefs`, '{second');
    bootstrapLocalData(2_000);

    expect(recovery('prefs')).toEqual({ raw: '{first', detectedAt: 1_000 });
    expect(recovery('prefs:2000')).toEqual({ raw: '{second', detectedAt: 2_000 });
    const meta = JSON.parse(localStorage.getItem(`${NS}meta`) ?? 'null') as StorageMeta;
    expect(meta.recoveryCopies?.prefs).toEqual([2_000]);
    expect(localStorage.getItem(`${NS}prefs`)).toBe('{second');

    // The same value seen again later is recognised; no third copy appears.
    resetStorageForTests();
    bootstrapLocalData(3_000);
    expect(localStorage.getItem(`${NS}recovery:prefs:3000`)).toBeNull();
  });

  it('fails closed on a timestamp collision and never overwrites either copy', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const other = JSON.stringify({ raw: '{someone else', detectedAt: 5_000 });
    localStorage.setItem(`${NS}recovery:prefs`, JSON.stringify({ raw: '{first', detectedAt: 1_000 }));
    localStorage.setItem(`${NS}recovery:prefs:5000`, other);
    localStorage.setItem(`${NS}prefs`, '{new value');

    bootstrapLocalData(5_000);
    expect(getStorageState().status).toBe('degraded');
    expect(localStorage.getItem(`${NS}prefs`)).toBe('{new value');

    // A write in the same millisecond meets the same collision and is refused.
    const clock = vi.spyOn(Date, 'now').mockReturnValue(5_000);
    expect(writeJSON('prefs', PREFS)).toBe(false);
    expect(localStorage.getItem(`${NS}prefs`)).toBe('{new value');
    expect(localStorage.getItem(`${NS}recovery:prefs:5000`)).toBe(other);
    expect(recovery('prefs')).toEqual({ raw: '{first', detectedAt: 1_000 });

    // A later millisecond has a free timestamped key: copy first, then write.
    clock.mockReturnValue(5_001);
    expect(writeJSON('prefs', PREFS)).toBe(true);
    expect(recovery('prefs:5001')).toEqual({ raw: '{new value', detectedAt: 5_001 });
    expect(localStorage.getItem(`${NS}recovery:prefs:5000`)).toBe(other);
    expect(localStorage.getItem(`${NS}prefs`)).toBe(JSON.stringify(PREFS));
  });

  it('returns false and degrades when a normal write hits QuotaExceededError', () => {
    render(<StorageBanner />);
    act(() => {
      bootstrapLocalData(1_000);
    });
    expect(screen.queryByRole('status')).toBeNull();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw quota();
    });

    let ok = true;
    act(() => {
      ok = writeJSON('prefs', PREFS);
    });

    expect(ok).toBe(false);
    expect(getStorageState().status).toBe('degraded');
    expect(screen.getByRole('status')).toHaveTextContent(STORAGE_MESSAGES.degraded);
  });

  it('falls back to memory when the localStorage getter throws SecurityError', () => {
    const getter = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied.', 'SecurityError');
    });
    try {
      bootstrapLocalData(1_000);
      expect(getStorageState().status).toBe('memory');
      expect(writeJSON('prefs', PREFS)).toBe(true); // kept in memory for the session
      expect(readJSON('prefs', DEFAULT_PREFS, isCustomizationPreferences)).toEqual(PREFS);
      expect(getStorageState().status).toBe('memory'); // memory is never turned into degraded
    } finally {
      getter.mockRestore();
    }
  });

  it('stays in memory mode even when a later write fails', () => {
    const getter = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied.', 'SecurityError');
    });
    try {
      bootstrapLocalData(1_000);
      // A value JSON cannot serialise makes writeJSON fail without touching storage.
      expect(writeJSON('prefs', { big: 1n })).toBe(false);
      expect(getStorageState().status).toBe('memory');
    } finally {
      getter.mockRestore();
    }
  });

  it('never rewrites corrupt meta whose recovery copy failed', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}meta`, '{corrupt meta');
    readJSON('jarHistory', { recentIds: [] }, isJarHistory); // opens the store normally
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key.startsWith(`${NS}recovery:`)) throw quota();
      setItem.call(this, key, value);
    });

    bootstrapLocalData(1_000);

    expect(localStorage.getItem(`${NS}meta`)).toBe('{corrupt meta');
    expect(localStorage.getItem(`${NS}recovery:meta`)).toBeNull();
    expect(getStorageState().status).toBe('degraded');
    expect(getStorageState().recovered).toEqual([]);
  });

  it('starts the next test from a clean state (reset hook)', () => {
    expect(getStorageState()).toEqual({ status: 'ok', recovered: [] });
  });

  it('is idempotent: a second bootstrap changes no byte, and the probe key is gone', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}prefs`, '{broken');
    localStorage.setItem(`${NS}futureLetters`, '[{"id":"x"}]');
    bootstrapLocalData(1_000);
    const first = snapshot();

    resetStorageForTests();
    bootstrapLocalData(9_999);
    expect(snapshot()).toEqual(first);
    expect(first.some(([k]) => k.includes('__probe__'))).toBe(false);
    expect(first.map(([k]) => k)).toEqual([
      `${NS}futureLetters`,
      `${NS}meta`,
      `${NS}prefs`,
      `${NS}recovery:futureLetters`,
      `${NS}recovery:prefs`,
    ]);
  });

  it('preserves corrupt meta, then rewrites it, and leaves unknown keys alone', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(`${NS}meta`, '{"seedVersion":"one"}');
    localStorage.setItem('unrelated-app:key', 'keep me');
    localStorage.setItem(`${NS}somethingElse`, '{not ours');

    bootstrapLocalData(1_000);

    expect(recovery('meta')).toEqual({ raw: '{"seedVersion":"one"}', detectedAt: 1_000 });
    expect(JSON.parse(localStorage.getItem(`${NS}meta`) ?? 'null')).toEqual({ seedVersion: 1 });
    expect(localStorage.getItem('unrelated-app:key')).toBe('keep me');
    expect(localStorage.getItem(`${NS}somethingElse`)).toBe('{not ours');
    expect(localStorage.getItem(`${NS}recovery:somethingElse`)).toBeNull();
  });
});
