import type { ReactNode } from 'react';
import { GearPixelIcon } from '../components/PixelIcons';
import { useTheme } from '../contexts/theme';
import type { BackgroundDensity, SpritePack, ThemeId } from '../data/types';
import { APP_NAME, APP_VERSION } from '../app-info';

const THEME_IDS: readonly string[] = ['default_cozy', 'cherry_blossom', 'lavender_dreams', 'cocoa_warm', 'cozy_night'] satisfies ThemeId[];
const SPRITE_PACKS: readonly string[] = ['cozy', 'floral', 'cherries'] satisfies SpritePack[];
const DENSITIES: readonly string[] = ['low', 'normal', 'high'] satisfies BackgroundDensity[];

function isThemeId(v: string): v is ThemeId {
  return THEME_IDS.includes(v);
}
function isSpritePack(v: string): v is SpritePack {
  return SPRITE_PACKS.includes(v);
}
function isBackgroundDensity(v: string): v is BackgroundDensity {
  return DENSITIES.includes(v);
}

function PixelCheckbox({ label, checked, onChange, disabled }: { label: ReactNode, checked: boolean, onChange: (v: boolean) => void, disabled?: boolean }) {
  return (
    <label className={`relative flex items-center gap-3 py-3 border-b-2 border-theme-border cursor-pointer transition-opacity ${disabled ? 'opacity-50 pointer-events-none' : 'hover:opacity-80'}`}>
      {/* The native checkbox stays in the accessibility tree and the tab order (visually
          hidden, not display:none); the pixel box below mirrors it and shows its focus. */}
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <div
        aria-hidden="true"
        className="w-5 h-5 bg-theme-button flex items-center justify-center shrink-0 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-theme-accent"
        style={{ border: '2px solid var(--accent-primary)', boxShadow: 'inset 2px 2px 0 rgba(0,0,0,0.1)' }}
      >
        {checked && (
          <div className="w-3 h-3 bg-theme-accent" />
        )}
      </div>
      <span className="font-pixel text-[11px] text-theme-text flex-1 leading-relaxed">{label}</span>
    </label>
  );
}

export function SettingsScreen() {
  const { preferences: themePrefs, updatePreferences: updateThemePrefs } = useTheme();

  return (
    <main aria-labelledby="settings-title" className="flex-1 w-full h-full overflow-y-auto overflow-x-hidden pb-[calc(100px+env(safe-area-inset-bottom))] flex flex-col items-center px-6 pt-8">

      <div className="flex flex-col items-center mb-6 mt-2 relative z-10">
        <GearPixelIcon className="w-14 h-14 mb-3 drop-shadow-sm" />
        <h2 id="settings-title" className="text-theme-text text-center font-pixel font-bold text-2xl drop-shadow-sm tracking-wide">
          Setări
        </h2>
      </div>

      {/* Customization Settings */}
      <div className="w-full max-w-md game-panel mb-6">
        <div className="relative z-10 px-6 py-5">
          <div className="flex items-center gap-3 mb-4 border-b-2 border-theme-border pb-3">
            <h3 className="font-pixel text-sm text-theme-text font-bold">
              Personalizare
            </h3>
          </div>

          <p className="font-pixel text-[11px] text-theme-accent mb-4 leading-relaxed">
            Alege cum vrei să arate aplicația:
          </p>

          <div className="flex flex-col gap-4 mb-4">
            {/* Theme */}
            <div>
              <label htmlFor="settings-theme" className="font-pixel text-[10px] text-theme-text block mb-2">Temă culori:</label>
              <select
                id="settings-theme"
                className="w-full bg-theme-secondary border-2 border-theme-accent p-2 font-pixel text-[11px] text-theme-text focus:outline-none"
                value={themePrefs.theme}
                onChange={(e) => { if (isThemeId(e.target.value)) updateThemePrefs({ theme: e.target.value }); }}
              >
                <option value="default_cozy">Cozy Pink (Implicit)</option>
                <option value="cherry_blossom">Cherry Blossom</option>
                <option value="lavender_dreams">Lavender Dreams</option>
                <option value="cocoa_warm">Cocoa Warm</option>
                <option value="cozy_night">Noapte Cozy</option>
              </select>
            </div>

            {/* Sprite Pack */}
            <div>
              <label htmlFor="settings-sprites" className="font-pixel text-[10px] text-theme-text block mb-2">Decorațiuni fundal:</label>
              <select
                id="settings-sprites"
                className="w-full bg-theme-secondary border-2 border-theme-accent p-2 font-pixel text-[11px] text-theme-text focus:outline-none"
                value={themePrefs.spritePack}
                onChange={(e) => { if (isSpritePack(e.target.value)) updateThemePrefs({ spritePack: e.target.value }); }}
              >
                <option value="cozy">Inimioare & Magie (Implicit)</option>
                <option value="floral">Flori & Frunze</option>
                <option value="cherries">Cireșe & Fundițe</option>
              </select>
            </div>

            {/* Density */}
            <div>
              <label htmlFor="settings-density" className="font-pixel text-[10px] text-theme-text block mb-2">Densitate decorațiuni:</label>
              <select
                id="settings-density"
                className="w-full bg-theme-secondary border-2 border-theme-accent p-2 font-pixel text-[11px] text-theme-text focus:outline-none"
                value={themePrefs.backgroundDensity}
                onChange={(e) => { if (isBackgroundDensity(e.target.value)) updateThemePrefs({ backgroundDensity: e.target.value }); }}
              >
                <option value="low">Redusă (Calm)</option>
                <option value="normal">Normală (Implicit)</option>
                <option value="high">Ridicată (Zburdalnic)</option>
              </select>
            </div>

            {/* Motion */}
            <PixelCheckbox
              label="Redu animațiile pe fundal"
              checked={themePrefs.reduceMotion}
              onChange={(val) => updateThemePrefs({ reduceMotion: val })}
            />
          </div>
        </div>
      </div>

      {/* Footer App Info */}
      <div className="mt-auto pt-6 text-center flex flex-col items-center opacity-70 w-full relative z-10">
        <p className="font-pixel text-[10px] text-theme-text">{APP_NAME} v{APP_VERSION}</p>
      </div>

    </main>
  );
}
