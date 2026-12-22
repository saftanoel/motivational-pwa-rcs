// Local persistence: plain typed functions over localStorage, no repository layer.
//
// Safeguards:
// - Only the six known keys under cozy:v1:, their specific recovery keys and the
//   probe key are ever touched. Storage is never enumerated or cleared.
// - An unreadable stored value is never deleted. It is copied to a recovery key
//   first, and only after that copy exists may an ordinary write replace it.
// - An existing recovery copy is never overwritten.
// - Warnings name the key only, never the stored value.
import { SEED_VERSION } from '../data/seed';
import type { RecoveryRecord, StorageKey, StorageMeta } from '../data/types';
import {
  isCustomizationPreferences,
  isFutureLetterOpens,
  isJarHistory,
  isLocalFutureLetters,
  isOpenWhenReads,
  isRecoveryRecord,
  isStorageMeta,
} from '../data/validate';
import { nowMs } from './clock';

export type StorageStatus = 'ok' | 'memory' | 'degraded';

export interface StorageState {
  /** ok: localStorage works. memory: unavailable at startup, an in-memory Map is used.
   *  degraded: a later operation failed. */
  readonly status: StorageStatus;
  /** Keys whose unreadable values were preserved in a recovery copy. */
  readonly recovered: readonly StorageKey[];
}

export const STORAGE_NAMESPACE = 'cozy:v1:';

/** The only application keys this module manages, in bootstrap order (meta first). */
export const STORAGE_KEYS: readonly StorageKey[] = [
  'meta',
  'prefs',
  'jarHistory',
  'openWhenReads',
  'futureLetters',
  'futureLetterOpens',
];

const PROBE_KEY = `${STORAGE_NAMESPACE}__probe__`;

const VALIDATORS: Record<StorageKey, (v: unknown) => boolean> = {
  meta: isStorageMeta,
  prefs: isCustomizationPreferences,
  jarHistory: isJarHistory,
  openWhenReads: isOpenWhenReads,
  futureLetters: isLocalFutureLetters,
  futureLetterOpens: isFutureLetterOpens,
};

interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const INITIAL_STATE: StorageState = Object.freeze({ status: 'ok', recovered: Object.freeze([]) });

// ---- module state (all of it is reset by resetStorageForTests) ----
let store: KeyValueStore | null = null;
let state: StorageState = INITIAL_STATE;
const listeners = new Set<() => void>();
const warned = new Set<StorageKey>();
/** The raw value of each key that is known to have a recovery copy. */
const preserved = new Map<StorageKey, string>();

// ---- state and notifications ----
function setState(next: StorageState): void {
  if (next.status === state.status && next.recovered === state.recovered) return;
  state = Object.freeze(next);
  for (const listener of [...listeners]) listener();
}

function markDegraded(): void {
  if (state.status === 'ok') setState({ ...state, status: 'degraded' });
}

function addRecovered(key: StorageKey): void {
  if (state.recovered.includes(key)) return;
  setState({ ...state, recovered: Object.freeze([...state.recovered, key]) });
}

function warnOnce(key: StorageKey, message: string): void {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`[storage] "${key}": ${message}`);
}

// ---- backend ----
function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

/** Returns localStorage if a probe write and removal both succeed, otherwise null. */
function openLocalStorage(): KeyValueStore | null {
  let ls: Storage | undefined;
  try {
    ls = globalThis.localStorage; // the getter itself may throw (SecurityError)
  } catch {
    return null;
  }
  if (!ls) return null;
  try {
    ls.setItem(PROBE_KEY, '1');
    ls.removeItem(PROBE_KEY);
    return ls;
  } catch {
    try {
      ls.removeItem(PROBE_KEY);
    } catch {
      return null;
    }
    return null;
  }
}

function ensureStore(): KeyValueStore {
  if (store) return store;
  const ls = openLocalStorage();
  if (ls) {
    store = ls;
  } else {
    store = memoryStore();
    setState({ ...state, status: 'memory' });
  }
  return store;
}

// ---- helpers ----
function fullKey(key: StorageKey): string {
  return STORAGE_NAMESPACE + key;
}

function recoveryKey(key: StorageKey, stamp?: number): string {
  const base = `${STORAGE_NAMESPACE}recovery:${key}`;
  return stamp === undefined ? base : `${base}:${stamp}`;
}

/** { raw } on success (raw is null when the key is absent), or null if the read threw. */
function tryGet(kv: KeyValueStore, key: string): { raw: string | null } | null {
  try {
    return { raw: kv.getItem(key) };
  } catch {
    return null;
  }
}

function trySet(kv: KeyValueStore, key: string, value: string): boolean {
  try {
    kv.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function parse(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false };
  }
}

function isReadable(key: StorageKey, raw: string): boolean {
  const parsed = parse(raw);
  return parsed.ok && VALIDATORS[key](parsed.value);
}

function holdsRaw(recordRaw: string, raw: string): boolean {
  const parsed = parse(recordRaw);
  return parsed.ok && isRecoveryRecord(parsed.value) && parsed.value.raw === raw;
}

function readMeta(kv: KeyValueStore): StorageMeta | null {
  const got = tryGet(kv, fullKey('meta'));
  if (!got || got.raw === null) return null;
  const parsed = parse(got.raw);
  return parsed.ok && isStorageMeta(parsed.value) ? parsed.value : null;
}

function writeInitialMeta(kv: KeyValueStore): void {
  const meta: StorageMeta = { seedVersion: SEED_VERSION };
  if (!trySet(kv, fullKey('meta'), JSON.stringify(meta))) markDegraded();
}

