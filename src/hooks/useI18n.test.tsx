import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { StoreProvider } from '@/hooks/StoreProvider';
import { useI18n } from '@/hooks/useI18n';
import { useStore } from '@/hooks/useStore';

function wrapper({ children }: { children: ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}

function useTestHook() {
  return { i18n: useI18n(), store: useStore() };
}

describe('useI18n', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('returns English and ltr by default', () => {
    const { result } = renderHook(useTestHook, { wrapper });

    expect(result.current.i18n.language).toBe('en');
    expect(result.current.i18n.dir).toBe('ltr');
    expect(result.current.i18n.t('nav.dashboard')).toBe('Dashboard');
  });

  it('switches to Arabic and rtl, syncing the document', async () => {
    const { result } = renderHook(useTestHook, { wrapper });

    act(() => result.current.store.updateSettings({ language: 'ar' }));

    await waitFor(() => expect(result.current.i18n.language).toBe('ar'));
    expect(result.current.i18n.dir).toBe('rtl');
    expect(result.current.i18n.t('nav.dashboard')).toBe('لوحة التحكم');
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(document.documentElement.lang).toBe('ar');
  });

  it('falls back to English for an unsupported stored language', () => {
    localStorage.setItem(
      'ekflight.data.v1',
      JSON.stringify({
        version: 1,
        settings: { version: 1, language: 'fr', homeTimeZone: 'UTC' },
        flights: [],
        activeFlightId: null,
        seededDemo: true,
      }),
    );

    const { result } = renderHook(useTestHook, { wrapper });

    expect(result.current.i18n.language).toBe('en');
    expect(result.current.i18n.dir).toBe('ltr');
  });
});
