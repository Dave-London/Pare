---
"@paretools/npm": minor
---

Add compact stream truncation (`compact: true` default) to `npm/run` and `npm/test`, reusing the shared `compactStreamFields` / `CompactStreamSchemaFields` helper introduced in `#1020`/`#1022`:

- Make `stdout` and `stderr` optional and spread `CompactStreamSchemaFields` (`stdoutTruncated`, `stderrTruncated`, `stdoutTotalLines`, `stderrTotalLines`) into `NpmRunSchema` and `NpmTestSchema`.
- Add `compact: compactInput` (default `true`) to both `run` and `test`, omitting empty streams and truncating long streams to 40 head / 10 tail lines (8 KiB cap) with truncation notices in formatted output.
- Keep `parseTestOutput` / `parseTestResults` running on full raw streams **before** truncation so `testResults` counts are never dropped when summary lines exceed the compact line or byte cap.

**Breaking / Migration note:** `run` and `test` now default to `compact: true` (omitting empty `stdout`/`stderr` strings and truncating long streams). Pass `compact: false` to opt back into full untruncated `stdout` and `stderr` strings.
