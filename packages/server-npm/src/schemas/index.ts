import { z } from "zod";
import { PareErrorSchema } from "@paretools/shared";

/** Reusable schema field indicating which package manager was used. */
const packageManagerField = z
  .enum(["npm", "pnpm", "yarn"])
  .optional()
  .describe("Package manager that was used (npm, pnpm, or yarn)");

/** Schema for a specific package affected by install. */
export const NpmInstallPackageSchema = z.object({
  name: z.string().describe("Package name"),
  version: z.string().describe("Installed version"),
  action: z.enum(["added", "removed", "updated"]).describe("What happened to this package"),
  previousVersion: z
    .string()
    .optional()
    .describe(
      'Version that was replaced, when the package was updated in place (action: "updated")',
    ),
});

/** Zod schema for structured npm install output including package counts and vulnerabilities. */
export const NpmInstallSchema = z.object({
  packageManager: packageManagerField,
  added: z.number().optional().describe("Packages added; absent with pnpmReporter: 'silent'"),
  removed: z.number().optional().describe("Packages removed; absent with pnpmReporter: 'silent'"),
  changed: z.number().optional().describe("Packages changed; absent with pnpmReporter: 'silent'"),
  lockfileChanged: z
    .boolean()
    .optional()
    .describe(
      "Whether the package manager lockfile directly in path changed during install; workspace-root lockfiles elsewhere are not observed",
    ),
  packageDetails: z
    .array(NpmInstallPackageSchema)
    .optional()
    .describe("Specific packages that were added, removed, or updated (best-effort parsing)"),
  vulnerabilities: z
    .object({
      total: z.number(),
      critical: z.number(),
      high: z.number(),
      moderate: z.number(),
      low: z.number(),
      info: z.number(),
    })
    .optional(),
  funding: z.number().optional(),
});

export type NpmInstall = z.infer<typeof NpmInstallSchema>;

/** Zod schema for a single npm audit vulnerability entry with severity, title, and fix availability. */
export const NpmAuditVulnSchema = z.object({
  name: z.string(),
  severity: z.enum(["critical", "high", "moderate", "low", "info"]),
  title: z.string(),
  url: z.string().optional(),
  range: z.string().optional(),
  fixAvailable: z.boolean(),
  cve: z.string().optional().describe("CVE identifier for cross-referencing"),
  cwe: z.array(z.string()).optional().describe("CWE identifiers for weakness classification"),
});

/** Zod schema for structured npm audit output with vulnerability list. */
export const NpmAuditSchema = z.object({
  packageManager: packageManagerField,
  vulnerabilities: z.array(NpmAuditVulnSchema),
});

export type NpmAudit = z.infer<typeof NpmAuditSchema>;

/**
 * Output schema for the audit tool: either structured audit results or a
 * structured Pare error (#1024 — audit is the pilot for `errorOutput`).
 *
 * Declared as a single object with optional fields from both shapes because
 * the MCP SDK does not support union output schemas, while MCP clients
 * validate `structuredContent` even on `isError` results: successful audits
 * always carry `vulnerabilities`; failures carry `isError`/`category`/`message`.
 */
export const NpmAuditOutputSchema = NpmAuditSchema.partial({ vulnerabilities: true }).extend(
  PareErrorSchema.partial().shape,
);

/** Zod schema for a single outdated package entry with current, wanted, and latest versions. */
export const NpmOutdatedEntrySchema = z.object({
  name: z.string(),
  current: z.string(),
  wanted: z.string(),
  latest: z.string(),
  location: z.string().optional(),
  type: z.string().optional(),
  homepage: z.string().optional(),
});

/** Zod schema for structured npm outdated output with a list of packages needing updates. */
export const NpmOutdatedSchema = z.object({
  packageManager: packageManagerField,
  packages: z.array(NpmOutdatedEntrySchema),
});

export type NpmOutdated = z.infer<typeof NpmOutdatedSchema>;

/** Dependency type enum for list output. */
export const DependencyTypeEnum = z
  .enum(["dependency", "devDependency", "optionalDependency"])
  .optional()
  .describe("Dependency type: production, dev, or optional");

/** A single dependency entry in the npm dependency list (recursive for nested deps). */
export interface NpmListDep {
  version: string;
  type?: "dependency" | "devDependency" | "optionalDependency";
  dependencies?: Record<string, NpmListDep>;
}

