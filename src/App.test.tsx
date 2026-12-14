import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { StoreProvider } from '@/hooks/StoreProvider';
import { ToastProvider } from '@/components/ui/Toast';

const cloud = vi.hoisted(() => ({
  data: null as unknown,
  failAuth: false,
}));

vi.mock('@/lib/cloudStorage', () => ({
  ensureAnonymousUser: async () => {
    if (cloud.failAuth) throw new Error('Cloud unavailable');
    return { uid: 'anon-test-user' };
  },
  subscribeCloudData: (
    _uid: string,
    onData: (snapshot: {
      data: unknown;
      fromCache: boolean;
      hasPendingWrites: boolean;
    }) => void,
  ) => {
    queueMicrotask(() =>
      onData({
        data: cloud.data,
        fromCache: false,
        hasPendingWrites: false,
      }),
    );
    return () => undefined;
  },
  saveCloudData: async (_uid: string, data: unknown) => {
    cloud.data = data;
  },
  deleteCloudData: async () => undefined,
  cloudErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : 'Cloud error',
}));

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
    cloud.data = null;
    cloud.failAuth = false;
  });

  it('renders the dashboard with the seeded demo rotation', async () => {
    renderApp('/');
    expect(
      await screen.findByRole('heading', { name: /flight in focus/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /route on the globe/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('EK201').length).toBeGreaterThan(0);
  });

  it('renders the crew view with layovers and contact windows', async () => {
    renderApp('/crew-view');
    expect(
      await screen.findByRole('heading', { name: /layover & contact plan/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Family call windows')).toBeInTheDocument();
    expect(screen.getByText('Layover rotations')).toBeInTheDocument();
    expect(screen.getByText('Copy summary')).toBeInTheDocument();
  });

  it('renders a friendly not-found page', async () => {
    renderApp('/does-not-exist');
    expect(
      await screen.findByRole('heading', { name: /this gate doesn't exist/i }),
    ).toBeInTheDocument();
  });

  it('switches to Arabic from settings and persists the choice to Firebase', async () => {
    renderApp('/settings');
    fireEvent.click(await screen.findByRole('button', { name: 'العربية' }));

    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByText('اللغة')).toBeInTheDocument();

    await waitFor(() => {
      const data = cloud.data as { settings?: { language?: string } } | null;
      expect(data?.settings?.language).toBe('ar');
    });
  });

  it('toggles the interface language from the top bar', async () => {
    renderApp('/');
    fireEvent.click(
      await screen.findByRole('button', { name: 'Switch language' }),
    );

    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('ar');
  });

  it('shows the cloud gate when sign-in fails and retries', async () => {
    cloud.failAuth = true;
    renderApp('/');

    expect(
      await screen.findByRole('heading', { name: /connecting to the cloud/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/cloud unavailable/i)).toBeInTheDocument();

    cloud.failAuth = false;
    fireEvent.click(screen.getByRole('button', { name: /retry sync/i }));

    expect(
      await screen.findByRole('heading', { name: /flight in focus/i }),
    ).toBeInTheDocument();
  });
});
