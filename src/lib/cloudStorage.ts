import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import type { SharedAppData } from '@/types/settings';
import { t } from '@/lib/i18n';
import { isFirebaseConfigured, getFirebaseAuth, getFirebaseDb } from '@/lib/firebase';

const USERS_COLLECTION = 'users';
const SHARED_COLLECTION = 'shared';
const SHARED_DOC_ID = 'tracker';
const MAX_DOCUMENT_BYTES = 900_000;

export interface CloudSnapshot {
  data: unknown | null;
  fromCache: boolean;
  hasPendingWrites: boolean;
}

function waitForStoredUser(): Promise<User | null> {
  const auth = getFirebaseAuth();
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe();
        resolve(user);
      },
      () => {
        unsubscribe();
        resolve(null);
      },
    );
  });
}

export async function ensureAnonymousUser(): Promise<User> {
  if (!isFirebaseConfigured()) {
    throw new Error(t('set.cloud.err.notConfigured'));
  }

  const auth = getFirebaseAuth();
  const stored = await waitForStoredUser();
  if (stored) return stored;

  const credential = await signInAnonymously(auth);
  return credential.user;
}

function legacyDocRef(uid: string) {
  return doc(getFirebaseDb(), USERS_COLLECTION, uid);
}

function sharedDocRef() {
  return doc(getFirebaseDb(), SHARED_COLLECTION, SHARED_DOC_ID);
}

export async function loadLegacyUserData(uid: string): Promise<unknown | null> {
  const snapshot = await getDoc(legacyDocRef(uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function loadSharedData(): Promise<SharedAppData | null> {
  const snapshot = await getDoc(sharedDocRef());
  return snapshot.exists() ? (snapshot.data() as SharedAppData) : null;
}

export function subscribeSharedData(
  onData: (snapshot: CloudSnapshot) => void,
  onError: (error: unknown) => void,
): () => void {
  return onSnapshot(
    sharedDocRef(),
    (snapshot) => {
      onData({
        data: snapshot.exists() ? snapshot.data() : null,
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      });
    },
    onError,
  );
}

function serializableSharedData(data: SharedAppData): Record<string, unknown> {
  let serialized: string;
  try {
    serialized = JSON.stringify({
      ...data,
      app: 'ek-flight-tracker',
    });
  } catch {
    throw new Error(t('set.cloud.err.writeFailed'));
  }

  if (new TextEncoder().encode(serialized).length > MAX_DOCUMENT_BYTES) {
    throw new Error(t('set.cloud.err.tooLarge'));
  }

  return JSON.parse(serialized) as Record<string, unknown>;
}

export async function saveSharedData(data: SharedAppData): Promise<void> {
  const payload = serializableSharedData(data);
  const next = {
    ...payload,
    syncedAt: serverTimestamp(),
  };

  await runTransaction(getFirebaseDb(), async (transaction) => {
    const snapshot = await transaction.get(sharedDocRef());
    const current = snapshot.exists()
      ? (snapshot.data() as { updatedAt?: unknown }).updatedAt
      : null;
    if (
      typeof current === 'string' &&
      new Date(current).getTime() > new Date(data.updatedAt).getTime()
    ) {
      return;
    }
    transaction.set(sharedDocRef(), next);
  });
}

export async function seedSharedData(data: SharedAppData): Promise<boolean> {
  const payload = serializableSharedData(data);
  return runTransaction(getFirebaseDb(), async (transaction) => {
    const snapshot = await transaction.get(sharedDocRef());
    if (snapshot.exists()) return false;
    transaction.set(sharedDocRef(), {
      ...payload,
      syncedAt: serverTimestamp(),
    });
    return true;
  });
}

function firebaseCode(error: unknown): string | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
  ) {
    return (error as { code: string }).code;
  }
  return null;
}

export function cloudErrorMessage(error: unknown): string {
  const code = firebaseCode(error);
  switch (code) {
    case 'auth/operation-not-allowed':
      return t('set.cloud.err.anonymousDisabled');
    case 'auth/network-request-failed':
      return t('set.cloud.err.network');
    case 'auth/too-many-requests':
      return t('set.cloud.err.rateLimited');
    case 'auth/configuration-not-found':
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid':
      return t('set.cloud.err.configurationNotFound');
    case 'auth/unauthorized-domain':
      return t('set.cloud.err.unauthorizedDomain');
    case 'permission-denied':
      return t('set.cloud.err.permission');
    case 'unavailable':
      return t('set.cloud.err.offline');
    case 'resource-exhausted':
      return t('set.cloud.err.quota');
    default:
      break;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string' &&
    (error as { message: string }).message
  ) {
    return (error as { message: string }).message;
  }
  return t('set.cloud.err.generic');
}
