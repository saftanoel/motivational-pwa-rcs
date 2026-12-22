import { useState } from 'react';

interface NavigatorWithStandalone extends Navigator {
  /** Non-standard; Safari on iOS sets it to true when launched from the Home Screen. */
  standalone?: boolean;
}

function detectIOS(): boolean {
  return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
}

function detectStandalone(): boolean {
  const nav: NavigatorWithStandalone = window.navigator;
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

export function useIOSInstallPrompt() {
  // Neither value changes while the page is open, so lazy initial state is enough.
  const [isIOS] = useState(detectIOS);
  const [isStandalone] = useState(detectStandalone);

  const shouldShowPrompt = isIOS && !isStandalone;

  return { isIOS, isStandalone, shouldShowPrompt };
}
