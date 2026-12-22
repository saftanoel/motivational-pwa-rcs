import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { LocationProbe } from './LocationProbe';

/** Renders `ui` inside a MemoryRouter at `path`, with the real ThemeProvider. */
export function renderWithProviders(ui: ReactElement, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        {ui}
        <LocationProbe />
      </ThemeProvider>
    </MemoryRouter>,
  );
}
