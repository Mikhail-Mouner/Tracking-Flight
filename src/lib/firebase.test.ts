import { describe, expect, it } from 'vitest';
import { isFirebaseConfigComplete } from '@/lib/firebase';

const realConfig = {
  apiKey: 'AIzaSyDg_0AJUDKB7bxM5CiauEwGzai1xQFILOk',
  authDomain: 'tracking-flight-c7f2f.firebaseapp.com',
  projectId: 'tracking-flight-c7f2f',
  storageBucket: 'tracking-flight-c7f2f.firebasestorage.app',
  messagingSenderId: '859713097370',
  appId: '1:859713097370:web:ebcc9cd3bbbca431639923',
};

describe('isFirebaseConfigComplete', () => {
  it('accepts a real Firebase web config', () => {
    expect(isFirebaseConfigComplete(realConfig)).toBe(true);
  });

  it('rejects missing required values', () => {
    for (const key of ['apiKey', 'authDomain', 'projectId', 'appId'] as const) {
      expect(isFirebaseConfigComplete({ ...realConfig, [key]: '' })).toBe(false);
      expect(
        isFirebaseConfigComplete({ ...realConfig, [key]: undefined }),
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
