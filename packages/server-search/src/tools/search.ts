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
import { parseRgJsonOutput } from "../lib/parsers.js";
import { formatSearch, compactSearchMap, formatSearchCompact } from "../lib/formatters.js";
import { SearchResultSchema } from "../schemas/index.js";
import { assertSearchSucceeded, validateRegexPattern } from "../lib/validation.js";

/** Registers the `search` tool on the given MCP server. */
export function registerSearchTool(server: McpServer) {
  server.registerTool(
    "search",
    {
      title: "Code Search",
      description:
        "Searches file contents using ripgrep with structured JSON output. Returns match locations with file, line, column, matched text, and line content.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        pattern: z
          .string()
          .max(INPUT_LIMITS.STRING_MAX)
          .describe("Regular expression pattern to search for"),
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
          .default(1000)
          .describe("Maximum number of matches to return (default: 1000)"),
        maxCount: z.coerce
          .number()
          .optional()
          .describe("Maximum matches per file to stop rg early (--max-count)"),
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
          .describe("Show lines that do NOT match the pattern (--invert-match)"),
        multiline: z
          .boolean()
          .optional()
          .describe("Allow patterns to span multiple lines (--multiline)"),
        hidden: z.coerce
          .boolean()
          .optional()
          .describe("Search hidden files and directories (--hidden)"),
        type: z
          .string()
          .max(INPUT_LIMITS.SHORT_STRING_MAX)
          .optional()
          .describe("Filter by file type (e.g., 'ts', 'js', 'py', 'rust'). Maps to --type TYPE."),
        sort: z
          .enum(["path", "modified", "accessed", "created"])
          .optional()
          .describe("Sort results by the specified criterion (maps to --sort TYPE)"),
        maxDepth: z.coerce
          .number()
          .optional()
          .describe("Maximum directory depth to search (--max-depth)"),
        followSymlinks: z.boolean().optional().describe("Follow symbolic links (--follow)"),
        noIgnore: z
          .boolean()
          .optional()
          .describe("Don't respect .gitignore and other ignore files (--no-ignore)"),
        compact: compactInput,
      },
      outputSchema: SearchResultSchema,
    },
    async ({
      pattern,
      path,
      glob,
      caseSensitive,
      maxResults,
      maxCount,
      fixedStrings,
      wordRegexp,
      invertMatch,
      multiline,
      hidden,
      type,
      sort,
      maxDepth,
      followSymlinks,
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
      const { cwd, target } = resolveSearchTarget(path);
      const args = ["--json"];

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

      if (multiline) {
        args.push("--multiline");
      }

      if (hidden) {
        args.push("--hidden");
      }

      if (type) {
        args.push("--type", type);
      }

      if (sort) {
        args.push("--sort", sort);
      }

      if (maxCount !== undefined) {
        args.push("--max-count", String(maxCount));
      }

      if (maxDepth !== undefined) {
        args.push("--max-depth", String(maxDepth));
      }

      if (followSymlinks) {
        args.push("--follow");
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
      const data = parseRgJsonOutput(result.stdout, maxResults ?? 1000);
      assertSearchSucceeded("rg", result, data.matches?.length);
      const rawOutput = (result.stdout + "\n" + result.stderr).trim();

      return compactDualOutput(
        data,
        rawOutput,
        formatSearch,
        compactSearchMap,
        formatSearchCompact,
        compact === false,
      );
    },
  );
}
