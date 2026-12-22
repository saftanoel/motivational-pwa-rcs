// Type guards for values read back from local storage. Unknown extra fields are
// ignored; every required field must be present with the right type.
import type {
  BackgroundDensity,
  CustomizationPreferences,
  FutureLetter,
  FutureLetterOpens,
  JarHistory,
  OpenWhenReads,
  RecoveryRecord,
  SpritePack,
  StorageKey,
  StorageMeta,
  ThemeId,
} from './types';

// Record<Union, true> makes the compiler reject a missing or extra option.
const THEME_IDS: Record<ThemeId, true> = {
  default_cozy: true,
  cherry_blossom: true,
  lavender_dreams: true,
  cocoa_warm: true,
  cozy_night: true,
};
const SPRITE_PACKS: Record<SpritePack, true> = { cozy: true, floral: true, cherries: true };
const DENSITIES: Record<BackgroundDensity, true> = { low: true, normal: true, high: true };
const STORAGE_KEY_SET: Record<StorageKey, true> = {
  meta: true,
  prefs: true,
  jarHistory: true,
  openWhenReads: true,
  futureLetters: true,
  futureLetterOpens: true,
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isOption<T extends string>(options: Record<T, true>, v: unknown): v is T {
  return typeof v === 'string' && Object.hasOwn(options, v);
}

function isTimestampMap(v: unknown): v is Record<string, number> {
  return isRecord(v) && Object.values(v).every(isFiniteNumber);
}

export function isCustomizationPreferences(v: unknown): v is CustomizationPreferences {
  return (
    isRecord(v) &&
    isOption(THEME_IDS, v.theme) &&
    isOption(SPRITE_PACKS, v.spritePack) &&
    isOption(DENSITIES, v.backgroundDensity) &&
    typeof v.reduceMotion === 'boolean'
  );
}

export function isJarHistory(v: unknown): v is JarHistory {
  return (
    isRecord(v) &&
    Array.isArray(v.recentIds) &&
    v.recentIds.every((id) => typeof id === 'string')
  );
}

export function isOpenWhenReads(v: unknown): v is OpenWhenReads {
  return isTimestampMap(v);
}

export function isFutureLetterOpens(v: unknown): v is FutureLetterOpens {
  return isTimestampMap(v);
}

export function isFutureLetter(v: unknown): v is FutureLetter {
  return (
    isRecord(v) &&
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.content === 'string' &&
    isFiniteNumber(v.unlockAt) &&
    isFiniteNumber(v.createdAt) &&
    (v.origin === 'seed' || v.origin === 'local')
  );
}

/** The futureLetters key holds only letters written on this device. */
export function isLocalFutureLetters(v: unknown): v is FutureLetter[] {
  return Array.isArray(v) && v.every((l) => isFutureLetter(l) && l.origin === 'local');
}

export function isStorageMeta(v: unknown): v is StorageMeta {
  if (!isRecord(v)) return false;
  if (!Number.isInteger(v.seedVersion) || (v.seedVersion as number) < 1) return false;
  if (v.recoveryCopies === undefined) return true;
  const copies = v.recoveryCopies;
  return (
    isRecord(copies) &&
    Object.entries(copies).every(
      ([key, stamps]) =>
        isOption(STORAGE_KEY_SET, key) && Array.isArray(stamps) && stamps.every(isFiniteNumber),
    )
  );
}

export function isRecoveryRecord(v: unknown): v is RecoveryRecord {
  return isRecord(v) && typeof v.raw === 'string' && isFiniteNumber(v.detectedAt);
}
