/**
 * A random local ID with no account or user identifier in it.
 * Uses crypto.randomUUID() where available (secure contexts). Otherwise, for
 * example on the plain-HTTP LAN dev server, 16 bytes from crypto.getRandomValues()
 * as hex. Never Math.random().
 */
export function newLocalId(): string {
  const c = globalThis.crypto;
  if (typeof c.randomUUID === 'function') {
    return `local-${c.randomUUID()}`;
  }
  const bytes = c.getRandomValues(new Uint8Array(16));
  return `local-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
