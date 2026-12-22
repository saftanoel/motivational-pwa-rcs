import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import confetti from 'canvas-confetti';
import { describe, expect, it, vi } from 'vitest';
import { SEED_JAR_MESSAGES } from '../data/seed';
import { renderWithProviders } from '../test/render';
import { HomeScreen } from './HomeScreen';

const study = (k: number) => SEED_JAR_MESSAGES.find((m) => m.id === `seed-jar-study-${k}`)?.text;

describe('HomeScreen', () => {
  it('shows the generic greeting and exactly 3 cards, with no song card', () => {
    renderWithProviders(<HomeScreen />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^BUNĂ!$/);
    const cards = within(screen.getByRole('group', { name: 'Scurtături' })).getAllByRole('button');
    expect(cards.map((c) => c.textContent)).toEqual(['Am învățat azi', 'Deschide unbilețel', 'Deschide doarcând...']);
    expect(screen.queryByText(/piesa/i)).toBeNull();
  });

  it.each([
    [0, 1],
    [0.5, 2],
    [0.99, 3],
  ])('with Math.random = %s shows seed-jar-study-%s, fires confetti, and closes', async (r, k) => {
    vi.spyOn(Math, 'random').mockReturnValue(r);
    const user = userEvent.setup();
    renderWithProviders(<HomeScreen />);

    await user.click(screen.getByRole('button', { name: 'Am învățat azi' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading')).toHaveTextContent('Bravo!');
    expect(dialog).toHaveTextContent(study(k) ?? 'missing seed');
    expect(confetti).toHaveBeenCalledTimes(1);

    await user.click(within(dialog).getByRole('button', { name: 'Închide' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('navigates from the jar card', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /bilețel/ }));
    expect(screen.getByTestId('location')).toHaveTextContent('/notes');
  });

  it('keeps the hidden shortcut to /letters?write=true as a labelled link', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomeScreen />);
    const link = screen.getByRole('link', { name: 'Scrie o scrisoare pentru mai târziu' });
    expect(link).toHaveAttribute('href', '/letters?write=true');
    await user.click(link);
    expect(screen.getByTestId('location')).toHaveTextContent('/letters?write=true');
  });

  it('reaches and activates the envelope shortcut from the keyboard', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HomeScreen />);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Scrie o scrisoare pentru mai târziu' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('location')).toHaveTextContent('/letters?write=true');
  });

  it('uses the renamed .jpg illustration', () => {
    renderWithProviders(<HomeScreen />);
    expect(screen.getByRole('img', { name: /pervaz/i })).toHaveAttribute('src', '/assets/illustrations/home-window-scene.jpg');
  });
});
