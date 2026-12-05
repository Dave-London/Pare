import type {
  PrViewResult,
  PrListResult,
  PrCreateResult,
  PrMergeResult,
  PrDiffResult,
  CommentResult,
  PrReviewResult,
  EditResult,
  PrChecksResult,
  PrCloseResult,
  PrReopenResult,
  PrReadyResult,
  IssueViewResult,
  IssueListResult,
  IssueCreateResult,
  IssueCloseResult,
  RunViewResult,
  RunListResult,
  RunRerunResult,
  RunDownloadResult,
  ReleaseCreateResult,
  GistCreateResult,
  ReleaseListResult,
  ApiResult,
  LabelListResult,
  LabelCreateResult,
  SecretListResult,
  SecretMutationResult,
  VariableListResult,
  VariableMutationResult,
  RepoViewResult,
  RepoCloneResult,
  DiscussionListResult,
} from "../schemas/index.js";

// ── Full formatters ──────────────────────────────────────────────────

/**
 * Renders a one-line note when a `body` field was shortened (issue #1067), so
 * a human reader knows the text they see is not the whole story.
 */
function bodyTruncationNote(data: { bodyTruncated?: boolean; bodyLength?: number }): string[] {
  if (!data.bodyTruncated) return [];
  const original = data.bodyLength !== undefined ? ` (original ${data.bodyLength} chars)` : "";
  return [
    `  body truncated${original} - <details> blocks collapsed and/or capped; raise maxBodyLength or set it to 0 for the full text`,
  ];
}

/** Formats structured PR view data into human-readable text. */
export function formatPrView(data: PrViewResult): string {
  const lines = [
    `PR #${data.number}: ${data.title} (${data.state})`,
    `  mergeable: ${data.mergeable}, review: ${data.reviewDecision || "none"}`,
    `  +${data.additions} -${data.deletions} (${data.changedFiles} files)`,
  ];
  // S-gap: Show author, labels, isDraft, assignees
  if (data.author) lines.push(`  author: @${data.author}`);
  if (data.isDraft !== undefined) lines.push(`  draft: ${data.isDraft}`);
  if (data.labels && data.labels.length > 0) lines.push(`  labels: ${data.labels.join(", ")}`);
  if (data.assignees && data.assignees.length > 0)
    lines.push(`  assignees: ${data.assignees.join(", ")}`);
  if (data.milestone) lines.push(`  milestone: ${data.milestone}`);
  if (data.createdAt) lines.push(`  created: ${data.createdAt}`);
  if (data.updatedAt) lines.push(`  updated: ${data.updatedAt}`);
  if ((data.checks ?? []).length > 0) {
    lines.push(`  checks:`);
    for (const c of data.checks ?? []) {
      lines.push(`    ${c.name}: ${c.status} (${c.conclusion ?? "pending"})`);
    }
  }
  // P1-gap #147: Show reviews
  if (data.reviews && data.reviews.length > 0) {
    lines.push(`  reviews:`);
    for (const r of data.reviews) {
      const bodySnippet = r.body
        ? ` — ${r.body.slice(0, 80)}${r.body.length > 80 ? "..." : ""}`
        : "";
      lines.push(`    @${r.author}: ${r.state}${bodySnippet}`);
    }
  }
  lines.push(...formatCommentLines(data.comments));
  if (data.body) {
    lines.push(`  body: ${data.body.slice(0, 200)}${data.body.length > 200 ? "..." : ""}`);
  }
  lines.push(...bodyTruncationNote(data));
  return lines.join("\n");
}

/** Formats structured PR list data into human-readable text. */
/** Note for a search that matched other repositories (#1173). */
function excludedNote(excluded: unknown): string {
  return typeof excluded === "number" && excluded > 0
    ? ` (${excluded} result(s) from other repositories excluded)`
    : "";
}

export function formatPrList(data: PrListResult): string {
  const total = data.prs.length;
  if (total === 0) return `No pull requests found.${excludedNote(data.excludedOtherRepos)}`;

  const lines = [`${total} pull requests${excludedNote(data.excludedOtherRepos)}:`];
  for (const pr of data.prs) {
    const branch = pr.headBranch ? ` [${pr.headBranch}]` : "";
    const author = pr.author ? ` @${pr.author}` : "";
    const labels = pr.labels && pr.labels.length > 0 ? ` {${pr.labels.join(", ")}}` : "";
    const draft = pr.isDraft ? " (draft)" : "";
    lines.push(`  #${pr.number} ${pr.title} (${pr.state})${branch}${author}${labels}${draft}`);
  }
  return lines.join("\n");
}

