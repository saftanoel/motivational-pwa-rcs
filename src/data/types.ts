// Domain and local-storage record types. Every timestamp is a number of
// milliseconds since the Unix epoch. No type carries an account identity.

export interface OpenWhenCategory {
  id: string;
  label: string;
  /** Full literal public path, starting with /assets/. */
  icon: string;
  sortOrder: number;
}

export interface OpenWhenMessage {
  id: string;
  categoryId: string;
  title: string;
  content: string;
}

export type JarMessageCategory =
  | 'care'
  | 'motivation'
  | 'kindness'
  | 'funny'
  | 'study';

export interface JarMessage {
  id: string;
  category: JarMessageCategory;
  text: string;
}

export interface FutureLetter {
  id: string;
  title: string;
  content: string;
  unlockAt: number;
  createdAt: number;
  origin: 'seed' | 'local';
}

// Preferences: the options the existing theme and settings UI already supports.
export type ThemeId =
  | 'default_cozy'
  | 'cherry_blossom'
  | 'lavender_dreams'
  | 'cocoa_warm'
  | 'cozy_night';

export type SpritePack = 'cozy' | 'floral' | 'cherries';

export type BackgroundDensity = 'low' | 'normal' | 'high';

export interface CustomizationPreferences {
  theme: ThemeId;
  spritePack: SpritePack;
  backgroundDensity: BackgroundDensity;
  reduceMotion: boolean;
}

// Local-storage records (logical keys under the cozy:v1: namespace).
export type StorageKey =
  | 'meta'
  | 'prefs'
  | 'jarHistory'
  | 'openWhenReads'
  | 'futureLetters'
  | 'futureLetterOpens';

export interface StorageMeta {
  seedVersion: number;
  /**
   * Timestamps of the timestamped recovery copies (cozy:v1:recovery:<key>:<t>)
   * written for each key, so that later runs can find them without enumerating
   * storage.
   */
  recoveryCopies?: Partial<Record<StorageKey, number[]>>;
}

/** Message IDs recently drawn from the jar, oldest first. */
export interface JarHistory {
  recentIds: string[];
}

/** Open When message ID -> first read time. */
export type OpenWhenReads = Record<string, number>;

/** Future letter ID -> first open time. */
export type FutureLetterOpens = Record<string, number>;

/** A preserved copy of an unreadable stored value. */
export interface RecoveryRecord {
  raw: string;
  detectedAt: number;
}
