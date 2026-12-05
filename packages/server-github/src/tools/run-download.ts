import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { dualOutput, assertNoFlagInjection, INPUT_LIMITS, repoPathInput } from "@paretools/shared";
import { readdir, stat } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { ghCmd } from "../lib/gh-runner.js";
import { formatRunDownload } from "../lib/formatters.js";
import { RunDownloadResultSchema, type RunDownloadResult } from "../schemas/index.js";

/** Maps gh's error text to a stable error type. Exported for tests. */
export function classifyRunDownloadError(text: string): RunDownloadResult["errorType"] {
  const lower = text.toLowerCase();
  if (/expired/.test(lower)) return "expired";
  if (/no valid artifacts|no artifacts/.test(lower)) return "no-artifacts";
  if (/not found|could not resolve|http 404/.test(lower)) return "not-found";
  return "unknown";
}

type FileSignature = Map<string, string>;

/** Recursively lists files under dir as absolute path -> "size:mtime" signature. */
export async function snapshotFiles(dir: string): Promise<FileSignature> {
  const out: FileSignature = new Map();
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      for (const [path, sig] of await snapshotFiles(full)) out.set(path, sig);
    } else if (entry.isFile()) {
      const s = await stat(full);
      out.set(full, `${s.size}:${s.mtimeMs}`);
    }
  }
  return out;
}

/**
 * Lists what this download wrote into the destination. Only files that are new or
 * changed since `before` are counted, so earlier downloads and unrelated files in the
 * same directory are not attributed to the artifacts. With one requested artifact name,
 * gh writes its files straight into the destination; otherwise each artifact gets its
 * own subdirectory named after it.
 */
export async function describeArtifacts(
  dir: string,
  names: string[] | undefined,
  before: FileSignature,
): Promise<RunDownloadResult["artifacts"]> {
  const written = new Map<string, { size: number; count: number }>();
  const flat = names !== undefined && names.length === 1;
  const after = await snapshotFiles(dir);
  let fileCount = 0;
  let totalBytes = 0;
  for (const [path, sig] of after) {
    if (before.get(path) === sig) continue;
    const size = Number(sig.split(":")[0]);
    if (flat) {
      fileCount += 1;
      totalBytes += size;
      continue;
    }
    const rel = relative(dir, path);
    if (!rel.includes(sep)) continue; // gh always nests multi-artifact output in subdirectories
    const group = rel.split(sep)[0];
    const agg = written.get(group) ?? { size: 0, count: 0 };
    agg.count += 1;
    agg.size += size;
    written.set(group, agg);
  }
  if (names && names.length === 1) {
    return [{ name: names[0], dir, fileCount, totalBytes }];
  }
  return [...written]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, agg]) => ({
      name,
      dir: join(dir, name),
      fileCount: agg.count,
      totalBytes: agg.size,
    }));
}

/** Registers the `run-download` tool on the given MCP server. */
export function registerRunDownloadTool(server: McpServer) {
  server.registerTool(
    "run-download",
    {
      title: "Run Download",
      description:
        "Downloads artifacts from a workflow run (gh run download). Returns structured data with the destination directory and, per artifact, its directory, file count and total bytes. Error types: expired, not-found, no-artifacts, unknown.",
      annotations: { openWorldHint: true },
      inputSchema: {
        runId: z.coerce.number().describe("Workflow run ID whose artifacts to download"),
        name: z
          .array(z.string().max(INPUT_LIMITS.SHORT_STRING_MAX))
          .max(100)
          .optional()
          .describe("Artifact name to download (-n). Repeatable; omit to download all artifacts"),
        pattern: z
          .string()
          .max(INPUT_LIMITS.SHORT_STRING_MAX)
          .optional()
          .describe("Download artifacts whose names match this glob pattern (-p)"),
        repo: z
          .string()
          .max(INPUT_LIMITS.SHORT_STRING_MAX)
          .optional()
          .describe("Repository in OWNER/REPO format (-R). Default: current repo."),
        dir: z
          .string()
          .max(INPUT_LIMITS.SHORT_STRING_MAX)
          .optional()
          .describe(
            "Destination directory (-D). Relative paths resolve against path. Default: run-<runId>-artifacts under path.",
          ),
        path: repoPathInput,
      },
      outputSchema: RunDownloadResultSchema,
    },
    async ({ runId, name, pattern, repo, dir, path }) => {
      const cwd = path || process.cwd();

      if (repo) assertNoFlagInjection(repo, "repo");
      if (pattern) assertNoFlagInjection(pattern, "pattern");
      if (name) for (const n of name) assertNoFlagInjection(n, "name");

      // Resolve to an absolute path here and pass it as one argv element (no shell),
      // so Git Bash / cmd.exe never reinterpret backslashes in the destination.
      // The default is a dedicated per-run directory so artifacts never mix with repo files.
      const destDir = resolve(cwd, dir ?? `run-${runId}-artifacts`);
      const before = await snapshotFiles(destDir);

      const args = ["run", "download", String(runId), "-D", destDir];
      if (name) for (const n of name) args.push("-n", n);
      if (pattern) args.push("-p", pattern);
      if (repo) args.push("-R", repo);

      const result = await ghCmd(args, cwd);
      if (result.exitCode !== 0) {
        const combined = `${result.stdout}\n${result.stderr}`.trim();
        const data: RunDownloadResult = {
          runId,
          status: "error",
          dir: destDir,
          artifacts: [],
          errorType: classifyRunDownloadError(combined),
          errorMessage: combined || "gh run download failed",
        };
        return dualOutput(data, formatRunDownload);
      }

      const data: RunDownloadResult = {
        runId,
        status: "downloaded",
        dir: destDir,
        artifacts: await describeArtifacts(destDir, name, before),
      };
      return dualOutput(data, formatRunDownload);
    },
  );
}
