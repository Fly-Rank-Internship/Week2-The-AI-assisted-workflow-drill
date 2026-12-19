# FE-03 workflow drill: institution settings form

## Feature
Institution name, business time zone and receipt prefix, saved as one document in the `settings` collection (`key: "institution"`).

## Round one: one vague prompt
"Make a settings page with a form for the institution name."

Branch `feat/settings-form`, commit `f1f20e2`, merge `a646123`: one file, `src/app/settings/page.tsx`, 31 lines. A client component with `useState`, one input and a "Saved" paragraph. `next build` lists `/settings` as static (○): no database read or write, no validation, no tests. Time 2 min 38 s. I found the success message is false and committed it unchanged, as asked.

## Round two: precise prompt
Branch `feat/settings-form-refined`, from `main`, commit `534f7dd`, merge `037746a`, so round one is absent.

The prompt named files (`src/deployment/settings.ts` for the settings document, `src/billing/calendar.ts` for Zod style, `src/app/api/deployment/info/route.ts` for Next 16 data access), constraints (one `settings` document, majority read and write concern, no success before the write returns, IANA time zone, `^[A-Z]{2,6}$` prefix), example behaviour ("  Bright Future Academy  " saves trimmed; "ff" shows a field error) and the verification step (tests, then typecheck, lint, build). Plan, then code, then tests: nine files, 531 insertions.

## Correctness
Round one's `setSaved(true)` has no counterpart in round two, which returns after `updateOne({ key: "institution" }, { $set }, { upsert: true, writeConcern: { w: "majority" } })`, and returns `status: "error"` when the write throws, so the page cannot claim a save that did not happen. Round two trims, limits the name to 2–80 characters and fills a time zone select from `Intl.supportedValuesOf("timeZone")`, so a typo cannot reach the server.

## Accessibility
Round one has `htmlFor`/`id` only. Round two adds `autocomplete="organization"`, `aria-invalid`, `aria-describedby` on hints and errors, `role="alert"` errors, `role="status"` for the result, a disabled "Saving..." button and a loading fallback.

## Edge cases
Six unit tests: whitespace-only name rejected; 80 accepted, 81 rejected; "Mars/Olympus" and "Asia/Karachi/Extra" rejected; "ff", "F", "ABCDEFG" prefixes rejected; trim before store; one message per field. The replica-set test: null before the first save, one document after two saves, invalid input refused before the write. The 17 unit tests passed. The integration test needs `MONGODB_TEST_URI` and did not run: no MongoDB here.

## AI mistakes caught
1. The first parser cast `z.flattenError(...)` to `SettingsFieldErrors`. Zod 4 returns `string[]` per field, so typecheck passed and the test failed: `TypeError: .toMatch() expects to receive a string, but got object`. Replaced with a loop over `result.error.issues`.
2. The first page called `await connection()` at the route root, and `next build` failed with "uncached or runtime data during prerendering". A `<Suspense>` boundary fixed it; `/settings` now builds as partial prerender (◐).
3. Round one's "Saved" message without a save, from review.

## Review effort
Round one: 3 min 40 s with review, and the result loses data. Round two: 6 min 11 s to green tests and build, 4 minutes on the two bugs; then 2 minutes of review. Total 8 minutes.

Checks: `npm test` (17 pass), typecheck, lint, build; `/settings` returned HTTP 200 from `next start`.
