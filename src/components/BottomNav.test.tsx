import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { BottomNav } from './BottomNav';

describe('BottomNav', () => {
  it('has 4 tabs with the expected labels and hrefs', () => {
    renderWithProviders(<BottomNav />);
    const links = screen.getAllByRole('link');
    expect(links.map((l) => [l.getAttribute('aria-label'), l.getAttribute('href')])).toEqual([
      ['Acasă', '/'],
      ['Bilețele', '/notes'],
      ['Scrisori', '/letters'],
      ['Setări', '/settings'],
    ]);
  });

  it('navigates on click and marks only the active tab', async () => {
    const user = userEvent.setup();
    renderWithProviders(<BottomNav />, '/');
    expect(screen.getByRole('link', { name: 'Acasă' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('link', { name: 'Scrisori' }));

    expect(screen.getByTestId('location')).toHaveTextContent('/letters');
    expect(screen.getByRole('link', { name: 'Scrisori' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Scrisori' })).toHaveClass('game-button-active');
    expect(screen.getByRole('link', { name: 'Acasă' })).not.toHaveAttribute('aria-current');
  });
});
