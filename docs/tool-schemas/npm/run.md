# npm > run

Runs a package.json script and returns structured output with exit code, stdout, and stderr. Auto-detects package manager via lock files.

**Command**: `npm run <script>` / `pnpm run <script>` / `yarn run <script>`

## Input Parameters

| Parameter        | Type                            | Default      | Description                                                                                                              |
| ---------------- | ------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `path`           | string                          | cwd          | Project root path                                                                                                        |
| `script`         | string                          | _(required)_ | The package.json script name to run                                                                                      |
| `args`           | string[]                        | `[]`         | Additional arguments passed after `--` to the script                                                                     |
| `workspace`      | string \| string[]              | —            | Workspace target(s) (`--workspace` for npm, `--filter` for pnpm)                                                         |
| `scriptShell`    | string                          | —            | Override shell (validated against allowlist; maps to `--script-shell`)                                                   |
| `ifPresent`      | boolean                         | —            | Don't error if the script is missing (`--if-present`)                                                                    |
| `recursive`      | boolean                         | —            | Run script in all workspace packages (`--recursive` / `--workspaces`)                                                    |
| `ignoreScripts`  | boolean                         | —            | Skip pre/post lifecycle hooks (`--ignore-scripts`)                                                                       |
| `silent`         | boolean                         | —            | Strip npm/pnpm log chrome (`--silent`)                                                                                   |
| `parallel`       | boolean                         | —            | Run workspace scripts in parallel (`--parallel` for pnpm)                                                                |
| `stream`         | boolean                         | —            | Stream output with package name prefixes (`--stream` for pnpm)                                                           |
| `compact`        | boolean                         | `true`       | Omit empty streams and truncate long `stdout`/`stderr` (40 head / 10 tail lines, 8 KiB cap). Set `false` for full output |
| `packageManager` | `"npm"` \| `"pnpm"` \| `"yarn"` | auto-detect  | Package manager to use. Auto-detected from lock files if not specified                                                   |
| `filter`         | string                          | —            | pnpm workspace filter pattern (e.g., `@scope/pkg`). Only used with pnpm                                                  |

## Output Schema (`NpmRunSchema`)

| Field              | Type                            | Description                                                              |
| ------------------ | ------------------------------- | ------------------------------------------------------------------------ |
| `packageManager`   | `"npm"` \| `"pnpm"` \| `"yarn"` | Package manager used (optional)                                          |
| `exitCode`         | number                          | Process exit code (`0` = success)                                        |
| `stdout`           | string?                         | Standard output (omitted when empty in compact mode)                     |
| `stderr`           | string?                         | Standard error (omitted when empty in compact mode)                      |
| `success`          | boolean                         | Whether the script exited with code `0` and did not time out             |
| `timedOut`         | boolean                         | Whether the script was killed due to timeout                             |
| `stdoutTruncated`  | boolean?                        | Set to `true` when `stdout` was truncated in compact mode                |
| `stderrTruncated`  | boolean?                        | Set to `true` when `stderr` was truncated in compact mode                |
| `stdoutTotalLines` | number?                         | Total `stdout` line count before truncation (set with `stdoutTruncated`) |
| `stderrTotalLines` | number?                         | Total `stderr` line count before truncation (set with `stderrTruncated`) |

## Success — Script Completes

```json
{
  "packageManager": "npm",
  "exitCode": 0,
  "stdout": "vite v5.4.1 building for production...\n✓ 42 modules transformed.\n✓ built in 1.23s",
  "success": true,
  "timedOut": false
}
```

## Success — Truncated Compact Output

```json
{
  "packageManager": "npm",
  "exitCode": 0,
  "stdout": "... (first 40 lines)\n... (150 lines omitted) ...\n... (last 10 lines)",
  "success": true,
  "timedOut": false,
  "stdoutTruncated": true,
  "stdoutTotalLines": 200
}
```

## Notes

- Compact mode (`compact: true`) is enabled by default via `compactStreamFields`. Empty streams are omitted rather than returned as `""`.
- Pass `compact: false` to receive full untruncated `stdout` and `stderr` strings.
- Human-readable `content` appends a truncation notice with total line count whenever `stdoutTruncated` or `stderrTruncated` is set.
- `scriptShell` is validated against an allowlist and `script`, `filter`, `workspace`, and `scriptShell` are guarded against flag injection.