/** Records a timestamped recovery copy in meta, so later runs find it without enumerating. */
function recordStamp(kv: KeyValueStore, key: StorageKey, stamp: number): void {
  if (key === 'meta') return; // meta is rewritten right after it is preserved
  const meta = readMeta(kv);
  if (!meta) return; // meta is missing or itself unreadable: nothing safe to update
  const stamps = meta.recoveryCopies?.[key] ?? [];
  if (stamps.includes(stamp)) return;
  const next: StorageMeta = {
    ...meta,
    recoveryCopies: { ...meta.recoveryCopies, [key]: [...stamps, stamp] },
  };
  if (!trySet(kv, fullKey('meta'), JSON.stringify(next))) markDegraded();
}

/**
 * Makes sure `raw` (the current, unreadable value of `key`) has a recovery copy.
 * Returns ok:false if no copy could be guaranteed; `stamp` is set when the copy
 * lives at a timestamped key.
 */
function preserve(
  kv: KeyValueStore,
  key: StorageKey,
  raw: string,
  now: number,
): { ok: boolean; stamp?: number } {
  const record = JSON.stringify({ raw, detectedAt: now } satisfies RecoveryRecord);

  const primary = tryGet(kv, recoveryKey(key));
  if (!primary) return { ok: false };
  if (primary.raw === null) return { ok: trySet(kv, recoveryKey(key), record) };
  if (holdsRaw(primary.raw, raw)) return { ok: true };

  // The primary copy holds something else: keep it, and look for an earlier
  // timestamped copy of this exact value before writing a new one.
  for (const stamp of readMeta(kv)?.recoveryCopies?.[key] ?? []) {
    const earlier = tryGet(kv, recoveryKey(key, stamp));
    if (earlier && earlier.raw !== null && holdsRaw(earlier.raw, raw)) return { ok: true };
  }

  const secondary = tryGet(kv, recoveryKey(key, now));
  if (!secondary) return { ok: false };
  if (secondary.raw !== null) {
    // Unexpected collision: never overwrite it. Fail closed unless it is this same value.
    return holdsRaw(secondary.raw, raw) ? { ok: true, stamp: now } : { ok: false };
  }
  return trySet(kv, recoveryKey(key, now), record) ? { ok: true, stamp: now } : { ok: false };
}

/** Preserves an unreadable value. On failure the key stays protected and status degrades. */
function protect(kv: KeyValueStore, key: StorageKey, raw: string, now: number): boolean {
  if (preserved.get(key) === raw) return true;
  const result = preserve(kv, key, raw, now);
  if (!result.ok) {
    markDegraded();
    warnOnce(key, 'unreadable stored value could not be copied; it is kept and writes to this key are refused.');
    return false;
  }
  preserved.set(key, raw);
  addRecovered(key);
  warnOnce(key, 'unreadable stored value was kept and copied to a recovery key.');
  if (result.stamp !== undefined) recordStamp(kv, key, result.stamp);
  return true;
}

// ---- public API ----

/**
 * Reads a JSON value. A missing key returns `fallback` silently. An unparsable or
 * invalid value returns `fallback`, warns once per key per session, and is left
 * exactly as it is.
 */
export function readJSON<T>(key: StorageKey, fallback: T, isValid: (v: unknown) => v is T): T {
  const kv = ensureStore();
  const got = tryGet(kv, fullKey(key));
  if (!got) {
    markDegraded();
    warnOnce(key, 'stored value could not be read; the default is used.');
    return fallback;
  }
  if (got.raw === null) return fallback;
  const parsed = parse(got.raw);
  if (parsed.ok && isValid(parsed.value)) return parsed.value;
  warnOnce(key, 'stored value is unreadable; the default is used and the stored value is left unchanged.');
  return fallback;
}

/**
 * Writes a JSON value. Never throws: returns true on success, false on failure
 * (and the status becomes 'degraded'). Refuses to replace an unreadable value
 * until a recovery copy of it exists.
 */
export function writeJSON<T>(key: StorageKey, value: T): boolean {
  const kv = ensureStore();
  let serialized: string | undefined;
  try {
    serialized = JSON.stringify(value);
  } catch {
    serialized = undefined;
  }
  if (typeof serialized !== 'string') {
    markDegraded();
    return false;
  }
  const current = tryGet(kv, fullKey(key));
  if (!current) {
    markDegraded();
    return false;
  }
  if (current.raw !== null && !isReadable(key, current.raw) && !protect(kv, key, current.raw, nowMs())) {
    return false;
  }
  if (!trySet(kv, fullKey(key), serialized)) {
    markDegraded();
    return false;
  }
  return true;
}

export function getStorageState(): StorageState {
  return state;
}

/** For useSyncExternalStore(subscribeStorageState, getStorageState). */
export function subscribeStorageState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Runs synchronously before React renders. Probes storage, writes meta if it is
 * absent, and preserves every present-but-unreadable known key. Running it again
 * leaves storage byte-identical.
 */
export function bootstrapLocalData(now: number): void {
  const kv = ensureStore();
  for (const key of STORAGE_KEYS) {
    const got = tryGet(kv, fullKey(key));
    if (!got) {
      markDegraded();
      continue;
    }
    if (got.raw === null) {
      if (key === 'meta') writeInitialMeta(kv);
      continue;
    }
    if (isReadable(key, got.raw)) continue;
    const kept = protect(kv, key, got.raw, now);
    if (kept && key === 'meta') writeInitialMeta(kv);
  }
}

/** Resets every piece of module state: backend, status, listeners and warnings. */
export function resetStorageForTests(): void {
  store = null;
  state = INITIAL_STATE;
  listeners.clear();
  warned.clear();
  preserved.clear();
}
