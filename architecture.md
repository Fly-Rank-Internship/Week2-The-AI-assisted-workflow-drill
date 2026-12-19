# Technical specification v1.2 — Android offline-first + MongoDB modular monolith

## Chosen technology stack

| Layer | Technology |
|---|---|
| Admin Android app (first release) | TypeScript, React Native and Expo. Use a custom development build for integration testing and a standalone Android build for staff. Expo Go is for UI previews with synthetic data. Use Android-native navigation and accessibility with the visual style defined in the PRD. |
| On-device storage | Expo SQLite with SQLCipher enabled in the native build. Protect the database key using Expo SecureStore backed by Android Keystore. Cached reads and eligible writes run locally. |
| Sync | Versioned HTTPS JSON API, a durable SQLite outbox, immediate foreground sync and Expo Background Task for deferred retries on Android. |
| Backend | One Next.js application on the Node.js runtime, using TypeScript, Zod and Mongoose with a MongoDB Atlas replica set. Use vetted staff authentication with admin MFA, a trusted billing scheduler and on-demand PDF rendering. |
| Student website (after the admin app) | Read-only Next.js/React PWA with Tailwind CSS. Server-side pages use the same backend services as the staff API. The student's private session scopes reads and document downloads to their own records. The PWA caches only the public shell. |
| Backup and recovery | Upload changes and drafts through the backend and show them as synced after server acknowledgment. Maintain separate encrypted, versioned server backups and test restoring them. |
| Testing and performance | Android device integration tests and release-build startup, scrolling, search and save benchmarks. Use Vitest for backend tests, a real MongoDB replica set for transaction tests, and Playwright for the student portal. |

## Architecture

The Android app connects to the configured HTTPS backend. MongoDB credentials stay on the server. The backend finalizes financial changes and is the source of truth for student balances and receipts. The scheduler calls an authenticated job endpoint or runs within a trusted worker. Store date-only strings as YYYY-MM-DD in the Asia/Karachi business timezone, timestamps in UTC, and money in integer paisa with safe integer range validation. Store unbounded financial history in separate collections.

## Android performance, sync and UI

- **Performance.** Read cached screens through indexed, asynchronous SQLite queries. Render only visible rows in long student and payment lists, and keep sync processing off the interaction path. Benchmark a release build on a representative low-end Android phone with 500 synthetic students and realistic invoice and payment histories. Targets are a cold cached dashboard within 2 seconds, warm dashboard and search within 200 ms at p95, and a durable local save within 300 ms at p95. Measure scrolling and screen transitions on the same device. These targets are unverified until device testing.
- **Sync and recovery.** Save each eligible local change and its upload request in the same encrypted SQLite transaction. Start sync on an online save, foreground reconnect, app launch or resume. Target foreground reconnect dispatch within 2 seconds of usable connectivity and measure server acknowledgment separately. Expo Background Task provides deferred retries through Android WorkManager. Android chooses when tasks run and force-stop can defer retries until the app is reopened. Retain queued entries across restarts and reuse stable operation IDs when retrying a lost acknowledgment. Keep independent encrypted, versioned server backups for disaster recovery.
- **Staff experience.** Use native screen transitions, consistent typography, accessible touch targets, and restrained motion and haptics. Prioritize the student search, balance and payment-entry flow. Show whether an entry is saved on this phone, synced to the server, or confirmed as a payment. Surface last successful sync, pending count, conflicts and manual retry without interrupting eligible local saves.
- **Builds.** Use Expo Go for visual previews with synthetic data. Use a custom Expo build to validate SQLCipher, secure key access, background sync and restart recovery. Use a release build for performance measurements.

## Collections and indexes (logical schema)
All IDs ObjectId unless noted. Timestamps and version on mutable entities, required references validated in services. Monetary fields integer paisa. Unique indexes created via migrations before accepting writes. Use MongoDB schema validation in addition to Mongoose.

