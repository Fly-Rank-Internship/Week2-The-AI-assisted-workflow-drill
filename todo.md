# FeeFlow implementation tasks v1.2
Dependencies are task numbers. Task acceptance boxes track whole slices. See the progress notes for checks already run.

## Foundation

### Task 1: Initialize app and test environment
- Foundation progress: Next.js build and deployment discovery verified, with repeatable migration, schema validation, unique key, and commit/rollback tests on a disposable MongoDB replica set. Android native verification remains open.
- [ ] Acceptance: Backend/web and Android builds run; replica-set integration test commits and rolls back; unique indexes migration succeeds.
- [ ] Verification: npm run build; npm run test:integration; focused tests and build pass.
- Dependencies: None.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 2: Staff login and role guards
- [ ] Acceptance: Admin and accountant online sessions and device enrollment work; forbidden actions return 403; MFA configured for admin before launch.
- [ ] Verification: Auth negative tests; Android login and offline lease tests; focused tests and build pass.
- Dependencies: 1,27.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 3: Student CRUD and archive
- [ ] Acceptance: Admin creates/edits/archives; accountant only sees minimum fields; history retained.
- [ ] Verification: CRUD/role tests; focused tests and build pass.
- Dependencies: 2.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 4: Student credential access
- [ ] Acceptance: Name+code yields own scoped session; generic errors, throttling, rotation and logout enforced.
- [ ] Verification: Cross-student and brute-force tests; focused tests and build pass.
- Dependencies: 3.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

**Checkpoint after task 4**
- [ ] Tests/build pass; manual workflow verified; owner review where financial policy is involved.

## Billing foundation

### Task 5: Session configuration and auto-enrollment
- [ ] Acceptance: Nonoverlapping dates validated; active students enrolled once; new students use join date.
- [ ] Verification: Session start replay and concurrent edit tests; focused tests and build pass.
- Dependencies: 3.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 6: Fee schedule and fixed discounts
- [ ] Acceptance: Effective dates and snapshots; one-time discount applied once; no negative fee.
- [ ] Verification: Fee edge cases and transaction tests; focused tests and build pass.
- Dependencies: 3.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 7: Calendar calculation
- [ ] Acceptance: Anchor clamp, leap year, end-exclusive dates, no drift.
- [ ] Verification: Table-driven unit tests for 28/29/30/31; focused tests and build pass.
- Dependencies: 5.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 8: Invoice generation and retry
- [ ] Acceptance: First complete invoice immediate; scheduler catches missed periods without duplicates; no vacation tuition.
- [ ] Verification: Concurrency, interrupted run, boundary tests; focused tests and build pass.
- Dependencies: 5,6,7.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 9: Bulk fee changes
- [ ] Acceptance: Preview selected individuals, version check, audit and no retroactive rewrite.
- [ ] Verification: Preview/apply conflict tests; focused tests and build pass.
- Dependencies: 6.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

**Checkpoint after task 9**
- [ ] Tests/build pass; manual workflow verified; owner review where financial policy is involved.

## Billing exceptions and migration

### Task 10: Final-period review
- [ ] Acceptance: One draft per partial period; no balance before approval; full/prorated/custom/waived outcomes.
- [ ] Verification: Draft replay, rounding and approval tests; focused tests and build pass.
- Dependencies: 8.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 11: Pause/resume and overlap resolution
- [ ] Acceptance: Paused periods skipped; resume resets anchor; overlap blocks duplicate billing.
- [ ] Verification: Pause boundary and midperiod resume tests; focused tests and build pass.
- Dependencies: 8.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 12: Invoice adjustment and cancellation
- [ ] Acceptance: Unpaid invoice cancel reason retained; paid/pending-linked conflict; rerun cannot regenerate.
- [ ] Verification: Cancellation, adjustment and retry tests; focused tests and build pass.
- Dependencies: 8.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 13: Session edit impact preview
- [ ] Acceptance: Preview digest detects stale change; future schedules update; issued records preserved.
- [ ] Verification: Shorten/extend and concurrent edit tests; focused tests and build pass.
- Dependencies: 10,11,12.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 14: Paper migration workflow
- [ ] Acceptance: Per-student scope/cutoff, source dedupe, opening balances and reconciliation before activation.
- [ ] Verification: Import twice, invalid rows, sample paper comparison; focused tests and build pass.
- Dependencies: 8,12.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

