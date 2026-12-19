# Implementation plan v1.2
Supersedes v1.1 and original v0.1 plan (same project, no implemented tasks reported). Review docs/PRD.md and docs/architecture.md before coding. No source repository supplied. Proposed stack: Next.js/TypeScript, MongoDB Atlas/Mongoose, Zod, student PWA, TypeScript/React Native Android staff app with Expo, Expo SQLite with SQLCipher, Expo SecureStore, Expo Background Task, PDF, scheduled job, Vitest/Playwright. Build vertical slices, test financial behavior first. Keep one modular monolith and a real replica-set test database. No payment gateway or groups.

## Delivery order
1. Confirm Android-first scope and offline boundaries; prototype encrypted local storage, durable outbox and sync against backend. Then foundation, staff authorization, student CRUD and secure lookup.
2. Sessions, fee history, enrollment and calendar engine; first invoice and automated retries.
3. Exceptions: final drafts, pauses, cancellations, fee corrections, session changes and migration.
4. Payments and receipts with transactional approval, manual allocation and reversal.
5. Student web experience and reports; Android staff screens, offline queue and synchronization; accessibility.
6. Security, reconciliation, backups, load and pilot.

Checkpoints after each phase: tests/build green, negative authorization cases pass, manual workflow demonstrated, owner review of financial policies. Use fixtures before real records. Prove sync contracts before building staff screens. Parallelize UI mockups and pure calendar tests once contracts agreed; sequence financial mutations with schema/index changes. Hosting selection is a deployment gate, not a promise of zero cost. No timeline commitment.

## Risks
- Double charge at resume or session edits: reject overlap, explicit resolution.
- Lost billing job: idempotent period keys and recovery cursor, operational visibility.
- Payment race: conditional invoice updates inside transaction; replay tests.
- Paper data duplication: per-student cutoff, dry run, source keys, reconciliation.
- Privacy: no public lookup, scoped session, rate limits and generic errors.
- Free-tier limitations: verify terms, storage, cron, backup and restore before live use.
- PWA differences: test real iOS Safari home-screen and Android Chrome, no private caches.

## Deployment gate
Confirm owner acceptance of proposed defaults in PRD; validate sample paper data, policy decisions and financial outputs. Choose compliant host, scheduler, database tier, backup destination and retention, secure secrets, TLS, MFA. Demonstrate one complete pilot billing cycle including pause and payment reversal. Do not import real records before sign-off on restore/security.

## Android delivery gates
- Prototype with synthetic data: 500 students, offline cold start/search/save, kill/restart, replay and conflicting edits. Do not proceed to full Android UI until these pass.
- Build role-scoped snapshot/change feed and idempotent operation replay alongside backend student/payment services. Keep financial finalization online and test server invariants independently.
- Deliver Android staff app with minimal Apple-inspired visual design, sync status and conflict inbox; student web dashboard remains minimal. No duplicate full staff web frontend in initial release.
- Pilot signed APK distribution, update/rollback and schema migration, device enrollment/revocation, local encryption, recovery of queued entries and actual low-end device timings. Confirm desktop import/report workflow with owner; add limited online desktop tools only if needed.
- Risks: stale balances and offline authorization, unsynced device loss, background scheduling limits, sync conflicts and extra Android maintenance. Mitigate via provisional status, explicit online finalization, durable outbox, scoped leases and foreground sync. No implementation or benchmark results yet.

## v1.2 delivery additions
Before full UI, implement persistent deployment setup and validate the operator's HTTPS URL against the configured MongoDB-backed service. Prove atomic local mutation/outbox coverage, immediate foreground dispatch, durable reconnect retries, draft backup and restore, and destination isolation. Keep server-only financial finalization and independent backups. Add setup and backup status screens to staff UI. Release requires real-device restart, airplane mode, force-stop recovery, lost acknowledgment, wrong URL, destination switch and replacement-device restore tests. Foreground reconnect dispatch target is two seconds on usable connectivity; background execution cannot be guaranteed instantaneous. Raw MongoDB URI entry is deliberately replaced with backend URL entry for security; operator must provision the backend. No code or tests completed.