/** Formats structured PR create data into human-readable text. */
export function formatPrCreate(data: PrCreateResult): string {
  return `Created PR #${data.number}: ${data.url}`;
}

/** Formats structured PR merge data into human-readable text. */
export function formatPrMerge(data: PrMergeResult): string {
  const branchInfo =
    data.branchDeleted !== undefined
      ? data.branchDeleted
        ? " (branch deleted)"
        : " (branch kept)"
      : "";
  const shaInfo = data.mergeCommitSha ? ` [${data.mergeCommitSha.slice(0, 7)}]` : "";

  if (data.state === "auto-merge-enabled") {
    return `Auto-merge enabled for PR #${data.number} via ${data.method}`;
  }
  if (data.state === "auto-merge-disabled") {
    return `Auto-merge disabled for PR #${data.number}`;
  }
  return `Merged PR #${data.number} via ${data.method}${shaInfo}${branchInfo}`;
}

/** Formats structured comment result into human-readable text. */
export function formatComment(data: CommentResult): string {
  const op = data.operation ? `${data.operation}d` : "added";
  const idPart = data.commentId ? ` (id: ${data.commentId})` : "";
  return `Comment ${op}${idPart}: ${data.url ?? ""}`;
}

/** Formats structured PR review data into human-readable text. */
export function formatPrReview(data: PrReviewResult): string {
  const errorPart = data.errorType ? ` [error: ${data.errorType}]` : "";
  return `Reviewed PR #${data.number} (${data.event})${errorPart}`;
}

/** Formats structured PR update data into human-readable text. */
export function formatPrUpdate(data: EditResult): string {
  return `Updated PR #${data.number}: ${data.url}`;
}

/** Formats structured PR checks data into human-readable text. */
export function formatPrChecks(data: PrChecksResult): string {
  const summary = data.summary ?? {
    total: 0,
    passed: 0,
    failed: 0,
    pending: 0,
    skipped: 0,
    cancelled: 0,
  };
  const lines = [
    `PR #${data.pr}: ${summary.total} checks (${summary.passed} passed, ${summary.failed} failed, ${summary.pending} pending)`,
  ];
  // Issue #1077: zero checks must never read as success.
  if (summary.total === 0) {
    lines.push(
      data.timedOut
        ? "  no checks appeared before the watch deadline - NOT a passing state"
        : "  no checks reported - NOT a passing state (conclusion: none)",
    );
  }
  const runs = pendingRunsNote(data.pendingRuns);
  if (runs) lines.push(`  ${runs}`);
  for (const c of data.checks ?? []) {
    const workflow = c.workflow ? ` [${c.workflow}]` : "";
    lines.push(`  ${c.name}: ${c.state} (${c.bucket})${workflow}`);
  }
  return lines.join("\n");
}

/** Compact PR checks: summary counts with checks array for schema compliance. */
export interface PrChecksCompact {
  [key: string]: unknown;
  pr: number;
  checks: PrChecksResult["checks"];
  summary: PrChecksResult["summary"];
}

export function compactPrChecksMap(data: PrChecksResult): PrChecksCompact {
  const summary = data.summary ?? {
    total: 0,
    passed: 0,
    failed: 0,
    pending: 0,
    skipped: 0,
    cancelled: 0,
  };
  return {
    pr: data.pr,
    checks: data.checks ?? [],
    summary,
    ...(data.conclusion ? { conclusion: data.conclusion } : {}),
    ...(data.timedOut !== undefined ? { timedOut: data.timedOut } : {}),
    ...(data.errorType ? { errorType: data.errorType } : {}),
    ...(data.errorMessage ? { errorMessage: data.errorMessage } : {}),
    ...(data.pollCount !== undefined ? { pollCount: data.pollCount } : {}),
    ...(data.waitedSeconds !== undefined ? { waitedSeconds: data.waitedSeconds } : {}),
    ...(data.pendingRuns?.length ? { pendingRuns: data.pendingRuns } : {}),
  };
}

/** Line for workflow runs that have not finished although the checks have (#1159). */
function pendingRunsNote(runs: unknown): string | undefined {
  return Array.isArray(runs) && runs.length > 0
    ? `workflow runs not finished: ${runs.join(", ")} - NOT a passing state`
    : undefined;
}

