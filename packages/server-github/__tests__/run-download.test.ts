import { describe, it, expect } from "vitest";
import { formatRunDownload } from "../src/lib/formatters.js";
import type { RunDownloadResult } from "../src/schemas/index.js";

describe("formatRunDownload", () => {
  it("lists each downloaded artifact with its file count and bytes", () => {
    const data: RunDownloadResult = {
      runId: 42,
      status: "downloaded",
      dir: "/work/out",
      artifacts: [
        { name: "visual-actual", dir: "/work/out/visual-actual", fileCount: 3, totalBytes: 2048 },
      ],
    };
    expect(formatRunDownload(data)).toBe(
      "Downloaded 1 artifact(s) from run #42 to /work/out\n  visual-actual: 3 file(s), 2048 bytes → /work/out/visual-actual",
    );
  });

  it("reports the error type when the download fails", () => {
    const data: RunDownloadResult = {
      runId: 7,
      status: "error",
      dir: "/work/out",
      artifacts: [],
      errorType: "expired",
      errorMessage: "artifact has expired",
    };
    expect(formatRunDownload(data)).toBe(
      "Download failed for run #7 (expired): artifact has expired",
    );
  });
});