/** Zod schema for a single dependency entry in an npm list with version and nested dependencies. */
export const NpmListDepSchema: z.ZodType<NpmListDep> = z.object({
  version: z.string(),
  type: DependencyTypeEnum,
  dependencies: z
    .record(
      z.string(),
      z.lazy(() => NpmListDepSchema),
    )
    .optional(),
});

/** Zod schema for structured npm list output with project name, version, and dependency map. */
export const NpmListSchema = z.object({
  packageManager: packageManagerField,
  name: z.string(),
  version: z.string(),
  dependencies: z.record(z.string(), NpmListDepSchema).optional(),
  problems: z
    .array(z.string())
    .optional()
    .describe("Problems reported by npm ls (e.g., missing/extraneous/invalid deps)"),
  dependencyCount: z
    .number()
    .optional()
    .describe("Total number of dependencies including nested ones (set in compact output)"),
  omittedDependencyCount: z
    .number()
    .optional()
    .describe(
      "Number of top-level dependencies omitted from compact output (use compact: false for the full tree)",
    ),
});

export type NpmList = z.infer<typeof NpmListSchema>;

/** Zod schema for structured npm run output with exit code and captured output. */
export const NpmRunSchema = z.object({
  packageManager: packageManagerField,
  exitCode: z.number().describe("Process exit code (0 = success)"),
  stdout: z.string().describe("Standard output from the script"),
  stderr: z.string().describe("Standard error from the script"),
  success: z.boolean().describe("Whether the script exited with code 0"),
  timedOut: z.boolean().describe("Whether the script was killed due to timeout"),
});

export type NpmRun = z.infer<typeof NpmRunSchema>;

/** Zod schema for test results parsed from test framework output (best-effort). */
export const TestResultsSchema = z.object({
  passed: z.number().describe("Number of passing tests"),
  failed: z.number().describe("Number of failing tests"),
  skipped: z.number().describe("Number of skipped tests"),
  total: z.number().describe("Total number of tests"),
});

/** Zod schema for structured npm test output with exit code and captured output. */
export const NpmTestSchema = z.object({
  packageManager: packageManagerField,
  exitCode: z.number().describe("Process exit code (0 = success)"),
  stdout: z.string().describe("Standard output from the test run"),
  stderr: z.string().describe("Standard error from the test run"),
  success: z.boolean().describe("Whether tests passed (exit code 0)"),
  timedOut: z.boolean().describe("Whether the test run timed out"),
  testResults: TestResultsSchema.optional().describe(
    "Parsed test counts from known frameworks (jest, vitest, mocha) — best-effort",
  ),
});

export type NpmTest = z.infer<typeof NpmTestSchema>;

/** Zod schema for structured npm init output with package metadata. */
export const NpmInitSchema = z.object({
  packageManager: packageManagerField,
  success: z.boolean().describe("Whether package.json was created successfully"),
  packageName: z.string().describe("The name field from the generated package.json"),
  version: z.string().describe("The version field from the generated package.json"),
  path: z.string().describe("Path to the generated package.json"),
  stderr: z
    .string()
    .optional()
    .describe("Standard error output — present on failure to explain why"),
});

export type NpmInit = z.infer<typeof NpmInitSchema>;

/** Zod schema for repository metadata. */
export const NpmRepositorySchema = z.object({
  type: z.string().optional(),
  url: z.string().optional(),
});

/** Zod schema for structured npm info output with package metadata. */
export const NpmInfoSchema = z.object({
  packageManager: packageManagerField,
  name: z.string(),
  /** Absent when `field` was queried: the result is then `field` and `value`. */
  version: z.string().optional(),
  description: z.string().optional(),
  /** The `field` input, echoed when a single field was queried (#1164). */
  field: z.string().optional(),
  /**
   * That field's value as the registry returns it (a string, object or array).
   * Absent when the package does not set the field.
   */
  value: z.unknown().optional(),
  homepage: z.string().optional(),
  license: z.string().optional(),
  dependencies: z.record(z.string(), z.string()).optional(),
  dist: z
    .object({
      tarball: z.string().optional(),
    })
    .optional(),
  engines: z
    .record(z.string(), z.string())
    .optional()
    .describe("Node.js and other engine version requirements"),
  peerDependencies: z
    .record(z.string(), z.string())
    .optional()
    .describe("Peer dependencies that must be co-installed"),
  isDeprecated: z.boolean().optional().describe("Whether the package is deprecated"),
  repository: NpmRepositorySchema.optional().describe("Source code repository info"),
  keywords: z.array(z.string()).optional().describe("Package keywords for discovery"),
  versions: z.array(z.string()).optional().describe("All published versions"),
  dependencyCount: z
    .number()
    .optional()
    .describe("Number of runtime dependencies (set in compact output)"),
  versionCount: z
    .number()
    .optional()
    .describe("Number of published versions (set in compact output)"),
});