export function formatPrChecksCompact(data: PrChecksCompact): string {
  const summary = data.summary ?? { total: 0, passed: 0, failed: 0, pending: 0 };
  const head = `PR #${data.pr}: ${summary.total} checks (${summary.passed} passed, ${summary.failed} failed, ${summary.pending} pending)`;
  // Issue #1077: zero checks must never read as success.
  if (summary.total === 0) return `${head} - no checks reported, NOT a passing state`;
  const runs = pendingRunsNote(data.pendingRuns);
  return runs ? `${head} - ${runs}` : head;
}

/** Formats structured PR diff data into a human-readable file change summary. */
export function formatPrDiff(diff: PrDiffResult): string {
  const totalFiles = diff.files.length;
  const totalAdditions = diff.files.reduce((sum, f) => sum + f.additions, 0);
  const totalDeletions = diff.files.reduce((sum, f) => sum + f.deletions, 0);
  const files = diff.files
    .map((f) => {
      const binaryTag = f.binary ? " (binary)" : "";
      return `  ${f.file} +${f.additions} -${f.deletions}${binaryTag}`;
    })
    .join("\n");
  const truncatedNote = diff.truncated ? " (truncated)" : "";
  return `${totalFiles} files changed, +${totalAdditions} -${totalDeletions}${truncatedNote}\n${files}`;
}

/** Formats structured issue view data into human-readable text. */
export function formatIssueView(data: IssueViewResult): string {
  const lines = [
    `Issue #${data.number}: ${data.title} (${data.state})`,
    `  created: ${data.createdAt}`,
    `  ${data.url}`,
  ];
  // S-gap: Show new fields
  if (data.author) lines.push(`  author: @${data.author}`);
  if (data.stateReason) lines.push(`  reason: ${data.stateReason}`);
  if (data.milestone) lines.push(`  milestone: ${data.milestone}`);
  if (data.updatedAt) lines.push(`  updated: ${data.updatedAt}`);
  if (data.closedAt) lines.push(`  closed: ${data.closedAt}`);
  if (data.isPinned) lines.push(`  pinned: true`);
  if (data.labels.length > 0) {
    lines.push(`  labels: ${data.labels.join(", ")}`);
  }
  if (data.assignees.length > 0) {
    lines.push(`  assignees: ${data.assignees.join(", ")}`);
  }
  if (data.body) {
    lines.push(`  body: ${data.body.slice(0, 200)}${data.body.length > 200 ? "..." : ""}`);
  }
  lines.push(...bodyTruncationNote(data));
  return lines.join("\n");
}

/** Formats structured issue list data into human-readable text. */
export function formatIssueList(data: IssueListResult): string {
  const total = data.issues.length;
  if (total === 0) return `No issues found.${excludedNote(data.excludedOtherRepos)}`;

  const lines = [`${total} issues${excludedNote(data.excludedOtherRepos)}:`];
  for (const issue of data.issues) {
    const labels = (issue.labels ?? []).length > 0 ? ` [${(issue.labels ?? []).join(", ")}]` : "";
    const author = issue.author ? ` @${issue.author}` : "";
    lines.push(`  #${issue.number} ${issue.title} (${issue.state})${labels}${author}`);
  }
  return lines.join("\n");
}

/** Formats structured issue create data into human-readable text. */
export function formatIssueCreate(data: IssueCreateResult): string {
  return `Created issue #${data.number}: ${data.url}`;
}

/** Formats structured issue close data into human-readable text. */
export function formatIssueClose(data: IssueCloseResult): string {
  const reasonPart = data.reason ? ` (${data.reason})` : "";
  const alreadyPart = data.alreadyClosed ? " [already closed]" : "";
  const urlPart = data.url ? `: ${data.url}` : "";
  const commentPart =
    data.commentPosted === false
      ? " [comment NOT posted: the issue was already closed; use issue-comment]"
      : "";
  return `Closed issue #${data.number}${reasonPart}${urlPart}${alreadyPart}${commentPart}`;
}

/** Formats structured pr-close data into human-readable text. */
export function formatPrClose(data: PrCloseResult): string {
  const alreadyPart = data.alreadyClosed ? " [already closed]" : "";
  const branchPart = data.deletedBranch ? " [branch deleted]" : "";
  if (data.errorMessage && !data.url) {
    return `Failed to close PR #${data.number}: ${data.errorMessage}`;
  }
  return `Closed PR #${data.number}: ${data.url}${alreadyPart}${branchPart}`;
}

/** Formats structured pr-reopen data into human-readable text. */
export function formatPrReopen(data: PrReopenResult): string {
  const alreadyPart = data.alreadyOpen ? " [already open]" : "";
  if (data.errorMessage && !data.url) {
    return `Failed to reopen PR #${data.number}: ${data.errorMessage}`;
  }
  return `Reopened PR #${data.number}: ${data.url}${alreadyPart}`;
}

