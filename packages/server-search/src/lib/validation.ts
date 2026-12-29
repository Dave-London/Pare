import type { RunResult } from "@paretools/shared";

/**
 * Pre-validates a regex pattern before passing it to ripgrep or fd.
 *
 * JavaScript's `RegExp` catches most common syntax errors (unmatched parens,
 * brackets, bad quantifiers) that would otherwise cause rg/fd to exit with
 * code 2 and return empty results — silently confusing the caller.
 *
 * Note: ripgrep uses Rust regex syntax, which is slightly different from
 * JavaScript's (e.g., rg supports `(?P<name>...)` named groups). This
 * pre-check intentionally uses a loose heuristic: it only rejects patterns
 * that are unambiguously broken. Patterns that are valid in Rust regex but
 * invalid in JS regex are NOT rejected here — rg will handle them fine.
 */
export function validateRegexPattern(pattern: string): void {
  try {
    new RegExp(pattern);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Invalid regex pattern: "${pattern}". ${message}. ` +
        `If you intended a literal search, set fixedStrings: true.`,
    );
  }
}

/**
 * Throws when rg or fd failed and returned nothing, so an invalid argument or a
 * missing path isn't reported as "no matches". Partial results are kept: both
 * tools also exit non-zero when they skip a single unreadable file.
 *
 * rg exits 1 for "no matches" and 2 for errors. fd exits 0 for "no matches".
 */
export function assertSearchSucceeded(cmd: "rg" | "fd", result: RunResult, resultCount = 0) {
  const failed = cmd === "rg" ? result.exitCode > 1 : result.exitCode !== 0;
  const message = result.stderr.trim();
  if (failed && message && resultCount === 0) {
    throw new Error(`${cmd} failed: ${message}`);
  }
}
