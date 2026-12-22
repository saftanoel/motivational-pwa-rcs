import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { MotionGlobalConfig } from 'framer-motion';
import { afterEach, vi } from 'vitest';
import { resetStorageForTests } from '../lib/storage';

// Animations finish instantly, so exits and delays never hold up assertions.
MotionGlobalConfig.skipAnimations = true;

// canvas-confetti needs a real canvas; tests only check that it was called.
vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

// jsdom has no matchMedia.
Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  resetStorageForTests();
});