/** Formats structured pr-ready data into human-readable text. */
export function formatPrReady(data: PrReadyResult): string {
  if (data.errorMessage && !data.url) {
    return `Failed to mark PR #${data.number}: ${data.errorMessage}`;
  }
  const verb = data.isDraft ? "Converted PR to draft" : "Marked PR as ready for review";
  return `${verb} #${data.number}: ${data.url}`;
}

/** Formats structured issue update data into human-readable text. */
export function formatIssueUpdate(data: EditResult): string {
  return `Updated issue #${data.number}: ${data.url}`;
}

/** Formats structured run view data into human-readable text. */
export function formatRunView(data: RunViewResult): string {
  const lines = [
    `Run #${data.id}: ${data.workflowName} / ${data.name} (${data.status})`,
    `  conclusion: ${data.conclusion ?? "pending"}`,
    `  branch: ${data.headBranch}`,
    `  created: ${data.createdAt}`,
    `  ${data.url}`,
  ];
  if (data.headSha) lines.push(`  sha: ${data.headSha}`);
  if (data.event) lines.push(`  event: ${data.event}`);
  if (data.startedAt) lines.push(`  started: ${data.startedAt}`);
  if (data.attempt !== undefined) lines.push(`  attempt: ${data.attempt}`);
  if ((data.jobs ?? []).length > 0) {
    lines.push(`  jobs:`);
    for (const j of data.jobs ?? []) {
      lines.push(`    ${j.name}: ${j.status} (${j.conclusion ?? "pending"})`);
      // S-gap: Show steps if present
      if (j.steps && j.steps.length > 0) {
        for (const s of j.steps) {
          lines.push(`      ${s.name}: ${s.status} (${s.conclusion ?? "pending"})`);
        }
      }
    }
  }
  return lines.join("\n");
}

/** Formats structured run list data into human-readable text. */
export function formatRunList(data: RunListResult): string {
  const total = data.runs.length;
  if (total === 0) return "No workflow runs found.";

  const lines = [`${total} workflow runs:`];
  for (const r of data.runs) {
    const conclusion = r.conclusion ? ` → ${r.conclusion}` : "";
    const sha = r.headSha ? ` ${r.headSha.slice(0, 7)}` : "";
    const evt = r.event ? ` (${r.event})` : "";
    lines.push(
      `  #${r.id} ${r.workflowName} / ${r.name} (${r.status}${conclusion}) [${r.headBranch}]${sha}${evt}`,
    );
  }
  return lines.join("\n");
}

// ── Compact types, mappers, and formatters ───────────────────────────

/** Compact PR view: key fields, no body or checks details. */
export interface PrViewCompact {
  [key: string]: unknown;
  number: number;
  state: string;
  title: string;
  mergeable: string;
  reviewDecision: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  checksTotal: number;
  /** Kept in compact mode: the caller asked for them explicitly (#1259). */
  comments?: PrViewResult["comments"];
}

export function compactPrViewMap(data: PrViewResult): PrViewCompact {
  return {
    number: data.number,
    state: data.state,
    title: data.title,
    mergeable: data.mergeable,
    reviewDecision: data.reviewDecision,
    additions: data.additions,
    deletions: data.deletions,
    changedFiles: data.changedFiles,
    checksTotal: (data.checks ?? []).length,
    ...(data.comments ? { comments: data.comments } : {}),
  };
}

export function formatPrViewCompact(data: PrViewCompact): string {
  const head = `PR #${data.number}: ${data.title} (${data.state}) +${data.additions} -${data.deletions} (${data.changedFiles} files), ${data.checksTotal} checks`;
  return [head, ...formatCommentLines(data.comments)].join("\n");
}

/** One line per comment: `@author: first 80 chars of body`. */
function formatCommentLines(comments: PrViewResult["comments"]): string[] {
  if (!comments) return [];
  if (comments.length === 0) return ["  comments: none"];
  return [
    `  comments (${comments.length}):`,
    ...comments.map((c) => {
      const body = (c.body ?? "").replace(/\s+/g, " ").trim();
      return `    @${c.author ?? "unknown"}: ${body.slice(0, 80)}${body.length > 80 ? "..." : ""}`;
    }),
  ];
}

/** Compact PR list: number, title, state only. */
export interface PrListCompact {
  [key: string]: unknown;
  prs: { number: number; title: string; state: string }[];
}

