import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

vi.mock("../src/lib/gh-runner.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/gh-runner.js")>()),
  ghCmd: vi.fn(),
}));

import { ghCmd } from "../src/lib/gh-runner.js";
import {
  classifyRunDownloadError,
  describeArtifacts,
  registerRunDownloadTool,
  snapshotFiles,
} from "../src/tools/run-download.js";

type ToolHandler = (input: Record<string, unknown>) => Promise<Record<string, unknown>>;

class FakeServer {
  handlers = new Map<string, ToolHandler>();

  registerTool(name: string, _config: unknown, handler: ToolHandler) {
    this.handlers.set(name, handler);
  }
}

describe("classifyRunDownloadError", () => {
  it.each([
    ["artifact has expired", "expired"],
    ["no valid artifacts found to download", "no-artifacts"],
    ["could not resolve to a WorkflowRun with the id 42", "not-found"],
    ["HTTP 404: Not Found", "not-found"],
    ["network reset", "unknown"],
  ])("maps %j to %s", (text, expected) => {
    expect(classifyRunDownloadError(text)).toBe(expected);
  });
});

describe("describeArtifacts", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "run-download-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("counts only files written by this download when several artifacts are fetched", async () => {
    // Pre-existing repo-like content in the destination must not be reported.
    await mkdir(join(root, ".git"), { recursive: true });
    await writeFile(join(root, ".git", "config"), "x");
    await mkdir(join(root, "node_modules", "pkg"), { recursive: true });
    await writeFile(join(root, "node_modules", "pkg", "index.js"), "y");
    const before = await snapshotFiles(root);

    await mkdir(join(root, "visual-actual", "nested"), { recursive: true });
    await writeFile(join(root, "visual-actual", "a.png"), "12345");
    await writeFile(join(root, "visual-actual", "nested", "b.png"), "123");
    await mkdir(join(root, "logs"), { recursive: true });
    await writeFile(join(root, "logs", "run.txt"), "1234567");

    const artifacts = await describeArtifacts(root, undefined, before);
    expect(artifacts).toEqual([
      { name: "logs", dir: join(root, "logs"), fileCount: 1, totalBytes: 7 },
      { name: "visual-actual", dir: join(root, "visual-actual"), fileCount: 2, totalBytes: 8 },
    ]);
  });

  it("with exactly one artifact name, counts only the new files in the destination", async () => {
    await writeFile(join(root, "earlier.txt"), "old-old-old");
    const before = await snapshotFiles(root);

    await writeFile(join(root, "baseline.png"), "pixels");
    const artifacts = await describeArtifacts(root, ["visual-actual"], before);
    expect(artifacts).toEqual([{ name: "visual-actual", dir: root, fileCount: 1, totalBytes: 6 }]);
  });
});

describe("run-download tool handler", () => {
  let server: FakeServer;
  let cwd: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    server = new FakeServer();
    registerRunDownloadTool(server as never);
    cwd = await mkdtemp(join(tmpdir(), "run-download-cwd-"));
  });

  afterEach(async () => {
    await rm(cwd, { recursive: true, force: true });
  });

  it("passes an absolute destination as a single argv element and reports expiry", async () => {
    vi.mocked(ghCmd).mockResolvedValue({
      stdout: "",
      stderr: "artifact has expired",
      exitCode: 1,
    });
    const handler = server.handlers.get("run-download")!;

    const result = await handler({
      runId: 42,
      name: ["visual-actual"],
      dir: "out\\sub",
      path: cwd,
    });

    const destDir = resolve(cwd, "out\\sub");
    expect(ghCmd).toHaveBeenCalledWith(
      ["run", "download", "42", "-D", destDir, "-n", "visual-actual"],
      cwd,
    );
    expect(result.structuredContent).toMatchObject({
      status: "error",
      errorType: "expired",
      dir: destDir,
    });
  });

  it("defaults the destination to a per-run directory instead of the working directory", async () => {
    vi.mocked(ghCmd).mockResolvedValue({ stdout: "", stderr: "", exitCode: 1 });
    const handler = server.handlers.get("run-download")!;

    const result = await handler({ runId: 99, path: cwd });

    expect(result.structuredContent).toMatchObject({
      dir: resolve(cwd, "run-99-artifacts"),
    });
  });
});
