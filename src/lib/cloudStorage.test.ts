import { describe, expect, it, vi } from 'vitest';
import { createDefaultData } from '@/lib/storage';
import type { AppData } from '@/types/settings';

const firebase = vi.hoisted(() => ({
  configured: false,
  db: null as unknown,
}));

vi.mock('@/lib/firebase', () => ({
  isFirebaseConfigured: () => firebase.configured,
  getFirebaseAuth: () => {
    throw new Error('Auth should not be initialized in this test');
  },
  getFirebaseDb: () => firebase.db,
}));

vi.mock('firebase/firestore', () => ({
  deleteDoc: vi.fn(),
  doc: vi.fn(() => ({ path: 'users/test' })),
  getDoc: vi.fn(),
  onSnapshot: vi.fn(),
  serverTimestamp: vi.fn(() => 'server-timestamp'),
  setDoc: vi.fn(),
}));

import { cloudErrorMessage, ensureAnonymousUser, saveCloudData } from '@/lib/cloudStorage';
import { translate } from '@/lib/i18n';

function withKey(apiKey: string): AppData {
  const base = createDefaultData();
  return {
    ...base,
    settings: { ...base.settings, apiKey },
  };
}

describe('ensureAnonymousUser', () => {
  it('explains how to configure Firebase when env values are missing', async () => {
    firebase.configured = false;
    await expect(ensureAnonymousUser()).rejects.toThrow(
      translate('en', 'set.cloud.err.notConfigured'),
    );
  });
});

describe('saveCloudData', () => {
  it('rejects data that would exceed the Firestore document limit', async () => {
    firebase.configured = true;
    firebase.db = {};
    const huge = withKey('x'.repeat(900_001));

    await expect(saveCloudData('test', huge)).rejects.toThrow(
      translate('en', 'set.cloud.err.tooLarge'),
    );
  });

  it('writes the app marker and a server sync timestamp', async () => {
    firebase.configured = true;
    firebase.db = {};
    const { setDoc } = await import('firebase/firestore');

    await saveCloudData('test', withKey('key-123'));

    expect(setDoc).toHaveBeenCalledWith(
      { path: 'users/test' },
      expect.objectContaining({
        app: 'ek-flight-tracker',
        syncedAt: 'server-timestamp',
        settings: expect.objectContaining({ apiKey: 'key-123' }),
      }),
    );
  });
});

describe('cloudErrorMessage', () => {
  it.each([
    ['auth/operation-not-allowed', 'set.cloud.err.anonymousDisabled'],
    ['auth/network-request-failed', 'set.cloud.err.network'],
    ['auth/too-many-requests', 'set.cloud.err.rateLimited'],
    ['auth/configuration-not-found', 'set.cloud.err.configurationNotFound'],
    ['auth/invalid-api-key', 'set.cloud.err.configurationNotFound'],
    ['auth/api-key-not-valid', 'set.cloud.err.configurationNotFound'],
    ['auth/unauthorized-domain', 'set.cloud.err.unauthorizedDomain'],
    ['permission-denied', 'set.cloud.err.permission'],
    ['unavailable', 'set.cloud.err.offline'],
    ['resource-exhausted', 'set.cloud.err.quota'],
  ])('maps %s to localized copy', (code, key) => {
    expect(cloudErrorMessage({ code })).toBe(translate('en', key));
  });

  it('passes through plain error messages and falls back to generic copy', () => {
    expect(cloudErrorMessage(new Error('boom'))).toBe('boom');
    expect(cloudErrorMessage({})).toBe(translate('en', 'set.cloud.err.generic'));
  });
});