export function compactPrListMap(data: PrListResult): PrListCompact {
  return {
    prs: data.prs.map((pr) => ({
      number: pr.number,
      title: pr.title,
      state: pr.state,
    })),
    ...(data.excludedOtherRepos ? { excludedOtherRepos: data.excludedOtherRepos } : {}),
  };
}

export function formatPrListCompact(data: PrListCompact): string {
  const total = data.prs.length;
  if (total === 0) return `No pull requests found.${excludedNote(data.excludedOtherRepos)}`;
  const lines = [`${total} PRs${excludedNote(data.excludedOtherRepos)}:`];
  for (const pr of data.prs) {
    lines.push(`  #${pr.number} ${pr.title} (${pr.state})`);
  }
  return lines.join("\n");
}

/** Compact PR diff: file-level stats only, no chunks or aggregate totals. */
export interface PrDiffCompact {
  [key: string]: unknown;
  files: Array<{
    file: string;
    status: "added" | "modified" | "deleted" | "renamed" | "copied";
    additions: number;
    deletions: number;
  }>;
}

export function compactPrDiffMap(data: PrDiffResult): PrDiffCompact {
  return {
    files: data.files.map((f) => ({
      file: f.file,
      status: f.status,
      additions: f.additions,
      deletions: f.deletions,
    })),
  };
}

export function formatPrDiffCompact(diff: PrDiffCompact): string {
  const totalFiles = diff.files.length;
  const files = diff.files.map((f) => `  ${f.file} +${f.additions} -${f.deletions}`).join("\n");
  return `${totalFiles} files changed\n${files}`;
}

/** Compact issue view: key fields, no body. */
export interface IssueViewCompact {
  [key: string]: unknown;
  number: number;
  state: string;
  title: string;
  url: string;
  labels: string[];
  assignees: string[];
  createdAt: string;
}

export function compactIssueViewMap(data: IssueViewResult): IssueViewCompact {
  return {
    number: data.number,
    state: data.state,
    title: data.title,
    url: data.url,
    labels: data.labels,
    assignees: data.assignees,
    createdAt: data.createdAt,
  };
}

export function formatIssueViewCompact(data: IssueViewCompact): string {
  const labels = data.labels.length > 0 ? ` [${data.labels.join(", ")}]` : "";
  return `Issue #${data.number}: ${data.title} (${data.state})${labels}`;
}

/** Compact issue list: number, title, state only. */
export interface IssueListCompact {
  [key: string]: unknown;
  issues: { number: number; title: string; state: string }[];
}

export function compactIssueListMap(data: IssueListResult): IssueListCompact {
  return {
    issues: data.issues.map((i) => ({
      number: i.number,
      title: i.title,
      state: i.state,
    })),
    ...(data.excludedOtherRepos ? { excludedOtherRepos: data.excludedOtherRepos } : {}),
  };
}

export function formatIssueListCompact(data: IssueListCompact): string {
  const total = data.issues.length;
  if (total === 0) return `No issues found.${excludedNote(data.excludedOtherRepos)}`;
  const lines = [`${total} issues${excludedNote(data.excludedOtherRepos)}:`];
  for (const i of data.issues) {
    lines.push(`  #${i.number} ${i.title} (${i.state})`);
  }
  return lines.join("\n");
}

/** Compact run view: key fields, no jobs. */
export interface RunViewCompact {
  [key: string]: unknown;
  id: number;
  status: string;
  conclusion: string | null;
  workflowName: string;
  headBranch: string;
  jobsTotal: number;
  url: string;
}

export function compactRunViewMap(data: RunViewResult): RunViewCompact {
  return {
    id: data.id,
    status: data.status,
    conclusion: data.conclusion,
    workflowName: data.workflowName,
    headBranch: data.headBranch,
    jobsTotal: (data.jobs ?? []).length,
    url: data.url,
  };
}

export function formatRunViewCompact(data: RunViewCompact): string {
  const conclusion = data.conclusion ? ` → ${data.conclusion}` : "";
  return `Run #${data.id}: ${data.workflowName} (${data.status}${conclusion}) [${data.headBranch}], ${data.jobsTotal} jobs`;
}

/** Compact run list: id, workflow, status only. */
export interface RunListCompact {
  [key: string]: unknown;
  runs: { id: number; workflowName: string; status: string; conclusion: string | null }[];
}

export function compactRunListMap(data: RunListResult): RunListCompact {
  return {
    runs: data.runs.map((r) => ({
      id: r.id,
      workflowName: r.workflowName,
      status: r.status,
      conclusion: r.conclusion,
    })),
  };
}

