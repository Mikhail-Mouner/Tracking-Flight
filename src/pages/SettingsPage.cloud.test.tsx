import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from '@/pages/SettingsPage';
import { StoreProvider } from '@/hooks/StoreProvider';
import { ToastProvider } from '@/components/ui/Toast';

const cloud = vi.hoisted(() => {
  const state = { data: null as unknown };
  return {
    state,
    ensure: vi.fn(async () => ({ uid: 'anon-test-user' })),
    save: vi.fn(async (data: unknown) => {
      state.data = data;
    }),
    seed: vi.fn(async (data: unknown) => {
      state.data = data;
      return true;
    }),
  };
});

vi.mock('@/lib/cloudStorage', () => ({
  ensureAnonymousUser: cloud.ensure,
  subscribeSharedData: (
    onData: (snapshot: {
      data: unknown;
      fromCache: boolean;
      hasPendingWrites: boolean;
    }) => void,
  ) => {
    queueMicrotask(() =>
      onData({
        data: cloud.state.data,
        fromCache: false,
        hasPendingWrites: false,
      }),
    );
    return () => undefined;
  },
  seedSharedData: cloud.seed,
  saveSharedData: cloud.save,
  loadSharedData: async () => cloud.state.data,
  loadLegacyUserData: async () => null,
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
    cloud.state.data = null;
    cloud.ensure.mockClear();
    cloud.save.mockClear();
    cloud.seed.mockClear();
  });

  it('shows the shared workspace, connection status, and warnings', async () => {
    renderSettings();

    expect(await screen.findByText('Shared cloud data')).toBeInTheDocument();
    expect(screen.getByText('Shared workspace')).toBeInTheDocument();
    expect(screen.getByText('Everyone with the link')).toBeInTheDocument();
    expect(screen.getAllByText('Connected').length).toBeGreaterThan(0);
    expect(screen.getByText(/can see and edit these flights/i)).toBeInTheDocument();
    expect(screen.getByText(/API key is stored in this shared workspace/i)).toBeInTheDocument();
    expect(screen.getByText(/Last synced/i)).toBeInTheDocument();
  });

  it('reconnects to Firebase on retry', async () => {
    renderSettings();

    fireEvent.click(await screen.findByRole('button', { name: 'Retry sync' }));

    await waitFor(() => expect(cloud.ensure).toHaveBeenCalledTimes(2));
  });

  it('keeps the language preference on this device without saving it to the shared document', async () => {
    renderSettings();

    fireEvent.click(
      await screen.findByRole('button', { name: 'العربية' }),
    );

    await waitFor(() =>
      expect(localStorage.getItem('ekflight.language')).toBe('ar'),
    );
    const shared = cloud.state.data as {
      settings?: Record<string, unknown>;
    } | null;
    expect(shared?.settings?.language).toBeUndefined();
    expect(cloud.save).not.toHaveBeenCalled();
  });
});
