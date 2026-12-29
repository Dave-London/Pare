import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  compactDualOutput,
  assertNoFlagInjection,
  INPUT_LIMITS,
  compactInput,
  pathInput,
} from "@paretools/shared";
import { rgCmd, resolveSearchTarget } from "../lib/search-runner.js";
import { parseRgCountOutput } from "../lib/parsers.js";
import { formatCount, compactCountMap, formatCountCompact } from "../lib/formatters.js";
import { CountResultSchema } from "../schemas/index.js";
import { assertSearchSucceeded, validateRegexPattern } from "../lib/validation.js";

/** Registers the `count` tool on the given MCP server. */
export function registerCountTool(server: McpServer) {
  server.registerTool(
    "count",
    {
      title: "Match Count",
      description:
        "Counts pattern matches per file using ripgrep. Returns per-file match counts and totals.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        pattern: z
          .string()
          .max(INPUT_LIMITS.STRING_MAX)
          .describe("Regular expression pattern to count matches for"),
        path: pathInput("Directory or file to search in"),
        glob: z
          .string()
          .max(INPUT_LIMITS.SHORT_STRING_MAX)
          .optional()
          .describe("Glob pattern to filter files (e.g., '*.ts', '*.{js,jsx}')"),
        caseSensitive: z
          .boolean()
          .optional()
          .default(true)
          .describe("Case-sensitive search (default: true)"),
        maxResults: z.coerce
          .number()
          .optional()
          .describe(
            "Maximum number of files to include in results — truncates per-file list to prevent excessive output in large repos",
          ),
        countMatches: z
          .boolean()
          .optional()
          .describe("Count per-occurrence matches instead of per-line counts (--count-matches)"),
        fixedStrings: z
          .boolean()
          .optional()
          .describe("Treat pattern as a literal string instead of regex (--fixed-strings)"),
        wordRegexp: z.coerce
          .boolean()
          .optional()
          .describe("Only match whole words (--word-regexp)"),
        invertMatch: z
          .boolean()
          .optional()
          .describe("Count non-matching lines instead of matching lines (--invert-match)"),
        hidden: z.coerce
          .boolean()
          .optional()
          .describe("Search hidden files and directories (--hidden)"),
        includeZero: z
          .boolean()
          .optional()
          .describe("Show files with zero matches (--include-zero)"),
        type: z
          .string()
          .max(INPUT_LIMITS.SHORT_STRING_MAX)
          .optional()
          .describe("Filter by file type (e.g., 'ts', 'js', 'py', 'rust'). Maps to --type TYPE."),
        sort: z
          .enum(["path", "count"])
          .optional()
          .describe(
            "Sort results: 'path' for alphabetical by file path, 'count' for descending match count",
          ),
        maxDepth: z.coerce
          .number()
          .optional()
          .describe("Maximum directory depth to search (--max-depth)"),
        noIgnore: z
          .boolean()
          .optional()
          .describe("Don't respect .gitignore and other ignore files (--no-ignore)"),
        compact: compactInput,
      },
      outputSchema: CountResultSchema,
    },
    async ({
      pattern,
      path,
      glob,
      caseSensitive,
      maxResults,
      countMatches,
      fixedStrings,
      wordRegexp,
      invertMatch,
      hidden,
      includeZero,
      type,
      sort,
      maxDepth,
      noIgnore,
      compact,
    }) => {
      assertNoFlagInjection(pattern, "pattern");
      if (path) assertNoFlagInjection(path, "path");
      if (glob) assertNoFlagInjection(glob, "glob");
      if (type) assertNoFlagInjection(type, "type");
      if (!fixedStrings) validateRegexPattern(pattern);

      // Resolve `path` into a cwd + positional target. When `path` points at
      // a file, we cannot use it as cwd (child process spawn would fail with
      // ENOTDIR), so we split into parent dir + basename instead.
      const { cwd, target, isFile } = resolveSearchTarget(path);
      const args = countMatches ? ["--count-matches"] : ["--count"];

      // When ripgrep is given a single file positional, --count emits just
      // the count (no `file:count` prefix), which the parser cannot read.
      // Force the filename prefix so the parser still works.
      if (isFile) {
        args.push("--with-filename");
      }

      if (!caseSensitive) {
        args.push("--ignore-case");
      }

      if (fixedStrings) {
        args.push("--fixed-strings");
      }

      if (wordRegexp) {
        args.push("--word-regexp");
      }

      if (invertMatch) {
        args.push("--invert-match");
      }

      if (hidden) {
        args.push("--hidden");
      }

      if (includeZero) {
        args.push("--include-zero");
      }

      if (type) {
        args.push("--type", type);
      }

      if (maxDepth !== undefined) {
        args.push("--max-depth", String(maxDepth));
      }

      if (noIgnore) {
        args.push("--no-ignore");
      }

      if (glob) {
        args.push("--glob", glob);
      }

      args.push(pattern);

      // Always pass an explicit search target so rg searches files instead of
      // reading from stdin (which hangs when stdin is piped). For directories
      // this is "." (relative to cwd); for files it's the basename.
      args.push(target);
      const result = await rgCmd(args, cwd);

      // rg exits with code 1 when no matches are found — that's not an error
      let data = parseRgCountOutput(result.stdout);
      assertSearchSucceeded("rg", result, data.files?.length);

      // Apply client-side sort if requested
      if (sort && data.files) {
        if (sort === "path") {
          data.files.sort((a, b) => a.file.localeCompare(b.file));
        } else if (sort === "count") {
          data.files.sort((a, b) => b.count - a.count);
        }
      }

      // Apply maxResults truncation to the per-file list
      if (maxResults !== undefined && data.files && data.files.length > maxResults) {
        data = {
          ...data,
          files: data.files.slice(0, maxResults),
        };
      }

      const rawOutput = (result.stdout + "\n" + result.stderr).trim();

      return compactDualOutput(
        data,
        rawOutput,
        formatCount,
        compactCountMap,
        formatCountCompact,
        compact === false,
      );
    },
  );
}