| Collection | Fields (key fields) | Indexes |
|---|---|---|
| students | name, normalizedName, studentNo, codeHash, accessVersion, state, contact?, notes? | unique studentNo; normalizedName; state |
| staff | authSubject, role, active | unique authSubject |
| sessions | title, startDate, endExclusive, version, lifecycle | startDate/endExclusive |
| enrollments | studentId, sessionId, joinedDate, state, anchorDay, nextPeriodStart, version | unique studentId+sessionId; state+nextPeriodStart |
| billingPauses | enrollmentId, start, endExclusive?, reason, actor | enrollmentId+start |
| feeHistory | studentId, effectiveDate, baseFee, permanentDiscount, actor | unique studentId+effectiveDate (version edits audited) |
| invoices | studentId, enrollmentId?, sessionId?, kind tuition/opening, periodStart?, periodEndExclusive?, invoiceNo?, state draft/issued/cancelled, originalFee, discountSnapshot, originalNet, adjustedNet, paidAmount, version, issuedAt?, source | partial unique enrollmentId+periodStart for tuition; unique invoiceNo where set; studentId+state; sessionId+periodStart; unique migration source key where set |
| discounts | studentId, targetPeriod/invoice, amount, appliedInvoiceId?, reason | studentId+targetPeriod; unique id; atomic single use |
| payments | studentId, amount, receivedDate, method, reference?, status, recordedBy, confirmedBy?, confirmedAt?, version, requestKey | unique requestKey; studentId+status; receivedDate+status; reference lookup |
| paymentAllocations | paymentId, invoiceId, amount, reversalId? | unique paymentId+invoiceId; invoiceId |
| receipts | paymentId, receiptNo, immutable snapshot, templateVersion, reversalStatus | unique paymentId; unique receiptNo |
| adjustments | invoiceId, delta, kind, reason, actor, before/after, effectiveDate, requestKey | invoiceId+createdAt; unique requestKey |
| reversals | paymentId, reason, actor, externalRefundNote?, createdAt | unique paymentId for full reversal |
| billingRuns | runId, startedAt, completedAt, state, cursor, failures, metrics | unique runId; state+startedAt |
| migrations | batchId, cutoff, source keys, approval state, reconciled totals, actor | unique batchId |
| auditLogs | actor, action, entityType, entityId, before/after safe subset, reason, timestamp, requestKey | entityType+entityId+timestamp; timestamp |
| settings | institution, timezone, branding, schemaVersion | singleton unique key |

One-time discount targeting and opening-balance dedupe must be verified in integration tests. Opening balance invoice uses a migration source key, not a teaching-period key. Session non-overlap is a cross-document invariant: serialize edits via shared version/lock inside transaction. Store no plaintext access code, no unbounded receipt PDFs. Generate invoice/receipt numbers uniquely; use sequence counters only if sequential numbering needed; gaps acceptable (proposed).

## Core operations
Billing: select active or missed eligible enrollment periods, derive next end from original anchor, clamp to session end for last draft, resolve fee effective at start, skip pause interval, atomically insert period identity and advance cursor; retry on duplicate/transaction error with deterministic outcome. Cancelled periods never regenerate. Session auto-enrollment idempotent, recover missed start. Review conflicts (overlap, expired session, migrated dates) instead of charging incorrectly.
Confirm payment: validate role, pending version, positive amount, same student issued invoices, no excess, unique allocations and exact total. In transaction conditionally update each invoice version and balance, mark payment confirmed, insert allocations and unique receipt, audit. Retry transient errors, return previous result on replay; reject stale balance as conflict. Reversal is full compensating action (no external money transfer) with receipt marker and audited restoration. Invoice adjustment is append-only with computed net checked against payments. Reports reconcile stored paidAmount against net allocations. Pending payments do not reserve balance; flag competing requests. All balance-mutating operations require transaction and idempotency; failure cannot partially commit.

## API contract (proposed)
JSON, dates ISO local date, integer paisa, paginated list responses `{items,nextCursor}`; errors `{code,message,fieldErrors?,requestId}`. 401 auth, 403 denied, 404 not accessible/not found, 409 state/version conflict, 422 invalid. Mutation requests accept `Idempotency-Key` and expected version for conflict-prone operations. No client-provided role or student identity trusted. `/api/student/me/*` resolves identity from session. Staff A=admin, C=accountant.

