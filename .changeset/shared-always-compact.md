---
"@paretools/shared": minor
---

Add opt-in `CompactDualOutputOptions` (`{ alwaysCompact?: boolean }`) to `compactDualOutput` and `strippedCompactDualOutput` so tools with verbose raw CLI output (e.g. `--porcelain`, `-vv`, pretty-printed `--json`) can unconditionally apply `compactMap` when `compact !== false`. `alwaysCompact` is opt-in and defaults to `false`, so all existing callers keep the current `structuredTokens >= rawTokens` auto-gating heuristic until explicitly migrated.