**Checkpoint after task 14**
- [ ] Tests/build pass; manual workflow verified; owner review where financial policy is involved.

## Payment core

### Task 15: Payment recording and queue
- [ ] Acceptance: Accountant creates pending entry; no balance change; rejects invalid/excess amount.
- [ ] Verification: Role and amount validation tests; focused tests and build pass.
- Dependencies: 3,8.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 16: Admin confirmation and allocation
- [ ] Acceptance: Exact manual allocations within balances; atomic invoice/payment/receipt/audit writes; duplicate confirmation safe.
- [ ] Verification: Concurrent confirmation, rollback and replay tests; focused tests and build pass.
- Dependencies: 15.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 17: Reject and reverse payments
- [ ] Acceptance: Reject pending with reason; full reversal restores balances and marks receipt; repeated reversal blocked.
- [ ] Verification: Reversal reconciliation and audit tests; focused tests and build pass.
- Dependencies: 16.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 18: Authorized document generation
- [ ] Acceptance: Unique invoice and receipt docs rendered on demand; historical snapshot and reversal state visible.
- [ ] Verification: PDF fixture and unauthorized download tests; focused tests and build pass.
- Dependencies: 16,17.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

**Checkpoint after task 18**
- [ ] Tests/build pass; manual workflow verified; owner review where financial policy is involved.

## Experience and reporting

### Task 19: Student mobile dashboard and history
- [ ] Acceptance: Balance, monthly rate and next billing date visible; small issue indicator links to history; documents accessible outside home; no Pay Now; no cross-student access.
- [ ] Verification: Playwright student flows; focused tests and build pass.
- Dependencies: 4,18.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 20: Android staff dashboard and navigation
- [ ] Acceptance: Local cached review queues, totals, student and payment quick actions; accountant subset; durable offline student/payment submissions; sync status and conflicts.
- [ ] Verification: Android instrumented staff flows; focused tests and build pass.
- Dependencies: 10,13,16,28,29.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 21: Reports and annual statements
- [ ] Acceptance: Cash received and invoice-period reports distinguished; opening/closing balances reconcile; CSV/PDF.
- [ ] Verification: Golden financial fixtures and export tests; focused tests and build pass.
- Dependencies: 14,17,18.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 22: Student PWA and Android accessibility
- [ ] Acceptance: Student manifest, safe areas, 44px touch controls, no private web caches; Android accessible touch targets and encrypted local data.
- [ ] Verification: Student PWA iOS/Android and signed Android APK install, accessibility checks; focused tests and build pass.
- Dependencies: 19,20,21.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

**Checkpoint after task 22**
- [ ] Tests/build pass; manual workflow verified; owner review where financial policy is involved.

## Release gates

### Task 23: Security and operational hardening
- [ ] Acceptance: MFA, CSRF, rate limits, audit, secrets and authenticated scheduler tested.
- [ ] Verification: Threat model and authorization suite; focused tests and build pass.
- Dependencies: 22.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 24: Backup and restore
- [ ] Acceptance: Encrypted independent backup restored into isolated DB; reconciliation identical.
- [ ] Verification: Restore drill and documented RPO/RTO; focused tests and build pass.
- Dependencies: 23.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 25: Load and recovery tests
- [ ] Acceptance: 500 students billed once, target under five minutes; interrupted jobs recover; no negative balance.
- [ ] Verification: Synthetic load, retry and race tests; focused tests and build pass.
- Dependencies: 23.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

