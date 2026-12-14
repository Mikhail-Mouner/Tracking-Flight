import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import type { AppData } from '@/types/settings';
import { t } from '@/lib/i18n';
import { isFirebaseConfigured, getFirebaseAuth, getFirebaseDb } from '@/lib/firebase';

const USERS_COLLECTION = 'users';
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

function cloudDocRef(uid: string) {
  return doc(getFirebaseDb(), USERS_COLLECTION, uid);
}

export async function loadCloudData(uid: string): Promise<AppData | null> {
  const snapshot = await getDoc(cloudDocRef(uid));
  return snapshot.exists() ? (snapshot.data() as AppData) : null;
}

export function subscribeCloudData(
  uid: string,
  onData: (snapshot: CloudSnapshot) => void,
  onError: (error: unknown) => void,
): () => void {
  return onSnapshot(
    cloudDocRef(uid),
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

export async function saveCloudData(uid: string, data: AppData): Promise<void> {
  let cleanData: Record<string, unknown>;
  let serialized: string;
  try {
    serialized = JSON.stringify({ ...data, app: 'ek-flight-tracker' });
    cleanData = JSON.parse(serialized) as Record<string, unknown>;
  } catch {
    throw new Error(t('set.cloud.err.writeFailed'));
  }
  if (new TextEncoder().encode(serialized).length > MAX_DOCUMENT_BYTES) {
    throw new Error(t('set.cloud.err.tooLarge'));
  }

  await setDoc(cloudDocRef(uid), {
    ...cleanData,
    syncedAt: serverTimestamp(),
  });
}

export async function deleteCloudData(uid: string): Promise<void> {
  await deleteDoc(cloudDocRef(uid));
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