export function formatRunListCompact(data: RunListCompact): string {
  const total = data.runs.length;
  if (total === 0) return "No workflow runs found.";
  const lines = [`${total} runs:`];
  for (const r of data.runs) {
    const conclusion = r.conclusion ? ` → ${r.conclusion}` : "";
    lines.push(`  #${r.id} ${r.workflowName} (${r.status}${conclusion})`);
  }
  return lines.join("\n");
}

/** Formats structured run rerun data into human-readable text. */
export function formatRunRerun(data: RunRerunResult): string {
  const mode = data.failedOnly ? "failed jobs only" : data.job ? `job ${data.job}` : "all jobs";
  const urlPart = data.url ? `: ${data.url}` : "";
  const attemptPart = data.attempt !== undefined ? `, attempt #${data.attempt}` : "";
  const newUrlPart = data.newRunUrl ? ` → ${data.newRunUrl}` : "";
  return `Rerun requested for run #${data.runId} (${mode})${attemptPart}${urlPart}${newUrlPart}`;
}

/** Formats structured run-download data into human-readable text. */
export function formatRunDownload(data: RunDownloadResult): string {
  if (data.status === "error") {
    return `Download failed for run #${data.runId} (${data.errorType ?? "unknown"}): ${data.errorMessage ?? ""}`.trimEnd();
  }
  const lines = data.artifacts.map(
    (a) => `  ${a.name}: ${a.fileCount} file(s), ${a.totalBytes} bytes → ${a.dir}`,
  );
  return [
    `Downloaded ${data.artifacts.length} artifact(s) from run #${data.runId} to ${data.dir}`,
    ...lines,
  ].join("\n");
}

// ── Gist ────────────────────────────────────────────────────────────

/** Formats structured gist create data into human-readable text. */
export function formatGistCreate(data: GistCreateResult): string {
  const visibility = data.public ? "public" : "secret";
  const filesPart = data.files && data.files.length > 0 ? ` (${data.files.join(", ")})` : "";
  const descPart = data.description ? ` — ${data.description}` : "";
  return `Created ${visibility} gist ${data.id}: ${data.url}${filesPart}${descPart}`;
}

// ── Release ─────────────────────────────────────────────────────────

/** Formats structured release create data into human-readable text. */
export function formatReleaseCreate(data: ReleaseCreateResult): string {
  const flags = [data.draft ? "draft" : "", data.prerelease ? "prerelease" : ""]
    .filter(Boolean)
    .join(", ");
  const suffix = flags ? ` (${flags})` : "";
  return `Created release ${data.tag}${suffix}: ${data.url}`;
}

/** Formats structured release list data into human-readable text. */
export function formatReleaseList(data: ReleaseListResult): string {
  const total = data.releases.length;
  if (total === 0) return "No releases found.";

  const lines = [`${total} releases:`];
  for (const r of data.releases) {
    const flags = [
      r.draft ? "draft" : "",
      r.prerelease ? "prerelease" : "",
      r.isLatest ? "latest" : "",
    ]
      .filter(Boolean)
      .join(", ");
    const suffix = flags ? ` (${flags})` : "";
    lines.push(`  ${r.tag} ${r.name}${suffix} — ${r.publishedAt ?? ""}`);
  }
  return lines.join("\n");
}

/** Compact release list: tag, name, and flags only. */
export interface ReleaseListCompact {
  [key: string]: unknown;
  releases: { tag: string; name: string; draft: boolean; prerelease: boolean }[];
}

export function compactReleaseListMap(data: ReleaseListResult): ReleaseListCompact {
  return {
    releases: data.releases.map((r) => ({
      tag: r.tag,
      name: r.name,
      draft: r.draft,
      prerelease: r.prerelease,
    })),
  };
}

export function formatReleaseListCompact(data: ReleaseListCompact): string {
  const total = data.releases.length;
  if (total === 0) return "No releases found.";
  const lines = [`${total} releases:`];
  for (const r of data.releases) {
    const flags = [r.draft ? "draft" : "", r.prerelease ? "prerelease" : ""]
      .filter(Boolean)
      .join(", ");
    const suffix = flags ? ` (${flags})` : "";
    lines.push(`  ${r.tag} ${r.name}${suffix}`);
  }
  return lines.join("\n");
}

// ── Label ───────────────────────────────────────────────────────────

