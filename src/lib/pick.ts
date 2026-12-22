// Pure selection helpers. Pass a stub rng for deterministic tests. Inputs are never mutated.

/** Returns a number in [0, 1), like Math.random. */
export type Rng = () => number;

export function pickRandom<T>(items: readonly T[], rng: Rng = Math.random): T | null {
  if (items.length === 0) return null;
  // Clamp, so a stub returning 1 or a negative number still yields a valid index.
  const index = Math.min(items.length - 1, Math.max(0, Math.floor(rng() * items.length)));
  return items[index] ?? null;
}

/** Prefers messages without a read record; once all are read, any message is eligible. */
export function pickOpenWhen<T extends { id: string }>(
  messages: readonly T[],
  reads: Readonly<Record<string, number>>,
  rng: Rng = Math.random,
): T | null {
  const unread = messages.filter((m) => !Object.hasOwn(reads, m.id));
  return pickRandom(unread.length > 0 ? unread : messages, rng);
}

/** Recent-history window: 1 for 10 or fewer messages, otherwise min(20, floor(n / 2)). */
export function jarWindowSize(n: number): number {
  return n <= 10 ? 1 : Math.min(20, Math.floor(n / 2));
}

/**
 * Draws a jar message, avoiding the most recent ones. If every message is recent,
 * the history resets and all are eligible. Returns null for an empty pool.
 */
export function pickJarMessage<T extends { id: string }>(
  all: readonly T[],
  recentIds: readonly string[],
  rng: Rng = Math.random,
): { chosen: T; nextRecentIds: string[] } | null {
  if (all.length === 0) return null;
  const windowSize = jarWindowSize(all.length);
  let history = recentIds.slice(-windowSize);
  const recent = new Set(history);
  let eligible = all.filter((m) => !recent.has(m.id));
  if (eligible.length === 0) {
    history = [];
    eligible = [...all];
  }
  const chosen = pickRandom(eligible, rng);
  if (chosen === null) return null;
  return { chosen, nextRecentIds: [...history, chosen.id].slice(-windowSize) };
}