| Method/path | Role | Input / result |
|---|---|---|
| POST /api/auth/student | public | name + code -> scoped session, generic error |
| POST /api/auth/logout | authenticated | revoke session |
| GET /api/student/me/summary | student | balances, monthly fee rate, next billing date, pending |
| GET /api/student/me/invoices | student | paginated invoices |
| GET /api/student/me/receipts | student | paginated receipts |
| GET /api/student/me/documents/:type/:id | student | authorized PDF |
| GET /api/student/me/statements/:year | student | PDF statement |
| GET /api/staff/students | A,C | search/pagination, minimal C fields |
| POST /api/staff/students | A | name, fee, enrollment details -> student |
| PATCH /api/staff/students/:id | A | allowed fields + version |
| POST /api/staff/students/:id/archive | A | effectiveDate, reason |
| POST /api/staff/students/:id/reset-code | A | rotate and show once |
| POST /api/staff/fees/preview | A | selected IDs, method, amount, effectiveDate |
| POST /api/staff/fees/apply | A | preview digest/version, reason |
| POST /api/staff/sessions | A | title, startDate, endExclusive |
| GET /api/staff/sessions | A | session list |
| POST /api/staff/sessions/:id/preview | A | proposed dates -> impact + digest |
| POST /api/staff/sessions/:id/apply | A | preview digest, version, reason |
| POST /api/staff/enrollments/:id/pause | A | effectiveDate, reason |
| POST /api/staff/enrollments/:id/resume | A | effectiveDate, reason -> new anchor or conflict |
| GET /api/staff/invoices | A,C | filter/pagination |
| GET /api/staff/billing/review | A | drafts and conflicts |
| POST /api/staff/invoices/:id/approve | A | netAmount, reason, version |
| POST /api/staff/invoices/:id/adjust | A | delta, reason, version |
| POST /api/staff/invoices/:id/cancel | A | reason, version |
| POST /api/staff/payments | A,C | studentId, amount, date, method, reference?, notes? |
| GET /api/staff/payments | A,C | filters |
| POST /api/staff/payments/:id/confirm | A | allocations[], version |
| POST /api/staff/payments/:id/reject | A | reason, version |
| POST /api/staff/payments/:id/reverse | A | reason, version |
| GET /api/staff/reports/:type | A,C | date range, asOf, format csv/pdf/json |
| POST /api/staff/migrations/preview | A | records, cutoff -> validation/summary |
| POST /api/staff/migrations/apply | A | approved digest -> imported IDs/errors |
| GET /api/staff/audit | A | filters, pagination |
| POST /api/internal/billing/run | trusted scheduler | run key -> result, failures |

Staff login/account management, settings and individual document GET routes follow vetted auth and role policies; exact library-specific routes determined during implementation. API versioning and detailed JSON schemas to be authored alongside vertical slice tests.

