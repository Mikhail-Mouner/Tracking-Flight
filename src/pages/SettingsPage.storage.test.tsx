import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { StoreProvider } from '@/hooks/StoreProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { DATA_KEY, STORAGE_KEY } from '@/lib/storage';

const mocks = vi.hoisted(() => ({
  supported: true,
  handle: null as unknown as FileSystemFileHandle,
}));

vi.mock('@/lib/fileSystemAccess', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/fileSystemAccess')>();
  return {
    ...actual,
    isFileSystemAccessSupported: () => mocks.supported,
    pickNewDataFile: async () => mocks.handle,
  };
});

function fakeHandle(): FileSystemFileHandle {
  return {
    kind: 'file',
    name: 'crew-data.json',
    queryPermission: async () => 'granted',
    requestPermission: async () => 'granted',
    getFile: async () => new File(['{"version":1,"flights":[]}'], 'crew-data.json'),
    createWritable: async () => ({
      write: async () => undefined,
      close: async () => undefined,
      abort: async () => undefined,
    }),
  } as unknown as FileSystemFileHandle;
}

function renderSettings() {
  return render(
    <StoreProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={['/settings']}>
          <App />
        </MemoryRouter>
      </ToastProvider>
    </StoreProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  mocks.supported = true;
  mocks.handle = fakeHandle();
});

describe('settings storage card', () => {
  it('disables file storage when the browser does not support it', () => {
    mocks.supported = false;
    renderSettings();

    expect(screen.getByText('Where your data is saved')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /JSON file/i })).toBeDisabled();
    expect(
      screen.getByText(/File storage needs Chrome or Edge/i),
    ).toBeInTheDocument();
  });

  it('creates a file and moves the browser data into it', async () => {
    renderSettings();

    fireEvent.click(screen.getByRole('button', { name: /JSON file/i }));
    expect(await screen.findByText('Use a JSON file')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create new file/i }));
    expect(await screen.findByText('Switch to file storage')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Move/ }));
    fireEvent.click(screen.getByRole('button', { name: /Switch storage/i }));

    await waitFor(() => {
      const config = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
      expect(config).toMatchObject({
        mode: 'file',
        fileName: 'crew-data.json',
        mirror: false,
      });
    });
    expect(localStorage.getItem(DATA_KEY)).toBeNull();
  });
});
