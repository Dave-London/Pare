# npm > test

Runs `npm test` / `pnpm test` / `yarn test` and returns structured output with exit code, parsed `testResults`, stdout, and stderr. Auto-detects package manager via lock files.

**Command**: `npm test` / `pnpm test` / `yarn test`

## Input Parameters

| Parameter        | Type                            | Default     | Description                                                                                                              |
| ---------------- | ------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `path`           | string                          | cwd         | Project root path                                                                                                        |
| `args`           | string[]                        | `[]`        | Additional arguments passed after `--` to the test script                                                                |
| `workspace`      | string \| string[]              | —           | Workspace target(s) (`--workspace` for npm, `--filter` for pnpm)                                                         |
| `ifPresent`      | boolean                         | —           | Don't error if the test script is missing (`--if-present`)                                                               |
| `recursive`      | boolean                         | —           | Run tests in all workspace packages (`--recursive` / `--workspaces`)                                                     |
| `ignoreScripts`  | boolean                         | —           | Skip pretest/posttest lifecycle hooks (`--ignore-scripts`)                                                               |
| `silent`         | boolean                         | —           | Strip npm/pnpm log chrome (`--silent`)                                                                                   |
| `parallel`       | boolean                         | —           | Run workspace tests in parallel (`--parallel` for pnpm)                                                                  |
| `stream`         | boolean                         | —           | Stream output with package name prefixes (`--stream` for pnpm)                                                           |
| `compact`        | boolean                         | `true`      | Omit empty streams and truncate long `stdout`/`stderr` (40 head / 10 tail lines, 8 KiB cap). Set `false` for full output |
| `packageManager` | `"npm"` \| `"pnpm"` \| `"yarn"` | auto-detect | Package manager to use. Auto-detected from lock files if not specified                                                   |
| `filter`         | string                          | —           | pnpm workspace filter pattern (e.g., `@scope/pkg`). Only used with pnpm                                                  |

## Output Schema (`NpmTestSchema`)

| Field              | Type                            | Description                                                              |
| ------------------ | ------------------------------- | ------------------------------------------------------------------------ |
| `packageManager`   | `"npm"` \| `"pnpm"` \| `"yarn"` | Package manager used (optional)                                          |
| `exitCode`         | number                          | Process exit code (`0` = success)                                        |
| `stdout`           | string?                         | Standard output (omitted when empty in compact mode)                     |
| `stderr`           | string?                         | Standard error (omitted when empty in compact mode)                      |
| `success`          | boolean                         | Whether tests passed (`exitCode === 0` and not timed out)                |
| `timedOut`         | boolean                         | Whether the test run timed out                                           |
| `testResults`      | object?                         | `{ passed, failed, skipped, total }` parsed from full raw streams        |
| `stdoutTruncated`  | boolean?                        | Set to `true` when `stdout` was truncated in compact mode                |
| `stderrTruncated`  | boolean?                        | Set to `true` when `stderr` was truncated in compact mode                |
| `stdoutTotalLines` | number?                         | Total `stdout` line count before truncation (set with `stdoutTruncated`) |
| `stderrTotalLines` | number?                         | Total `stderr` line count before truncation (set with `stderrTruncated`) |

## Success — Tests Pass (Compact Default)

```json
{
  "packageManager": "npm",
  "exitCode": 0,
  "stdout": "Tests  8 passed (8)",
  "success": true,
  "timedOut": false,
  "testResults": { "passed": 8, "failed": 0, "skipped": 0, "total": 8 }
}
```

## Notes

- `parseTestResults` (jest, vitest, mocha, tap) always runs on the **full raw streams before** compact stream truncation so summary lines or failure counts truncated by line trimming or the 8 KiB byte cap are never lost.
- Empty streams are omitted in compact mode (`compact: true` default). Pass `compact: false` for full untruncated `stdout` and `stderr`.
- Human-readable `content` appends a truncation notice whenever `stdoutTruncated` or `stderrTruncated` is set.
