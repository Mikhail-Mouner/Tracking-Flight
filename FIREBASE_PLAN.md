# Firebase Cloud Save Plan

> **Status:** Implemented with a shared workspace. Remaining manual steps: enable Anonymous Auth in the Firebase console and deploy `firestore.rules`.

## Confirmed decisions
- **Authentication:** Firebase Anonymous Auth (no login UI). It only satisfies Firestore rules; all visitors share one workspace.
- **Data saved:** Flights, notes, active flight, profile, home time zone, demo mode, and the AeroDataBox API key.
- **Local-only data:** Language, theme, and the “include API key in exports” toggle.
- **Storage model:** One shared Firestore document at `shared/tracker`, read and written by every visitor.
- **Manual backup:** JSON export/import remains available.
- **Sync behavior:** Real-time shared subscription, debounced auto-save, transaction rejects stale writes.

> Tradeoffs accepted:
> - Everyone with the link can see and edit or wipe the shared flights.
> - The API key is readable by anyone with the link.
> - Concurrent edits are last-write-wins per document; `activeFlightId` is shared.
> - The shared document cannot be deleted through the app or rules.
> - No app-level offline mirror. Firestore may queue writes during a session, but a reload while offline cannot load data.
> - Firestore documents have a 1 MiB limit.

---

## 1. Firebase setup (one-time, in console)

1. Create a Firebase project and a web app.
2. Enable **Anonymous** sign-in under Authentication.
3. Create a **Firestore** database.
4. Deploy the included `firestore.rules`: any authenticated visitor can read and write `shared/tracker`, deleting it is blocked, and legacy `users/{uid}` documents are read-only for their owner:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /shared/tracker {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null
        && request.resource.data.app == 'ek-flight-tracker'
        && request.resource.data.version == 1;
      allow delete: if false;
    }

    match /users/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if false;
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
  - `loadSharedData`, `subscribeSharedData`, `saveSharedData`, `seedSharedData`.
  - `loadLegacyUserData` for one-time migration from `users/{uid}`.
- `src/lib/cloudPersistence.ts`
  - Debounced (~500 ms) serialized writes.
  - `flush()` and status/error callbacks.
  - Follows the existing `FilePersistence` pattern.

Firestore document shape:

```ts
// shared/tracker
{
  app: 'ek-flight-tracker',
  version: 1,
  settings: SharedSettings, // no language, theme, or includeKeyInExport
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
  - On boot: ensure anonymous auth, then subscribe to `shared/tracker`.
  - If the document exists: `parseSharedData`, merge local preferences, and hydrate.
  - If the document is missing: seed demo data or migrate the newest of legacy `users/{uid}` and `ekflight.data.v1`, create the shared document transactionally, then clear the local legacy copy.
  - Keep language, theme, and the export-key toggle in `localStorage`; never send them to Firestore.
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
    - “Shared workspace / Everyone with the link”.
    - Last synced time.
    - Retry sync button.
    - Warning that everyone with the link can edit the shared flights.
    - Warning that the API key is stored in the shared document.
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
  - Shared load and subscription.
  - Create-only seeding and stale-write rejection.
  - Legacy migration and local-preference splitting.
  - Debounce and serialization.
  - Flush.
  - Error status.
- Update `src/App.test.tsx`:
  - Remove file-mode tests.
  - Assert cloud loading → dashboard.
- Update `SettingsPage` tests for the shared-workspace card, retry, and local-only language.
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
- Anonymous auth requirement.
- Shared workspace behavior and rules.
- Env vars for local and GitHub Pages builds.
- Local vs shared data, migration, and API-key visibility.
- Export/import backup guidance.

---

## Affected files overview

- Config/bootstrap: `package.json`, `.env.example`, `src/vite-env.d.ts`, `firestore.rules`, `firebase.json`
- New cloud layer: `src/lib/firebase.ts`, `src/lib/cloudStorage.ts`, `src/lib/cloudPersistence.ts`
- Store: `src/hooks/StoreProvider.tsx`, `src/hooks/store-context.ts`, `src/hooks/useStore.ts`, `src/types/storage.ts`, `src/lib/storage.ts`
- UI: `src/components/layout/StorageGate.tsx`, `src/components/layout/StorageBanner.tsx`, `src/pages/SettingsPage.tsx`
- i18n/docs: `src/lib/i18n.ts`, `README.md`
- Tests: cloud tests, `src/App.test.tsx`, `SettingsPage` tests, `src/lib/i18n.test.ts`
