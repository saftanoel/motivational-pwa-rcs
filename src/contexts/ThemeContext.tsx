import { useEffect, useState, type ReactNode } from 'react';
import type { CustomizationPreferences } from '../data/types';
import { isCustomizationPreferences } from '../data/validate';
import { readJSON, writeJSON } from '../lib/storage';
import { DEFAULT_PREFERENCES, ThemeContext } from './theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<CustomizationPreferences>(() =>
    readJSON('prefs', DEFAULT_PREFERENCES, isCustomizationPreferences),
  );

  // Reflect the theme on <html> so the CSS [data-theme] variables apply everywhere.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', preferences.theme);
  }, [preferences.theme]);

  const updatePreferences = (patch: Partial<CustomizationPreferences>) => {
    const updated: CustomizationPreferences = { ...preferences, ...patch };
    setPreferences(updated);
    writeJSON('prefs', updated); // a failure shows the storage banner
  };

  return (
    <ThemeContext.Provider value={{ preferences, updatePreferences }}>
      {children}
    </ThemeContext.Provider>
  );
}