### Task 26: Pilot and release
- [ ] Acceptance: Compliant host selected, paper records reconciled, owner accepts defaults, pilot signed off.
- [ ] Verification: Build/test suite and manual pilot checklist; focused tests and build pass.
- Dependencies: 24,25,30,31,35.
- Scope: focused slice; likely module, validation, UI (where applicable), and tests.

**Checkpoint after task 26**
- [ ] Tests/build pass; manual workflow verified; owner review where financial policy is involved.

## Android-specific tasks (execute by dependencies, not numbering)
### Task 27: Offline architecture spike (before task 2)
- Foundation progress: Developer-only synthetic fixture browser and atomic edit/outbox statement are in place. Host SQLite persistence and rollback passed. Device, replay, and benchmark checks remain open.
- [ ] Acceptance: Owner approves offline scope; encrypted Expo SQLite/SQLCipher prototype with 500 synthetic students, durable outbox, process-death recovery and measured PRD latency targets.
- [ ] Verification: Android instrumented tests and representative device benchmark; no production data.
- Dependencies: 1.
### Task 28: Scoped synchronization foundation
- [ ] Acceptance: Device auth/lease, consistent snapshot, ordered changes/tombstones, atomic cursor, role scope and idempotent operation receipt; rebootstrap preserves queue.
- [ ] Verification: Contract tests, replica-set rollback, cursor expiry, revoked role, duplicate replay and payload mismatch.
- Dependencies: 2,3,27.
### Task 29: Offline student and pending payment submissions
- [ ] Acceptance: Atomic local save/outbox, client UUID mapping, dependency ordering, conflict inbox, reconnect and retry; no offline final confirmation or official receipt.
- [ ] Verification: Airplane mode, kill/restart, competing devices, lost response, stale balance, replay and portal consistency tests.
- Dependencies: 15,16,28.
### Task 30: Android release security and recovery
- [ ] Acceptance: Signed APK/update path, encrypted storage, local unlock/lease, revocation, schema upgrade preserves outbox, documented device-loss limitations.
- [ ] Verification: Real-device install/update, security and recovery drill.
- Dependencies: 20,23,29.
### Task 31: Offline pilot and performance
- [ ] Acceptance: PRD p95 latency gates measured on representative hardware; staff complete offline entry and reconnect workflow; desktop needs reviewed; no duplicate or lost accepted records.
- [ ] Verification: 500-student benchmark, airplane mode, conflicting devices, scheduler catch-up, reconciliation and owner sign-off.
- Dependencies: 20,25,29.

## v1.2 continuous backup tasks
### Task 32: Persistent deployment setup
- [ ] Acceptance: Operator configures MongoDB URI server-side; admin enters HTTPS API URL once; verify identity/TLS/version, persist across restart/update; no raw DB credentials on phone; accountant cannot change destination.
- [ ] Verification: Invalid URL, wrong identity, failed authentication, restart and secure storage tests.
- Dependencies: 2,27.
### Task 33: Every-change backup and reconnect
- [ ] Acceptance: Every local business mutation atomically writes durable outbox or draft backup event; foreground immediate dispatch and reconnect <=2 s target; WorkManager recovery, durable acknowledgments, status and retry; no duplicate ledger writes or draft publication.
- [ ] Verification: Mutation coverage, process death, lost acknowledgment, airplane mode, force-stop/relaunch, concurrent writes and draft restore tests.
- Dependencies: 28,29,32.
### Task 34: Destination change and restore
- [ ] Acceptance: Admin reauthenticates; old queue drained or switch blocked; identity mismatch requires controlled migration; failed switch preserves old config; replacement device restores acknowledged records/drafts; independent backup reconciles.
- [ ] Verification: Wrong destination, pending queue, rollback, replacement device and isolated cloud restore drills.
- Dependencies: 24,30,33.
### Task 35: Continuous backup release gate
- [ ] Acceptance: Real-device performance, sync status, every-change coverage and recovery signed off; documented background limitations and unsynced loss risk.
- [ ] Verification: End-to-end pilot including reconnect and student portal consistency.
- Dependencies: 31,34.
