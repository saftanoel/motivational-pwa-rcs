import type { CSSProperties } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Offers a waiting service-worker update (registerType 'prompt'). The new
 * version takes over only after the user confirms (SKIP_WAITING).
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="fixed top-4 left-4 right-4 z-50">
      <div className="game-panel p-4 flex items-center justify-between text-theme-text shadow-xl">
        <span className="font-pixel text-[11px]">Versiune nouă disponibilă!</span>
        <button
          type="button"
          className="game-button px-3 py-1 font-pixel text-[10px] text-white"
          style={{ '--inner-bg': 'var(--accent-primary)' } as CSSProperties}
          onClick={() => {
            void updateServiceWorker(true);
          }}
        >
          <span className="relative z-10">Actualizează</span>
        </button>
      </div>
    </div>
  );
}