/** Formats structured label list data into human-readable text. */
export function formatLabelList(data: LabelListResult): string {
  const total = data.labels.length;
  if (total === 0) return "No labels found.";

  const lines = [`${total} labels:`];
  for (const l of data.labels) {
    const desc = l.description ? ` — ${l.description}` : "";
    const def = l.isDefault ? " (default)" : "";
    lines.push(`  ${l.name} #${l.color}${def}${desc}`);
  }
  return lines.join("\n");
}

/** Formats structured label create data into human-readable text. */
export function formatLabelCreate(data: LabelCreateResult): string {
  const colorPart = data.color ? ` #${data.color}` : "";
  const descPart = data.description ? ` — ${data.description}` : "";
  const errorPart = data.errorType ? ` [error: ${data.errorType}]` : "";
  return `Created label "${data.name}"${colorPart}${descPart}${errorPart}`;
}

// ── Actions secrets / variables ─────────────────────────────────────

export function formatSecretList(data: SecretListResult): string {
  const total = data.secrets.length;
  if (total === 0) return `No ${data.scope} secrets found.`;
  const lines = [`${total} ${data.scope} secrets:`];
  for (const secret of data.secrets) {
    const updated = secret.updatedAt ? ` updated ${secret.updatedAt}` : "";
    const visibility = secret.visibility ? ` (${secret.visibility})` : "";
    lines.push(`  ${secret.name}${visibility}${updated}`);
  }
  return lines.join("\n");
}

export function formatSecretMutation(data: SecretMutationResult): string {
  const verb = data.action === "set" ? "Set" : "Deleted";
  const errorPart = data.errorType ? ` [error: ${data.errorType}]` : "";
  return `${verb} ${data.scope} secret "${data.name}"${errorPart}`;
}

export function formatVariableList(data: VariableListResult): string {
  const total = data.variables.length;
  if (total === 0) return `No ${data.scope} variables found.`;
  const lines = [`${total} ${data.scope} variables:`];
  for (const variable of data.variables) {
    const value = variable.value !== undefined ? `=${variable.value}` : "";
    const updated = variable.updatedAt ? ` updated ${variable.updatedAt}` : "";
    const visibility = variable.visibility ? ` (${variable.visibility})` : "";
    lines.push(`  ${variable.name}${value}${visibility}${updated}`);
  }
  return lines.join("\n");
}

export function formatVariableMutation(data: VariableMutationResult): string {
  const verb = data.action === "set" ? "Set" : "Deleted";
  const errorPart = data.errorType ? ` [error: ${data.errorType}]` : "";
  return `${verb} ${data.scope} variable "${data.name}"${errorPart}`;
}

/** Formats run view with log output. */
/** Head and tail kept in the text preview of a run log. The tail is larger:
 *  test runners print their failures and tracebacks last (#1108). */
const RUN_LOG_PREVIEW_HEAD = 500;
const RUN_LOG_PREVIEW_TAIL = 3500;

export function formatRunViewLog(data: RunViewResult): string {
  const logs = data.logs ?? "";
  let header = `Run #${data.id}: ${data.workflowName} (${data.status})`;
  if (data.logsTotalLines !== undefined) {
    const matched =
      data.logsMatchedLines !== undefined ? `, ${data.logsMatchedLines} matching grep` : "";
    header += `\nLog: ${data.logsReturnedLines ?? "?"} of ${data.logsTotalLines} lines${matched}`;
    if (data.logsTruncated) {
      header += " (truncated: narrow with job, grep or logFailed, or set tailLines)";
    }
  }
  const logsPreview =
    logs.length > RUN_LOG_PREVIEW_HEAD + RUN_LOG_PREVIEW_TAIL
      ? `${logs.slice(0, RUN_LOG_PREVIEW_HEAD)}\n... (truncated; the full log is in the structured \`logs\` field) ...\n${logs.slice(-RUN_LOG_PREVIEW_TAIL)}`
      : logs;
  return `${header}\n\n${logsPreview}`;
}

// ── Repo ────────────────────────────────────────────────────────────

