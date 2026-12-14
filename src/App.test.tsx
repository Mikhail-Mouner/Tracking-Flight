import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/App';
import { StoreProvider } from '@/hooks/StoreProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { DATA_KEY, STORAGE_KEY } from '@/lib/storage';

function renderApp(path: string) {
  return render(
    <StoreProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </ToastProvider>
    </StoreProvider>,
  );
}

describe('app routes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the dashboard with the seeded demo rotation', () => {
    renderApp('/');
    expect(
      screen.getByRole('heading', { name: /flight in focus/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /route on the globe/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('EK201').length).toBeGreaterThan(0);
  });

  it('renders the crew view with layovers and contact windows', () => {
    renderApp('/crew-view');
    expect(
      screen.getByRole('heading', { name: /layover & contact plan/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Family call windows')).toBeInTheDocument();
    expect(screen.getByText('Layover rotations')).toBeInTheDocument();
    expect(screen.getByText('Copy summary')).toBeInTheDocument();
  });

  it('renders a friendly not-found page', () => {
    renderApp('/does-not-exist');
    expect(
      screen.getByRole('heading', { name: /this gate doesn't exist/i }),
    ).toBeInTheDocument();
  });

  it('switches to Arabic from settings and persists the choice', async () => {
    renderApp('/settings');
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));

    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByText('اللغة')).toBeInTheDocument();

    await waitFor(() => {
      const raw = JSON.parse(localStorage.getItem('ekflight.data.v1') ?? '{}');
      expect(raw.settings.language).toBe('ar');
    });
  });

  it('toggles the interface language from the top bar', async () => {
    renderApp('/');
    fireEvent.click(screen.getByRole('button', { name: 'Switch language' }));

    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('ar');
  });

  it('shows a banner when file mode is unsupported but a mirror exists', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: 'file', fileName: 'crew-data.json', mirror: true }),
    );
    localStorage.setItem(
      DATA_KEY,
      JSON.stringify({
        version: 1,
        settings: {
          version: 1,
          homeTimeZone: 'Asia/Dubai',
          theme: 'system',
          language: 'en',
          demoMode: true,
          includeKeyInExport: false,
        },
        flights: [],
        activeFlightId: null,
        seededDemo: true,
        updatedAt: new Date().toISOString(),
      }),
    );

    renderApp('/');

    expect(
      await screen.findByText(/File storage is not available in this browser/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Storage settings/i }),
    ).toBeInTheDocument();
  });

  it('gates file mode without a mirror and can start with browser storage', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: 'file', fileName: 'crew-data.json', mirror: true }),
    );
    renderApp('/');

    expect(
      await screen.findByRole('heading', { name: /reconnect your data file/i }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /start with browser storage/i }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: /flight in focus/i }),
      ).toBeInTheDocument(),
    );

    const config = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(config.mode).toBe('local');
  });
});