export type NpmInfo = z.infer<typeof NpmInfoSchema>;

/** Zod schema for npm search package links. */
export const NpmSearchLinksSchema = z.object({
  npm: z.string().optional(),
  homepage: z.string().optional(),
  repository: z.string().optional(),
});

/** Zod schema for a single package entry in npm search results. */
export const NpmSearchPackageSchema = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string(),
  author: z.string().optional(),
  date: z.string().optional(),
  keywords: z.array(z.string()).optional().describe("Package keywords"),
  score: z.number().optional().describe("Registry-computed relevance score"),
  links: NpmSearchLinksSchema.optional().describe("Package URLs"),
  scope: z.string().optional().describe("Package scope (e.g., '@types')"),
});

/** Zod schema for structured npm search output with matching packages. */
export const NpmSearchSchema = z.object({
  packageManager: packageManagerField,
  packages: z.array(NpmSearchPackageSchema),
});

export type NpmSearch = z.infer<typeof NpmSearchSchema>;

/** Schema for a single nvm version entry with optional LTS info. */
export const NvmVersionEntrySchema = z.object({
  version: z.string().describe("Node.js version (e.g., 'v20.11.1')"),
  lts: z
    .string()
    .optional()
    .describe("LTS release name if this is an LTS version (e.g., 'hydrogen', 'iron')"),
});

export type NvmVersionEntry = z.infer<typeof NvmVersionEntrySchema>;

/**
 * Unified Zod schema for structured nvm output across all 5 actions
 * (`list`, `current`, `ls-remote`, `exec`, `version`).
 *
 * Declared as a single flat object with optional fields because the MCP SDK
 * does not support top-level union output schemas.
 */
export const NvmResultSchema = z.object({
  current: z.string().optional().describe("Currently active Node.js version"),
  versions: z
    .array(NvmVersionEntrySchema)
    .optional()
    .describe("Installed or available remote Node.js versions with optional LTS tags"),
  resolvedVersion: z
    .string()
    .optional()
    .describe("Resolved version for `action: version` (e.g., v20.11.1)"),
  requestedVersion: z
    .string()
    .optional()
    .describe("Requested version identifier used in `action: version`"),
  default: z.string().optional().describe("Default Node.js version (alias default)"),
  which: z.string().optional().describe("Filesystem path to the active Node.js binary"),
  required: z
    .string()
    .optional()
    .describe("Node.js version required by .nvmrc file in the project directory"),
  version: z.string().optional().describe("Node.js version used for execution (`action: exec`)"),
  exitCode: z.number().optional().describe("Process exit code (0 = success) (`action: exec`)"),
  stdout: z.string().optional().describe("Standard output from the command (`action: exec`)"),
  stderr: z.string().optional().describe("Standard error from the command (`action: exec`)"),
  success: z
    .boolean()
    .optional()
    .describe("Whether the command exited with code 0 (`action: exec`)"),
});

export type NvmResult = z.infer<typeof NvmResultSchema>;

/** Schema for a single remote Node.js version from nvm ls-remote. */
export const NvmRemoteVersionSchema = z.object({
  version: z.string().describe("Node.js version (e.g., 'v20.11.1')"),
  lts: z
    .string()
    .optional()
    .describe("LTS release name if this is an LTS version (e.g., 'hydrogen', 'iron')"),
});

/** Zod schema for nvm ls-remote output. */
export const NvmLsRemoteSchema = z.object({
  versions: z
    .array(NvmRemoteVersionSchema)
    .describe("Available remote Node.js versions (filtered to recent major releases)"),
});

export type NvmLsRemote = z.infer<typeof NvmLsRemoteSchema>;

/** Zod schema for nvm exec output. */
export const NvmExecSchema = z.object({
  version: z.string().describe("Node.js version used for execution"),
  exitCode: z.number().describe("Process exit code (0 = success)"),
  stdout: z.string().describe("Standard output from the command"),
  stderr: z.string().describe("Standard error from the command"),
  success: z.boolean().describe("Whether the command exited with code 0"),
});

export type NvmExec = z.infer<typeof NvmExecSchema>;
