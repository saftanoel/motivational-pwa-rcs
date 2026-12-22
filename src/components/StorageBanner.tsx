import { useSyncExternalStore } from 'react';
import { getStorageState, subscribeStorageState } from '../lib/storage';
import { STORAGE_MESSAGES } from './storageMessages';

/** Shows the local-storage status; renders nothing while storage works normally. */
export function StorageBanner() {
  const { status, recovered } = useSyncExternalStore(subscribeStorageState, getStorageState);
  const messages: string[] = [];
  if (status === 'memory') messages.push(STORAGE_MESSAGES.memory);
  if (status === 'degraded') messages.push(STORAGE_MESSAGES.degraded);
  if (recovered.length > 0) messages.push(STORAGE_MESSAGES.recovered);
  if (messages.length === 0) return null;

  return (
    <div
      role="status"
      className="fixed top-[max(env(safe-area-inset-top),8px)] left-3 right-3 z-60 game-panel px-4 py-3"
    >
      {messages.map((m) => (
        <p key={m} className="font-pixel text-[10px] text-theme-text leading-relaxed text-center">
          {m}
        </p>
      ))}
    </div>
  );
}
