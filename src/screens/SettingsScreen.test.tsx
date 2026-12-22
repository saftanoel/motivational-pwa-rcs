import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { CustomizationPreferences } from '../data/types';
import { renderWithProviders } from '../test/render';
import { SettingsScreen } from './SettingsScreen';

const prefs = () => JSON.parse(localStorage.getItem('cozy:v1:prefs') ?? 'null') as CustomizationPreferences | null;

describe('SettingsScreen and theme', () => {
  it('applies, persists and restores the theme', async () => {
    const user = userEvent.setup();
    const first = renderWithProviders(<SettingsScreen />, '/settings');
    expect(document.documentElement).toHaveAttribute('data-theme', 'default_cozy');

    await user.selectOptions(screen.getByLabelText('Temă culori:'), 'cozy_night');

    expect(document.documentElement).toHaveAttribute('data-theme', 'cozy_night');
    expect(prefs()).toEqual({ theme: 'cozy_night', spritePack: 'cozy', backgroundDensity: 'normal', reduceMotion: false });
    first.unmount();
    document.documentElement.removeAttribute('data-theme');

    renderWithProviders(<SettingsScreen />, '/settings');
    expect(screen.getByLabelText('Temă culori:')).toHaveValue('cozy_night');
    expect(document.documentElement).toHaveAttribute('data-theme', 'cozy_night');
  });

  it('persists the other customisation options', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SettingsScreen />, '/settings');
    await user.selectOptions(screen.getByLabelText('Decorațiuni fundal:'), 'cherries');
    await user.selectOptions(screen.getByLabelText('Densitate decorațiuni:'), 'low');
    await user.click(screen.getByText('Redu animațiile pe fundal'));
    expect(prefs()).toEqual({ theme: 'default_cozy', spritePack: 'cherries', backgroundDensity: 'low', reduceMotion: true });
  });

  it('exposes the reduce-motion checkbox to keyboard and assistive technology', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SettingsScreen />, '/settings');
    const checkbox = screen.getByRole('checkbox', { name: 'Redu animațiile pe fundal' });
    expect(checkbox).not.toBeChecked();
    // jsdom applies no CSS, so guard the class here; e2e/app.spec.ts checks real focusability.
    expect(checkbox).toHaveClass('sr-only');
    expect(checkbox).not.toHaveClass('hidden');

    // Tab order: the three selects, then the checkbox (it was unreachable with display:none).
    for (let i = 0; i < 4; i++) await user.tab();
    expect(checkbox).toHaveFocus();

    await user.keyboard(' ');
    expect(checkbox).toBeChecked();
    expect(prefs()?.reduceMotion).toBe(true);
    await user.keyboard(' ');
    expect(checkbox).not.toBeChecked();
    expect(prefs()?.reduceMotion).toBe(false);
  });

  it('shows only the customisation section and the generic footer', () => {
    renderWithProviders(<SettingsScreen />, '/settings');
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Personalizare');
    expect(screen.getByText('Pași Mici v0.1.0')).toBeInTheDocument();
    expect(screen.queryByText(/notific|cont|import|developer/i)).toBeNull();
  });
});
