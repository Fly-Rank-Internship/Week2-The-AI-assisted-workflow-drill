# FeeFlow project rules

Rules for AI-assisted changes in this repo. Each rule can fail a review.

## Forms and validation
1. Every form field is validated on the server with a Zod schema in a domain module (`src/<domain>/<name>.ts`), not only in the browser. A server action that reads `FormData` without `safeParse` fails review.
2. Validation returns `SettingsFieldErrors`-style `Partial<Record<field, string>>` values built from `result.error.issues`. Do not use `z.flattenError` or an `as` cast: Zod 4 gives `string[]` per field, so the message renders as an array.
3. A form shows a success message only after the database write returns. When the write throws, return `status: "error"` with a message; never show saved state from a client event handler alone.
4. Every input has a `<label htmlFor>` plus `id`, `aria-invalid`, and `aria-describedby` that lists the hint id and the error id. Errors use `role="alert"`, the save result uses `role="status"`.

## Settings and data access
5. Settings live in single documents in the `settings` collection keyed by `key` (`deployment`, `institution`) with a `schemaVersion`. Add a new key, never a new settings collection. Reads use `readConcern: { level: "majority" }` and writes use `writeConcern: { w: "majority" }`.
6. Dates are `YYYY-MM-DD` strings in `Asia/Karachi` (`src/billing/calendar.ts`), time zones are stored as IANA names and checked with `Intl.DateTimeFormat`, and money is integer paisa. No UTC offsets, no floating-point money.
7. A route that touches the database calls `await connection()` inside a component wrapped in `<Suspense>` so `next build` reports partial prerender (◐). A build error about "uncached or runtime data during prerendering" means this rule was broken.

## Verification
8. A settings or form change is done only when `npm run test`, `npm run typecheck`, `npx eslint .` and `npm run build` (in `server/`) are green, and the unit tests cover trim, boundary lengths, unknown time zone and a bad prefix.
9. Database behaviour needs a replica-set test in `server/tests/integration/` run with `MONGODB_TEST_URI` set. State in the hand-off when that test did not run.
