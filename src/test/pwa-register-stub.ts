// Stand-in for vite-plugin-pwa's virtual module, which only exists when the PWA
// plugin runs (it deliberately does not run under Vitest). No update is ever pending.
import type { useRegisterSW as RealUseRegisterSW } from 'virtual:pwa-register/react';

export const useRegisterSW: typeof RealUseRegisterSW = () => ({
  needRefresh: [false, () => {}],
  offlineReady: [false, () => {}],
  updateServiceWorker: () => Promise.resolve(),
});
