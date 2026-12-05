---
"@paretools/github": minor
---

Add `run-download` tool wrapping `gh run download` for workflow run artifacts. Returns the destination directory and, per artifact, its directory, file count and total bytes; errors are classified as `expired`, `not-found`, `no-artifacts` or `unknown`.
