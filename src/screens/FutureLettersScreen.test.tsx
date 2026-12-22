import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';
import type { FutureLetter, FutureLetterOpens } from '../data/types';
import { renderWithProviders } from '../test/render';
import { FutureLettersScreen } from './FutureLettersScreen';

const NOW = Date.parse('2026-06-15T09:30:00Z');
const LETTERS_KEY = 'cozy:v1:futureLetters';
const OPENS_KEY = 'cozy:v1:futureLetterOpens';
const stored = (): FutureLetter[] => JSON.parse(localStorage.getItem(LETTERS_KEY) ?? '[]') as FutureLetter[];
const opens = (): FutureLetterOpens => JSON.parse(localStorage.getItem(OPENS_KEY) ?? '{}') as FutureLetterOpens;
/** The list label for a timestamp in the current time zone (test:tz runs this suite in four zones). */
const day = (ms: number) =>
  new RegExp(new Date(ms).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }));
const WELCOME_UNLOCK = Date.parse('2025-01-01T12:00:00Z');
const LATER_UNLOCK = Date.parse('2099-01-01T12:00:00Z');

async function writeLetter(title: string, body: string, date: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Scrie o scrisoare' }));
  const dialog = screen.getByRole('dialog', { name: 'Scrie-ți un gând...' });
  await user.type(within(dialog).getByRole('textbox', { name: 'Titlu' }), title);
  await user.type(within(dialog).getByRole('textbox', { name: 'Mesaj' }), body);
  fireEvent.change(within(dialog).getByLabelText('Când să se deschidă?'), { target: { value: date } });
  await user.click(within(dialog).getByRole('button', { name: 'Sigilează cu încredere' }));
  return dialog;
}

describe('FutureLettersScreen', () => {
  beforeEach(() => {
    // Only Date is faked; real timers keep user-event and React scheduling working.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens the welcome letter and records the open', async () => {
    const user = userEvent.setup();
    renderWithProviders(<FutureLettersScreen />, '/letters');

    await user.click(screen.getByRole('button', { name: day(WELCOME_UNLOCK) }));

    expect(screen.getByRole('dialog', { name: 'O scrisoare de bun venit' })).toBeInTheDocument();
    expect(opens()).toEqual({ 'seed-fl-welcome': NOW });
    expect(localStorage.getItem(LETTERS_KEY)).toBeNull(); // seed letters are never copied to storage
  });

  it('shows the locked alert for the later letter and records nothing', async () => {
    const user = userEvent.setup();
    renderWithProviders(<FutureLettersScreen />, '/letters');

    await user.click(screen.getByRole('button', { name: day(LATER_UNLOCK) }));

    expect(screen.getByRole('alert')).toHaveTextContent('Nu trișa! 🤫 Rămâne sigilat până la data stabilită.');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem(OPENS_KEY)).toBeNull();
  });

  it('persists a new local letter and its open record across remounts', async () => {
    const first = renderWithProviders(<FutureLettersScreen />, '/letters');
    await writeLetter('Pentru vară', 'Un gând de acum.', '2026-06-10');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    const [letter] = stored();
    expect(stored()).toHaveLength(1);
    expect(letter).toMatchObject({
      title: 'Pentru vară',
      content: 'Un gând de acum.',
      unlockAt: new Date(2026, 5, 10).getTime(),
      createdAt: NOW,
      origin: 'local',
    });
    expect(letter?.id).toMatch(/^local-[0-9a-f-]{32,36}$/);
    first.unmount();

    const user = userEvent.setup();
    const second = renderWithProviders(<FutureLettersScreen />, '/letters');
    expect(screen.getAllByRole('button', { name: day(new Date(2026, 5, 10).getTime()) })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: day(new Date(2026, 5, 10).getTime()) }));
    expect(screen.getByRole('dialog', { name: 'Pentru vară' })).toHaveTextContent('Un gând de acum.');
    expect(opens()).toEqual({ [letter?.id ?? '']: NOW });
    second.unmount();

    renderWithProviders(<FutureLettersScreen />, '/letters');
    expect(screen.getByRole('button', { name: /A fost desigilată/ })).toBeInTheDocument();
  });

  it('uses the getRandomValues fallback when crypto.randomUUID is undefined', async () => {
    const original = Object.getOwnPropertyDescriptor(crypto, 'randomUUID');
    Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true });
    try {
      renderWithProviders(<FutureLettersScreen />, '/letters');
      await writeLetter('Fără UUID', 'Text.', '2027-01-01');
      await waitFor(() => expect(stored()).toHaveLength(1));
      expect(stored()[0]?.id).toMatch(/^local-[0-9a-f]{32}$/);
    } finally {
      if (original) Object.defineProperty(crypto, 'randomUUID', original);
      else Reflect.deleteProperty(crypto, 'randomUUID');
    }
  });

  it('shows an error for an invalid date and for missing fields, and saves nothing', async () => {
    renderWithProviders(<FutureLettersScreen />, '/letters');
    // A valid HTML date string that the form still rejects (years below 100).
    const dialog = await writeLetter('Titlu', 'Mesaj.', '0099-01-01');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Data aleasă nu este validă.');
    expect(localStorage.getItem(LETTERS_KEY)).toBeNull();

    fireEvent.change(within(dialog).getByLabelText('Când să se deschidă?'), { target: { value: '' } });
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Sigilează cu încredere' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Te rog scrie un titlu, un gând și alege o dată!');
    expect(localStorage.getItem(LETTERS_KEY)).toBeNull();
  });

  it('opens the writing modal from ?write=true and strips the parameter', async () => {
    renderWithProviders(<FutureLettersScreen />, '/letters?write=true');
    expect(screen.getByRole('dialog', { name: 'Scrie-ți un gând...' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/letters$/));
  });
});
