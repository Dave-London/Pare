/**
 * Regression tests for #1022/#1025: compact mapper outputs must validate
 * against the registered Zod outputSchema the way the MCP SDK does (JSON
 * Schema with additionalProperties: false + AJV). Zod .parse() strips unknown
 * keys silently, so it cannot catch compact-only fields missing from schemas.
 */
import { describe, it, expect } from "vitest";
import { validateToolOutput } from "@paretools/shared/testing";
import {
  compactListMap,
  compactInfoMap,
  compactSearchMap,
  compactRunMap,
  compactTestMap,
} from "../src/lib/formatters.js";
import {
  NpmListSchema,
  NpmInfoSchema,
  NpmSearchSchema,
  NpmRunSchema,
  NpmTestSchema,
} from "../src/schemas/index.js";
import type { NpmList, NpmInfo, NpmSearch, NpmRun, NpmTest } from "../src/schemas/index.js";

function expectValid(schema: unknown, payload: unknown) {
  const result = validateToolOutput(schema, payload);
  expect(result.errorMessage ?? "valid").toBe("valid");
  expect(result.valid).toBe(true);
}

describe("compact outputs validate against registered outputSchemas (SDK-style)", () => {
  it("list (truncation triggered)", () => {
    const data: NpmList = {
      packageManager: "npm",
      name: "my-app",
      version: "1.0.0",
      dependencies: Object.fromEntries(
        Array.from({ length: 25 }, (_, i) => [
          `pkg${i}`,
          {
            version: "1.0.0",
            type: "dependency" as const,
            dependencies: { [`nested${i}`]: { version: "0.1.0" } },
          },
        ]),
      ),
      problems: ["missing: left-pad@1.0.0"],
    };
    const compact = compactListMap(data);
    expect(compact.omittedDependencyCount).toBe(5);
    expect(compact.dependencyCount).toBe(50);
    expectValid(NpmListSchema, compact);
  });

  it("info", () => {
    const data: NpmInfo = {
      packageManager: "npm",
      name: "react",
      version: "19.0.0",
      description: "React library",
      license: "MIT",
      homepage: "https://react.dev",
      isDeprecated: false,
      dependencies: { "loose-envify": "^1.1.0" },
      versions: ["18.0.0", "19.0.0"],
    };
    expectValid(NpmInfoSchema, compactInfoMap(data));
  });

  it("search", () => {
    const data: NpmSearch = {
      packageManager: "npm",
      packages: [
        {
          name: "react",
          version: "19.0.0",
          description: "React library",
          author: "meta",
          date: "2026-01-01",
          keywords: ["ui"],
          score: 0.9,
          links: { npm: "https://npmjs.com/react" },
          scope: "unscoped",
        },
      ],
    };
    expectValid(NpmSearchSchema, compactSearchMap(data));
  });

  it("run (compact normal + line-truncated + byte-truncated + full)", () => {
    const longLines = Array.from({ length: 80 }, (_, i) => `line ${i + 1}: build output`).join(
      "\n",
    );
    const normal: NpmRun = {
      packageManager: "npm",
      exitCode: 0,
      stdout: "Build OK",
      stderr: "",
      success: true,
      timedOut: false,
    };
    expectValid(NpmRunSchema, compactRunMap(normal));
    expectValid(NpmRunSchema, normal);

    const truncated: NpmRun = {
      packageManager: "npm",
      exitCode: 1,
      stdout: longLines,
      stderr: longLines,
      success: false,
      timedOut: false,
    };
    const compactTrunc = compactRunMap(truncated);
    expect(compactTrunc.stdoutTruncated).toBe(true);
    expect(compactTrunc.stderrTruncated).toBe(true);
    expect(compactTrunc.stdoutTotalLines).toBe(80);
    expectValid(NpmRunSchema, compactTrunc);

    const byteTrunc = compactRunMap({ ...normal, stdout: "x".repeat(9000) + "\nend" });
    expect(byteTrunc.stdoutTruncated).toBe(true);
    expectValid(NpmRunSchema, byteTrunc);
  });

  it("test (compact with pre-truncation testResults + truncated + full)", () => {
    const longByteLine = "x".repeat(9000) + "\nTests:  2 failed, 10 passed, 12 total";
    const data: NpmTest = {
      packageManager: "npm",
      exitCode: 1,
      stdout: longByteLine,
      stderr: "FAIL src/app.test.ts",
      success: false,
      timedOut: false,
      testResults: { passed: 10, failed: 2, skipped: 0, total: 12 },
    };
    const compact = compactTestMap(data);
    expect(compact.stdoutTruncated).toBe(true);
    expect(compact.testResults).toEqual({ passed: 10, failed: 2, skipped: 0, total: 12 });
    expectValid(NpmTestSchema, compact);
    expectValid(NpmTestSchema, data);
  });
});
