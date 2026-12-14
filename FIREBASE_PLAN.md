# Firebase Cloud Save Plan

> **Status:** Implemented. Remaining manual steps: fill in real Firebase env values and deploy `firestore.rules`.

## Confirmed decisions
- **Authentication:** Firebase Anonymous Auth (no login UI).
- **Data saved:** Full app data, including the AeroDataBox API key.
- **Storage model:** Firebase is the only app-data store. Existing browser/file storage is replaced.
- **Manual backup:** JSON export/import remains available.
- **Sync behavior:** Firestore document per anonymous user, debounced auto-save, newer-wins reconciliation.

> Tradeoffs accepted:
> - Clearing browser data creates a new anonymous account; old cloud data becomes unreachable without the original UID.
> - No app-level offline mirror. Firestore may queue writes during a session, but a reload while offline cannot load data.
> - The API key is stored in Firestore and is visible to project admins and anyone with the anonymous UID.
> - Firestore documents have a 1 MiB limit.

---

## 1. Firebase setup (one-time, in console)

1. Create a Firebase project and a web app.
2. Enable **Anonymous** sign-in under Authentication.
3. Create a **Firestore** database.
4. Add Firestore rules so each anonymous user can only access their own document:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

5. Add environment values (replace the current Supabase values in `.env`):

```bash
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

6. Ensure the same `VITE_FIREBASE_*` values are present when building for GitHub Pages.

---

## 2. Dependencies and config

- Add `firebase` to `package.json`.
- Update `src/vite-env.d.ts` with the six `VITE_FIREBASE_*` types.
- Add `.env.example` with placeholder Firebase values.
- Update `.gitignore` if needed.
- Add `firestore.rules` and optionally `firebase.json`.
- Remove the empty `supabase/` folder and Supabase env values.

---

## 3. New Firebase layer

- `src/lib/firebase.ts`
  - Lazy `initializeApp`, `getAuth`, `getFirestore`.
  - Expose `isFirebaseConfigured()`.
- `src/lib/cloudStorage.ts`
  - Anonymous sign-in.
  - `loadCloudData`, `subscribeCloudData`, `saveCloudData`, `deleteCloudData`.
- `src/lib/cloudPersistence.ts`
  - Debounced (~500 ms) serialized writes.
  - `flush()` and status/error callbacks.
  - Follows the existing `FilePersistence` pattern.

Firestore document shape:

```ts
// users/{uid}
{
  app: 'ek-flight-tracker',
  version: 1,
  settings: Settings,
  flights: TrackedFlight[],
  activeFlightId: string | null,
  seededDemo: boolean,
  updatedAt: string,
  syncedAt: Timestamp
}
```

---

## 4. Replace storage architecture

- `src/types/storage.ts`
  - Simplify to:
    - `mode: 'cloud'`
    - `status: 'connecting' | 'connected' | 'error'`
    - optional `uid`, `lastSyncedAt`, `error`

- `src/hooks/StoreProvider.tsx`
  - On boot: ensure anonymous auth, then subscribe to `users/{uid}`.
  - If the document exists: `parseAppData` and hydrate.
  - If the document is missing: seed demo data or migrate existing `ekflight.data.v1` from localStorage, write it to Firestore, then clear the local copy.
  - Save local changes through the debounced cloud writer.
  - On remote snapshot: apply only if newer by `updatedAt`; ignore echoes and older writes.
  - Flush on `pagehide` and `visibilitychange`.
  - Replace file hydration/connect/disconnect logic with `retryCloud()` and `flushStorage()`.

- `src/hooks/store-context.ts` and `src/hooks/useStore.ts`
  - Remove file actions.
  - Expose cloud state, `retryCloud`, and `flushStorage`.

- `src/lib/storage.ts`
  - Keep `parseAppData`, defaults, theme/language preference keys, and legacy data read for one-time migration.
  - Remove normal local-data saving.

- Keep `src/lib/exportImport.ts` unchanged as the manual backup path.

---

## 5. UI changes

- `src/components/layout/StorageGate.tsx`
  - Cloud connection gate: “Connecting to cloud…”, error message, and Retry.

- `src/components/layout/StorageBanner.tsx`
  - Cloud sync error banner with Retry / Settings.

- `src/pages/SettingsPage.tsx`
  - Replace the local/file storage card with a **Cloud sync** card:
    - Status badge.
    - Anonymous account ID (shortened) with copy button.
    - Last synced time.
    - Retry sync button.
    - Warning that the anonymous account is tied to this browser and clearing site data loses access.
    - Note that the API key is stored in Firestore.
  - Remove file pickers, Copy/Move dialogs, and file imports.
  - Keep export/import.

- `src/lib/i18n.ts`
  - Add EN + AR cloud keys.
  - Remove obsolete file-storage copy.
  - Update privacy text because data is now sent to Firebase.

---

## 6. Remove obsolete file-storage code

Delete:

- `src/lib/fileSystemAccess.ts` + test
- `src/lib/fileHandleStore.ts` + test
- `src/lib/filePersistence.ts` + test
- `src/lib/storageConfig.ts` + test
- `src/types/file-system-access.d.ts`
- File-specific `src/pages/SettingsPage.storage.test.tsx` (replace with cloud test)
- Empty `supabase/` folder

---

## 7. Tests

- Mock the Firebase layer in tests.
- New `cloudStorage` / `cloudPersistence` tests:
  - Auth failure.
  - Missing document seeding.
  - Remote load.
  - Debounce and serialization.
  - Flush.
  - Error status.
- Update `src/App.test.tsx`:
  - Remove file-mode tests.
  - Assert cloud loading → dashboard.
- Update `SettingsPage` tests for the cloud card, UID, retry, and warning.
- Update `src/lib/i18n.test.ts` for new cloud keys.
- Run:
  - `npm run typecheck`
  - `npm run lint`
  - `npm run test:run`
  - `npm run build`

---

## 8. Documentation

Update `README.md` with:

- Firebase project setup.
- Anonymous auth limitation.
- Firestore rules.
- Env vars for local and GitHub Pages builds.
- Cloud-only behavior.
- Export/import backup guidance.

---

## Affected files overview

- Config/bootstrap: `package.json`, `.env.example`, `src/vite-env.d.ts`, `firestore.rules`, `firebase.json`
- New cloud layer: `src/lib/firebase.ts`, `src/lib/cloudStorage.ts`, `src/lib/cloudPersistence.ts`
- Store: `src/hooks/StoreProvider.tsx`, `src/hooks/store-context.ts`, `src/hooks/useStore.ts`, `src/types/storage.ts`, `src/lib/storage.ts`
- UI: `src/components/layout/StorageGate.tsx`, `src/components/layout/StorageBanner.tsx`, `src/pages/SettingsPage.tsx`
- i18n/docs: `src/lib/i18n.ts`, `README.md`
- Tests: cloud tests, `src/App.test.tsx`, `SettingsPage` tests, `src/lib/i18n.test.ts`
