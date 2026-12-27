---
"@paretools/npm": patch
---

Unify `NvmResultSchema` into a single flat object with optional fields covering all 5 `nvm` actions (`list`, `current`, `ls-remote`, `exec`, `version`), fixing strict MCP SDK AJV validation (`-32602`) failures on `exec` (missing `version`/`exitCode`/`stdout`/`stderr`/`success` and requiring `current`/`versions`) and `ls-remote` (missing `current`).