/** Formats structured repo view data into human-readable text. */
export function formatRepoView(data: RepoViewResult): string {
  const lines = [
    `${data.owner}/${data.name}${data.isPrivate ? " (private)" : ""}`,
    `  ${data.description ?? "(no description)"}`,
    `  ${data.url}`,
    `  default branch: ${data.defaultBranch}`,
    `  stars: ${data.stars}, forks: ${data.forks}`,
  ];
  if (data.isArchived) lines.push(`  archived: true`);
  if (data.isFork) lines.push(`  fork: true`);
  if (data.languages && data.languages.length > 0)
    lines.push(`  languages: ${data.languages.join(", ")}`);
  if (data.topics && data.topics.length > 0) lines.push(`  topics: ${data.topics.join(", ")}`);
  if (data.license) lines.push(`  license: ${data.license}`);
  if (data.homepageUrl) lines.push(`  homepage: ${data.homepageUrl}`);
  if (data.createdAt) lines.push(`  created: ${data.createdAt}`);
  if (data.pushedAt) lines.push(`  pushed: ${data.pushedAt}`);
  return lines.join("\n");
}

/** Compact repo view: key fields only. */
export interface RepoViewCompact {
  [key: string]: unknown;
  name: string;
  owner: string;
  url: string;
  defaultBranch: string;
  isPrivate: boolean;
  stars: number;
  forks: number;
}

export function compactRepoViewMap(data: RepoViewResult): RepoViewCompact {
  return {
    name: data.name,
    owner: data.owner,
    url: data.url,
    defaultBranch: data.defaultBranch,
    isPrivate: data.isPrivate,
    stars: data.stars,
    forks: data.forks,
  };
}

export function formatRepoViewCompact(data: RepoViewCompact): string {
  const vis = data.isPrivate ? " (private)" : "";
  return `${data.owner}/${data.name}${vis} — ${data.stars} stars, ${data.forks} forks [${data.defaultBranch}]`;
}

/** Formats structured repo clone data into human-readable text. */
export function formatRepoClone(data: RepoCloneResult): string {
  if (!data.success) {
    const errorPart = data.errorType ? ` [${data.errorType}]` : "";
    return `Clone failed for ${data.repo}${errorPart}: ${data.errorMessage ?? data.message}`;
  }
  const dirPart = data.directory ? ` into ${data.directory}` : "";
  return `Cloned ${data.repo}${dirPart}`;
}

// ── Discussion ──────────────────────────────────────────────────────

/** Formats structured discussion list data into human-readable text. */
export function formatDiscussionList(data: DiscussionListResult): string {
  const totalCount = data.discussions.length;
  if (totalCount === 0) return "No discussions found.";

  const lines = [`${totalCount} discussions:`];
  for (const d of data.discussions) {
    const answered = d.isAnswered ? " (answered)" : "";
    const comments = d.comments > 0 ? ` [${d.comments} comments]` : "";
    lines.push(`  #${d.number} ${d.title} [${d.category}] @${d.author}${answered}${comments}`);
  }
  return lines.join("\n");
}

/** Compact discussion list: number, title, category only. */
export interface DiscussionListCompact {
  [key: string]: unknown;
  discussions: { number: number; title: string; category: string; isAnswered: boolean }[];
}

export function compactDiscussionListMap(data: DiscussionListResult): DiscussionListCompact {
  return {
    discussions: data.discussions.map((d) => ({
      number: d.number,
      title: d.title,
      category: d.category,
      isAnswered: d.isAnswered,
    })),
  };
}

export function formatDiscussionListCompact(data: DiscussionListCompact): string {
  const totalCount = data.discussions.length;
  if (totalCount === 0) return "No discussions found.";
  const lines = [`${totalCount} discussions:`];
  for (const d of data.discussions) {
    const answered = d.isAnswered ? " (answered)" : "";
    lines.push(`  #${d.number} ${d.title} [${d.category}]${answered}`);
  }
  return lines.join("\n");
}

// ── API ─────────────────────────────────────────────────────────────

/** Formats structured API result into human-readable text. */
export function formatApi(data: ApiResult): string {
  const bodyStr = typeof data.body === "string" ? data.body : JSON.stringify(data.body, null, 2);
  const preview = bodyStr.length > 500 ? bodyStr.slice(0, 500) + "..." : bodyStr;
  // P1-gap #141: Include error body in formatted output
  const errorPart = data.errorMessage
    ? `\nError: ${data.errorMessage}`
    : data.errorBody
      ? `\nError: ${typeof data.errorBody === "string" ? data.errorBody : JSON.stringify(data.errorBody)}`
      : "";
  const contentType = data.responseHeaders?.["content-type"];
  const typePart = typeof data.body === "string" && contentType ? ` (${contentType})` : "";
  const cutPart = data.bodyTruncated
    ? `\n(non-JSON error body cut to ${bodyStr.length} of ${data.bodyLength} characters)`
    : "";
  return `${data.method} ${data.endpoint} → ${data.statusCode}${typePart}\n${preview}${cutPart}${errorPart}`;
}
