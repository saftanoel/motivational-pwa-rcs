import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { ThemeProvider } from './contexts/ThemeContext';
import { bootstrapLocalData, getStorageState } from './lib/storage';
import { STORAGE_MESSAGES } from './components/storageMessages';

// virtual:pwa-register/react is aliased to src/test/pwa-register-stub.ts (vitest.config.ts).

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('routes', () => {
  it.each([
    ['/', { level: 1, name: 'BUNĂ!' }],
    ['/notes', null],
    ['/letters', { level: 2, name: 'Scrisori către viitor' }],
    ['/open-when', { level: 2, name: 'Deschide doar când...' }],
    ['/settings', { level: 2, name: 'Setări' }],
    ['/nope', { level: 1, name: 'BUNĂ!' }],
  ])('%s renders its screen', (path, heading) => {
    renderApp(path);
    if (heading) expect(screen.getByRole('heading', heading)).toBeInTheDocument();
    else expect(screen.getByRole('main', { name: 'Borcanul cu bilețele' })).toBeInTheDocument();
    expect(within(screen.getByRole('navigation')).getAllByRole('link')).toHaveLength(4);
  });

  it('renders with the memory banner when localStorage is blocked', () => {
    const getter = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied.', 'SecurityError');
    });
    try {
      bootstrapLocalData(1_000);
      renderApp('/');
      expect(getStorageState().status).toBe('memory');
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('BUNĂ!');
      expect(screen.getByRole('status')).toHaveTextContent(STORAGE_MESSAGES.memory);
    } finally {
      getter.mockRestore();
    }
  });
});
