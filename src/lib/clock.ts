/** Current time in epoch milliseconds. For event handlers and bootstrap, never during render. */
export function nowMs(): number {
  return Date.now();
}
