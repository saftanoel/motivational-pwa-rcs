import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SEED_JAR_MESSAGES } from '../data/seed';
import type { JarHistory } from '../data/types';
import { jarWindowSize } from '../lib/pick';
import { renderWithProviders } from '../test/render';
import { NotesScreen } from './NotesScreen';

const history = (): JarHistory =>
  JSON.parse(localStorage.getItem('cozy:v1:jarHistory') ?? '{"recentIds":[]}') as JarHistory;

async function drawNote(): Promise<string> {
  const user = userEvent.setup();
  const view = renderWithProviders(<NotesScreen />, '/notes');
  await user.click(screen.getByRole('button', { name: 'Deschide borcanul' }));
  const text = (await screen.findByRole('dialog')).textContent ?? '';
  view.unmount();
  return text;
}

describe('NotesScreen', () => {
  it('shows a seed note and persists the jar history', async () => {
    const text = await drawNote();
    const shown = SEED_JAR_MESSAGES.find((m) => m.text === text);
    expect(shown).toBeDefined();
    expect(history().recentIds).toEqual([shown?.id]);
  });

  it('never repeats a note inside the window, even with a stuck rng', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const windowSize = jarWindowSize(SEED_JAR_MESSAGES.length);
    const seen: string[] = [];
    for (let i = 0; i < windowSize + 2; i++) {
      const text = await drawNote();
      expect(seen.slice(-windowSize)).not.toContain(text);
      seen.push(text);
    }
    expect(history().recentIds).toHaveLength(windowSize);
  });
});