## Android client and synchronization contract (proposed)
- React Native UI -> repository -> asynchronous Expo SQLite reads. Network is never on the critical path for cached reads or eligible local saves. Verify SQLCipher is active before storing business data, protect the database key with Keystore-backed Expo SecureStore, exclude sensitive files from Android system backups, and scope local storage by deployment, role, user and device. No direct Atlas connection from app.
- Local tables: scoped server projections (server ID/version), provisional students (client UUID), outbox (operation UUID, type, payload, expectedVersion, dependency IDs, state, attempts, error), sync cursor, conflict records. Commit local provisional projection and outbox in one SQLite transaction. Keep confirmed projections separate from provisional overlays. Server maps client UUIDs to ObjectIds; dependent operations wait for mapping. Do not store student code verifiers locally.
- Proposed endpoints: POST /api/staff/devices/enroll (online MFA); GET /api/staff/sync/bootstrap (consistent scoped snapshot + cursor); GET /api/staff/sync/changes?cursor=... (ordered scoped changes, tombstones, next cursor); POST /api/staff/sync/operations (per-operation accepted/replayed/conflict/invalid/denied result and canonical IDs/versions). Cursor expiry requires rebootstrap preserving outbox. Use vetted mobile token auth, secure token storage, online role checks on every replay; web cookie auth unchanged.
- Add server operationReceipts unique on institution/actor/operation UUID, payload digest and stored outcome; reject key reuse with different payload. Add durable change feed with monotonic sequence and tombstones, written transactionally with canonical changes and operation receipt. Include scheduler changes. Bootstrap must have a consistent high-water mark; apply each pull page and cursor atomically locally. Filter by current role; role change forces scoped rebootstrap. Never expose unauthorized fields via feed.
- Push dependency-ordered queued student create/edit and pending payment submissions through existing domain services. Pull before replay and after acceptance; expected versions prevent lost updates. Retry transient failures with backoff; permanent failures/conflicts remain visible until explicit resolution. Expo Background Task (backed by WorkManager on Android) plus foreground/manual sync; background execution is best effort. Never discard queued operations on timeout, logout or rebootstrap without explicit secure recovery/disposition.
- Final financial mutations remain online-only (including admin direct confirm, allocation, reversal, adjustment and cancellation); local drafts may be prepared but not posted as final. No official receipt number until server commit. Scheduler remains server-side. Server validates all invariants, not client clock or local balance. Offline cash collection may be recorded provisionally but rejected entries require reconciliation.
- Offline authorization lease proposed 24h; local unlock and expiry enforcement, online refresh/revocation, protect against clock rollback where feasible; fail closed when lease cannot be verified. Lost devices: revoke online access, rotate credentials if needed; unsynced data is not covered by server backup. No guarantee of immediate offline revocation.
- Tests: SQLite transaction/process death, sync contract and replica-set atomicity, duplicate operation and payload mismatch, dependency mapping, cursor expiry, concurrent edits/payment approvals, role revocation, stale snapshots, airplane mode and performance gates in PRD. Use Android instrumented tests and existing backend/web tests.

## Continuous backup and configurable deployment (v1.2)
- Setup screen accepts operator-issued HTTPS base URL. Backend environment holds MongoDB URI and least-privilege credentials; no database driver or URI on Android. Validate TLS, supported API version, stable deployment/institution identity and MFA enrollment before persisting configuration. Store URL and identity in app-private settings; tokens and database keys protected by Android Keystore. Never log credentials. No hardcoded destination or automatic fallback to another database.
- GET /api/deployment/info returns API version and stable deployment/institution identifiers (no secrets); authenticated bootstrap verifies identity and scope. Bind every local database, cursor, operation UUID and worker to destination identity and actor. Validate URL changes online; reject cross-origin redirects carrying credentials. Stop workers and drain old outbox before switch; identity mismatch requires explicit operator-led migration with reconciliation. Failed switch rolls back configuration.
- Every local business write goes through a repository transaction that commits projection/draft and durable outbox together. Include draft upserts/deletes with UUID and version, scoped to actor; add authenticated draft backup/restore endpoints and a server draft collection with unique actor+draft UUID, version and tombstone. Drafts never enter canonical ledger or student feed. Canonical server-only actions are committed with change feed and operation receipt; client pull applies them atomically without generating an echo. Local preferences/secrets are not business backup payloads.
- After commit signal a single-flight foreground sync immediately if online; use the persistent outbox and register Expo Background Task for deferred recovery. Register foreground connectivity callback, startup/resume and periodic recovery; drain all pending items in dependency order, with bounded batches, exponential backoff/jitter and manual retry. Avoid lost wakeups by checking queue after drain and scheduling recovery. Acknowledge only after server transaction commits; lost response replays same UUID. Persist ack and canonical projection atomically. Conflicts remain durable and visible; optionally back up rejected payload as scoped recovery draft, never as confirmed ledger. Separate upload acknowledgment from financial acceptance in UI.
- Restore: authenticate replacement device, validate destination, bootstrap canonical snapshot and scoped backed-up drafts, verify counts/balances and resume cursor. Independent encrypted versioned backups include canonical data, operation receipts, change feed and recovery drafts; test isolated restore. Never restore stale local snapshots over newer cloud data. Android force-stop, Doze, network failure and device loss before acknowledgment limit guarantees.
- Acceptance: every mutation path has transaction/outbox or canonical change-feed coverage; inject crash before/after commit, lost ack, reconnect, concurrent edits, draft restore, wrong destination, expired token and switch with pending queue. Foreground usable-network reconnect dispatch target <=2 s; background best effort. Measure local latency separately from cloud acknowledgment.
