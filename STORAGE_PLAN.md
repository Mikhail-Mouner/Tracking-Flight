# Storage Plan — Selectable browser `localStorage` vs. real file

## Confirmed decisions
- **Auto-sync** to a user-chosen JSON file via the File System Access API (Chromium desktop).
- **Prompt on every switch**: Copy (keep source) or Move (true move + warning).
- **Unsupported browsers**: file option disabled with a clear hint.
- **File mode keeps a localStorage safety mirror** (except after an explicit Move, which disables it).
- **Files are never deleted** by the app; Move only detaches/clears the app's connection.
- **API key is written to the data file** (UI warns about this).

## Architecture
- `localStorage` stays the default and remains the **mirror/backup** in file mode.
- A device-level config key decides the backend *before* async file access:
  - `ekflight.storage.v1` → `{ mode: 'local' | 'file', fileName?, mirror: boolean }`.
- The file is the primary store; the mirror allows instant paint, crash recovery, and reload when permission is pending.
- The chosen `FileSystemFileHandle` is persisted in **IndexedDB** (structured-cloneable; cannot go in localStorage).
- Startup: render from the mirror immediately, then hydrate from the file; if there is no mirror, gate the UI until the file resolves.
- Newer-wins reconciliation: compare `updatedAt` between mirror and file so debounced/unsaved edits aren't lost.
- No new dependencies.

## New files
- `src/types/storage.ts` — `StorageMode`, `FileStorageStatus`, `StorageConfig`.
- `src/types/file-system-access.d.ts` — global augmentations for `showSaveFilePicker`, `showOpenFilePicker`, `queryPermission`, `requestPermission` (verified missing from TS `lib.dom`; `FileSystemFileHandle`/`createWritable` exist).
- `src/lib/storageConfig.ts` — read/write/sanitize `ekflight.storage.v1`.
- `src/lib/fileSystemAccess.ts` — support detection, pickers, read (5 MB cap + JSON parse), write (`createWritable`), permission query/request, error mapping (cancel, missing, denied).
- `src/lib/fileHandleStore.ts` — IndexedDB `ekflight` / `handles` / `data-file` with in-memory fallback when `indexedDB` is unavailable (keeps jsdom tests working).
- `src/lib/filePersistence.ts` — debounced (~500 ms) serialized writes, mirror-first save, status/error callback, `flush()`, `attach/detach`.
- `src/components/layout/StorageBanner.tsx` — app-wide banner for needs-permission / missing / error / unsupported, with Reconnect + Open settings.

## Changed files
- `src/lib/storage.ts`
  - Add `STORAGE_KEY`, `LANG_KEY = 'ekflight.language'`.
  - Extract `parseAppData(raw): AppData` from `loadAppData` (reused by file reads; accepts both `AppData` and `ExportEnvelope` shapes).
  - Add language preference read/write for early paint.
- `index.html`
  - Early script reads `ekflight.language` first, falls back to the data mirror (fixes language in Move/no-mirror mode).
- `src/hooks/StoreProvider.tsx`
  - Keep sync mirror init; add async file hydration, a `hydratedRef`, and a dirty/newer-wins guard.
  - Persist through the right backend; flush on switch and `pagehide`/`visibilitychange`.
  - Add storage state/actions to context; gate rendering only when file mode has no mirror.
  - Add `writeLanguagePreference` in the language effect.
- `src/hooks/store-context.ts`
  - Add `storage` state (`mode`, `status`, `fileName`, `mirror`, `error`, `supported`).
  - Add actions: `connectStorageHandle(handle, { source: 'current' | 'file', action: 'copy' | 'move' })`, `reconnectStorageFile()`, `disconnectStorageFile(action)`, `flushStorage()`.
- `src/hooks/useStore.ts` — add `useStorage()`.
- `src/pages/SettingsPage.tsx`
  - New "Where your data is saved" card (same styling as theme/language selectors).
  - Local/File options; File disabled + hint when unsupported.
  - File actions: Create new file…, Open existing file…, Reconnect, Change file, Stop using file.
  - Show filename, status badge, and the API-key warning.
  - Dialogs:
    - Switch Copy/Move (with Move warning: clears browser copy/turns off mirror; file behavior explained).
    - Existing file has data → "Load this file" vs "Replace it with current data", with flight count/date summary.
    - Error/needs-permission fallback options.
  - Existing export/import and clear dialogs untouched.
- `src/lib/i18n.ts` — add EN + AR keys (`set.storage.*`, `banner.storage.*`, toasts, statuses, dialogs); update `set.privacy.desc` and backup descriptions to be storage-aware.
- `src/App.test.tsx` / new tests — mocks and coverage (below).
- `README.md`, `PLAN.md` — document file mode, browser support, permission re-grant, and Move semantics.

## Switching semantics
- **Local → File (Copy)**: write current data → keep `DATA_KEY`, mirror on.
- **Local → File (Move)**: write and verify file **first** → clear `DATA_KEY`, mirror off; warn about no automatic browser backup.
- **File → Local (Copy)**: ensure mirror is current → mode local, keep handle link so "Reconnect last file" works; file untouched.
- **File → Local (Move)**: ensure mirror is current → mode local, delete handle from IndexedDB; file left on disk untouched.
- **Reconnect**: if in-memory data is newer than the file, write it; otherwise load the file. Toast reports the direction.
- **Existing file open**: validate via `parseAppData`; invalid/future-version files show an error and are not overwritten silently.

## Edge cases covered
- Permission returns `prompt` after browser restart → banner + Reconnect (user-gesture `requestPermission`).
- File deleted/moved → `missing` status, mirror fallback, offer another file or browser storage.
- Unsupported browser with file config → `unsupported` banner; no data cleared; offer switch to browser storage.
- No mirror + file unavailable → dedicated reconnect gate instead of showing empty data.
- User cancels picker → no state change.
- Write failure → file error status, mirror preserved, deduped toast.
- File mode does not delete user files; API cache stays in localStorage (ephemeral, documented).
- Multi-tab simultaneous file writes are out of scope (documented limitation).

## Tests
- `src/lib/storageConfig.test.ts` — config round-trip, defaults, malformed values.
- `src/lib/fileSystemAccess.test.ts` — support detection, read/write with mocked handles, size/JSON errors, permission states.
- `src/lib/fileHandleStore.test.ts` — IndexedDB fallback put/get/delete.
- `src/lib/filePersistence.test.ts` — debounce/serialization, mirror-first, flush, Move disables mirror, error callback (fake timers).
- `src/lib/storage.test.ts` — `parseAppData` valid/malformed/export-envelope, active-flight derivation.
- `src/pages/SettingsPage.storage.test.tsx` — file option disabled in jsdom, status/filename rendering, dialog flows (picker mocked).
- Extend `src/App.test.tsx` — file config with no handle still loads; mirror hydration; no regression to language persistence.
- Extend `src/lib/i18n.test.ts` — storage keys exist in both dictionaries.

## Verification
- `npm run typecheck`, `npm run lint`, `npm run test:run`, `npm run build`.
- Manual Chrome/Edge: create file, edit → verify disk write, reload + reconnect, Copy/Move both directions, revoke permission, delete file, unsupported browser (Safari/Firefox) shows disabled option.

## Risks / limitations
- File mode is Chromium-desktop only; disabled elsewhere.
- Re-granting permission may be required after restart (unavoidable with this API).
- Last-second writes before tab close are best-effort (debounce + pagehide flush).
- API key is stored in the file (explicit choice).
- Move with mirror off has no automatic browser backup; warned.

No open questions — ready to implement.
