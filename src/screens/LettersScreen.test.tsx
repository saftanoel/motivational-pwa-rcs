import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SEED_OPEN_WHEN_CATEGORIES, SEED_OPEN_WHEN_MESSAGES } from '../data/seed';
import type { OpenWhenReads } from '../data/types';
import { renderWithProviders } from '../test/render';
import { LettersScreen } from './LettersScreen';

const READS_KEY = 'cozy:v1:openWhenReads';
const reads = (): OpenWhenReads => JSON.parse(localStorage.getItem(READS_KEY) ?? '{}') as OpenWhenReads;
const stress = SEED_OPEN_WHEN_MESSAGES.filter((m) => m.categoryId === 'seed-owc-stress');

async function openSign(label: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: label }));
  return screen.getByRole('dialog');
}

async function closeDialog() {
  const user = userEvent.setup();
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Închide' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('LettersScreen (Open When)', () => {
  it('shows the 5 signs in sortOrder', () => {
    renderWithProviders(<LettersScreen />, '/open-when');
    const expected = [...SEED_OPEN_WHEN_CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder).map((c) => c.label);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(expected);
  });

  it('shows a message from the clicked category and records the read', async () => {
    renderWithProviders(<LettersScreen />, '/open-when');
    const dialog = await openSign('Simt mult stres');
    const shown = stress.find((m) => dialog.textContent?.includes(m.title));
    expect(shown).toBeDefined();
    expect(Object.keys(reads())).toEqual([shown?.id]);
  });

  it('keeps the read after remounting and then picks the other message', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const first = renderWithProviders(<LettersScreen />, '/open-when');
    const dialog = await openSign('Simt mult stres');
    expect(dialog).toHaveTextContent(stress[0]?.title ?? 'missing');
    first.unmount();

    renderWithProviders(<LettersScreen />, '/open-when');
    expect(Object.keys(reads())).toEqual([stress[0]?.id]);
    const again = await openSign('Simt mult stres');
    expect(again).toHaveTextContent(stress[1]?.title ?? 'missing');
    expect(Object.keys(reads()).sort()).toEqual([stress[0]?.id, stress[1]?.id].sort());
  });

  it('allows either message once both are read', async () => {
    localStorage.setItem(READS_KEY, JSON.stringify({ [stress[0]?.id ?? '']: 1, [stress[1]?.id ?? '']: 2 }));
    renderWithProviders(<LettersScreen />, '/open-when');

    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(await openSign('Simt mult stres')).toHaveTextContent(stress[0]?.title ?? 'missing');
    await closeDialog();

    random.mockReturnValue(0.99);
    expect(await openSign('Simt mult stres')).toHaveTextContent(stress[1]?.title ?? 'missing');
  });
});
