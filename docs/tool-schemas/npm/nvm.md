# npm > nvm

Manages Node.js versions via nvm. Supports listing installed versions, showing the current version, listing remote versions, resolving version aliases, and executing commands under a specific Node.js version. Supports both Unix nvm and nvm-windows.

**Command**: `nvm list` / `nvm current` / `nvm ls-remote` / `nvm exec` / `nvm version`

## Input Parameters

| Parameter       | Type                                                                | Default      | Description                                                                 |
| --------------- | ------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------- |
| `action`        | `"list"` \| `"current"` \| `"ls-remote"` \| `"exec"` \| `"version"` | _(required)_ | Action to perform                                                           |
| `path`          | string                                                              | cwd          | Working directory for `.nvmrc` detection and `exec`                         |
| `version`       | string                                                              | —            | Node.js version for `exec` or `version` (e.g., `20`, `20.11.1`, `lts/iron`) |
| `command`       | string                                                              | —            | Command to run for `exec` (gated by `assertAllowedByPolicy`)                |
| `args`          | string[]                                                            | —            | Arguments for `command` in `exec`                                           |
| `majorVersions` | number (`1..20`)                                                    | `4`          | For `ls-remote`: limit to the last N major Node.js versions                 |

## Output Schema (`NvmResultSchema`)

Unified flat object schema covering all 5 actions (no top-level `z.union()`):

| Field              | Type                 | Actions                                   | Description                                                  |
| ------------------ | -------------------- | ----------------------------------------- | ------------------------------------------------------------ |
| `current`          | string?              | `list`, `current`, `version`              | Currently active Node.js version                             |
| `versions`         | `NvmVersionEntry[]`? | `list`, `current`, `ls-remote`, `version` | Installed or available remote versions (`{ version, lts? }`) |
| `resolvedVersion`  | string?              | `version`                                 | Resolved version identifier (e.g., `v20.11.1`)               |
| `requestedVersion` | string?              | `version`                                 | Requested version query                                      |
| `default`          | string?              | `list`                                    | Default alias version                                        |
| `which`            | string?              | `list`, `current`                         | Filesystem path to the active Node.js binary                 |
| `required`         | string?              | `current`                                 | Version required by `.nvmrc` in `path`                       |
| `version`          | string?              | `exec`                                    | Node.js version used for execution                           |
| `exitCode`         | number?              | `exec`                                    | Process exit code (`0` = success)                            |
| `stdout`           | string?              | `exec`                                    | Standard output from the command                             |
| `stderr`           | string?              | `exec`                                    | Standard error from the command                              |
| `success`          | boolean?             | `exec`                                    | Whether `exitCode === 0`                                     |

## Examples

### `list`

```json
{
  "current": "v20.11.1",
  "versions": [
    { "version": "v20.11.1", "lts": "iron" },
    { "version": "v18.19.0", "lts": "hydrogen" }
  ],
  "default": "v20.11.1"
}
```

### `ls-remote`

```json
{
  "versions": [{ "version": "v20.11.1", "lts": "iron" }, { "version": "v22.14.0" }]
}
```

### `exec`

```json
{
  "version": "v20.11.1",
  "exitCode": 0,
  "stdout": "v20.11.1",
  "stderr": "",
  "success": true
}
```

### `version`

```json
{
  "current": "none",
  "versions": [],
  "requestedVersion": "20",
  "resolvedVersion": "v20.11.1"
}
```

## Notes

- Supports both nvm-windows (`*` prefix for current version) and Unix nvm (`->` prefix for current version).
- Version strings are normalized to always include a `v` prefix (e.g., `20.11.1` becomes `v20.11.1`).
- `action: "exec"` enforces `assertNoFlagInjection` on `version`/`command` and `assertAllowedByPolicy(command, "npm")`.
- `NvmResultSchema` is registered as a single flat object with optional fields so all 5 actions pass strict MCP SDK AJV validation (`additionalProperties: false`).
