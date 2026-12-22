import { createContext, useContext } from 'react';
import type { CustomizationPreferences } from '../data/types';

export type { CustomizationPreferences } from '../data/types';

export const DEFAULT_PREFERENCES: CustomizationPreferences = {
  theme: 'default_cozy',
  spritePack: 'cozy',
  backgroundDensity: 'normal',
  reduceMotion: false,
};

export interface ThemeContextValue {
  preferences: CustomizationPreferences;
  updatePreferences: (patch: Partial<CustomizationPreferences>) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  preferences: DEFAULT_PREFERENCES,
  updatePreferences: () => {},
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
