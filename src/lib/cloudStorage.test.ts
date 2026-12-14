import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultData, toSharedData } from '@/lib/storage';
import type { SharedAppData } from '@/types/settings';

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
  doc: vi.fn((_db: unknown, collection: string, id: string) => ({
    path: `${collection}/${id}`,
  })),
  getDoc: vi.fn(),
  onSnapshot: vi.fn(),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => 'server-timestamp'),
}));

import { runTransaction } from 'firebase/firestore';
import {
  cloudErrorMessage,
  ensureAnonymousUser,
  seedSharedData,
  saveSharedData,
} from '@/lib/cloudStorage';
import { translate } from '@/lib/i18n';

function withKey(apiKey: string): SharedAppData {
  const base = createDefaultData();
  return toSharedData({
    ...base,
    settings: { ...base.settings, apiKey },
  });
}

describe('ensureAnonymousUser', () => {
  it('explains how to configure Firebase when env values are missing', async () => {
    firebase.configured = false;
    await expect(ensureAnonymousUser()).rejects.toThrow(
      translate('en', 'set.cloud.err.notConfigured'),
    );
  });
});

describe('saveSharedData', () => {
  beforeEach(() => {
    firebase.configured = true;
    firebase.db = {};
    vi.mocked(runTransaction).mockReset();
  });

  it('rejects data that would exceed the Firestore document limit', async () => {
    const huge = withKey('x'.repeat(900_001));

    await expect(saveSharedData(huge)).rejects.toThrow(
      translate('en', 'set.cloud.err.tooLarge'),
    );
    expect(runTransaction).not.toHaveBeenCalled();
  });

  it('writes to the shared document with an app marker and server timestamp', async () => {
    const set = vi.fn();
    vi.mocked(runTransaction).mockImplementation(async (_db, update) =>
      update({
        get: vi.fn().mockResolvedValue({ exists: () => false }),
        set,
      } as never),
    );

    await saveSharedData(withKey('key-123'));

    expect(set).toHaveBeenCalledWith(
      { path: 'shared/tracker' },
      expect.objectContaining({
        app: 'ek-flight-tracker',
        syncedAt: 'server-timestamp',
        settings: expect.objectContaining({ apiKey: 'key-123' }),
      }),
    );
  });

  it('does not overwrite a newer shared document', async () => {
    const set = vi.fn();
    vi.mocked(runTransaction).mockImplementation(async (_db, update) =>
      update({
        get: vi.fn().mockResolvedValue({
          exists: () => true,
          data: () => ({ updatedAt: '2030-01-01T00:00:00.000Z' }),
        }),
        set,
      } as never),
    );

    await saveSharedData(withKey('key-123'));

    expect(set).not.toHaveBeenCalled();
  });
});

describe('seedSharedData', () => {
  beforeEach(() => {
    firebase.configured = true;
    firebase.db = {};
    vi.mocked(runTransaction).mockReset();
  });

  it('creates the shared document only when it is missing', async () => {
    const set = vi.fn();
    vi.mocked(runTransaction).mockImplementation(async (_db, update) =>
      update({
        get: vi.fn().mockResolvedValue({ exists: () => false }),
        set,
      } as never),
    );

    await expect(seedSharedData(withKey('key-123'))).resolves.toBe(true);
    expect(set).toHaveBeenCalledWith(
      { path: 'shared/tracker' },
      expect.objectContaining({ app: 'ek-flight-tracker' }),
    );
  });

  it('returns false without writing when the document already exists', async () => {
    const set = vi.fn();
    vi.mocked(runTransaction).mockImplementation(async (_db, update) =>
      update({
        get: vi.fn().mockResolvedValue({ exists: () => true }),
        set,
      } as never),
    );

    await expect(seedSharedData(withKey('key-123'))).resolves.toBe(false);
    expect(set).not.toHaveBeenCalled();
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
