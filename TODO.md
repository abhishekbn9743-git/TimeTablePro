# TODO (Persistence & Production-grade reliability)

## Step 1 — Repo understanding & checks
- [x] Identified current persistence behavior (MongoDB-backed pages, timetable upsert, slot update).
- [x] Found state-reset / overwrite risks: TimeSlots bulkUpdate deletes then inserts (non-atomic), missing timetable update validation/consistency guards.

## Step 2 — Backend reliability upgrades (approved)
- [x] Make `TimeSlot` bulkUpdate atomic using MongoDB transactions.
- [ ] Add server-side validation & consistent update logic for `Timetable.updateSlot`.
- [ ] Add generation modes: preserve existing vs regenerate/overwrite explicitly.

## Step 3 — Add persistent Settings module (approved)
- [x] Create `server/models/Setting.js`.
- [x] Create `server/controllers/settingsController.js`.
- [x] Create `server/routes/settings.js`.
- [x] Mount settings route in `server/index.js`.
- [x] Create `client/src/pages/Settings.jsx`.
- [x] Wire Settings into navigation/layout.
- [x] Add `settingsApi` to `client/src/api/index.js`.

## Step 4 — Frontend consistency & UX (approved)
- [ ] Prevent stale timetable state updates (latest request wins / request id).
- [ ] Ensure all mutations refetch from DB; avoid overwriting UI with older responses.
- [ ] Add/standardize loading indicators and success/error notifications for new Settings.
- [ ] Ensure duplicate submissions are blocked at UI action level.

## Step 5 — Testing
- [ ] Manual test matrix: refresh, browser restart, logout/login, server restart.
- [ ] Timetable: generate-preserve, edit slot persistence, regenerate overwrite, clear-all.
- [ ] TimeSlots: save, refresh correctness, and ensure no partial disappearance.

