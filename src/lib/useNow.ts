import { useEffect, useState } from 'react';
import { nowMs } from './clock';

/**
 * The current time in epoch milliseconds, refreshed every `intervalMs` while the
 * component is mounted (so a letter unlocks while its screen is open).
 *
 * The clock is read in two places: once by the lazy state initializer, which
 * React calls during the component's first render (twice under StrictMode in
 * development), and afterwards only in the interval callback. Re-renders reuse
 * the stored value and do not read the clock. The lazy initializer is the
 * pattern React allows for one-time initial values; it is not a claim that the
 * first render never touches the clock.
 */
export function useNow(intervalMs: number = 30_000): number {
  const [now, setNow] = useState<number>(nowMs);
  useEffect(() => {
    const id: ReturnType<typeof setInterval> = setInterval(() => {
      setNow(nowMs());
    }, intervalMs);
    return () => {
      clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}
