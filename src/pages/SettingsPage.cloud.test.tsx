import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from '@/pages/SettingsPage';
import { StoreProvider } from '@/hooks/StoreProvider';
import { ToastProvider } from '@/components/ui/Toast';

const cloud = vi.hoisted(() => ({
  ensure: vi.fn(async () => ({ uid: 'anon-test-user' })),
}));

vi.mock('@/lib/cloudStorage', () => ({
  ensureAnonymousUser: cloud.ensure,
  subscribeCloudData: (
    _uid: string,
    onData: (snapshot: {
      data: unknown;
      fromCache: boolean;
      hasPendingWrites: boolean;
    }) => void,
  ) => {
    queueMicrotask(() =>
      onData({ data: null, fromCache: false, hasPendingWrites: false }),
    );
    return () => undefined;
  },
  saveCloudData: async () => undefined,
  deleteCloudData: async () => undefined,
  cloudErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : 'Cloud error',
}));

function renderSettings() {
  return render(
    <StoreProvider>
      <ToastProvider>
        <SettingsPage />
      </ToastProvider>
    </StoreProvider>,
  );
}

describe('Settings cloud card', () => {
  beforeEach(() => {
    localStorage.clear();
    cloud.ensure.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it('shows the anonymous account, connection status, and warnings', async () => {
    renderSettings();

    expect(await screen.findByText('Cloud sync')).toBeInTheDocument();
    expect(screen.getByText('Anonymous account ID')).toBeInTheDocument();
    expect(screen.getByText('anon-test-user')).toBeInTheDocument();
    expect(screen.getAllByText('Connected').length).toBeGreaterThan(0);
    expect(screen.getByText(/tied to this browser/i)).toBeInTheDocument();
    expect(screen.getByText(/API key is stored/i)).toBeInTheDocument();
    expect(screen.getByText(/Last synced/i)).toBeInTheDocument();
  });

  it('copies the anonymous account ID', async () => {
    renderSettings();

    fireEvent.click(
      await screen.findByRole('button', { name: 'Copy account ID' }),
    );

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('anon-test-user');
    await waitFor(() =>
      expect(screen.getAllByText('Account ID copied').length).toBeGreaterThan(0),
    );
  });

  it('reconnects to Firebase on retry', async () => {
    renderSettings();

    fireEvent.click(await screen.findByRole('button', { name: 'Retry sync' }));

    await waitFor(() => expect(cloud.ensure).toHaveBeenCalledTimes(2));
  });
});
