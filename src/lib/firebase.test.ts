import { describe, expect, it } from 'vitest';
import { isFirebaseConfigComplete } from '@/lib/firebase';

const completeConfig = {
  apiKey: 'test-api-key-123',
  authDomain: 'flight-test.firebaseapp.com',
  projectId: 'flight-test',
  storageBucket: 'flight-test.firebasestorage.app',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abcdef123456',
};

describe('isFirebaseConfigComplete', () => {
  it('accepts a complete Firebase web config', () => {
    expect(isFirebaseConfigComplete(completeConfig)).toBe(true);
  });

  it('rejects missing required values', () => {
    for (const key of ['apiKey', 'authDomain', 'projectId', 'appId'] as const) {
      expect(isFirebaseConfigComplete({ ...completeConfig, [key]: '' })).toBe(
        false,
      );
      expect(
        isFirebaseConfigComplete({ ...completeConfig, [key]: undefined }),
      ).toBe(false);
    }
  });

  it('rejects the placeholders shipped in .env.example', () => {
    expect(
      isFirebaseConfigComplete({
        apiKey: 'your-firebase-web-api-key',
        authDomain: 'your-project.firebaseapp.com',
        projectId: 'your-project-id',
        appId: 'your-app-id',
      }),
    ).toBe(false);
  });
});
