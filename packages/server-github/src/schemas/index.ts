import { z } from "zod";

/** Zod schema for a comment returned by issue-view and pr-view (`comments: true`). */
export const IssueCommentSchema = z.object({
  author: z.string().optional(),
  createdAt: z.string().optional(),
  body: z.string().optional(),
  /** True when this comment body was collapsed/capped (see `maxBodyLength`). */
  bodyTruncated: z.boolean().optional(),
});

export type IssueComment = z.infer<typeof IssueCommentSchema>;

// ── PR schemas ───────────────────────────────────────────────────────

/** Zod schema for a single status check on a PR. */
export const PrCheckSchema = z.object({
  name: z.string(),
  status: z.string(),
  conclusion: z.string().nullable(),
});

/** Zod schema for a single review on a PR (P1-gap #147). */
export const PrReviewItemSchema = z.object({
  author: z.string(),
  state: z.string(),
  body: z.string().optional(),
  /** True when this review body was collapsed/capped (see `maxBodyLength`). */
  bodyTruncated: z.boolean().optional(),
  submittedAt: z.string().optional(),
});

/** Zod schema for structured pr-view output. */
export const PrViewResultSchema = z.object({
  number: z.number(),
  state: z.string(),
  title: z.string(),
  body: z.string().nullable().optional(),
  /**
   * True when `body` was shortened — `<details>` blocks collapsed to their
   * `<summary>` and/or the text capped at `maxBodyLength` (issue #1067).
   */
  bodyTruncated: z.boolean().optional(),
  /** Character length of the original, untruncated body. Only set when truncated. */
  bodyLength: z.number().optional(),
  mergeable: z.string(),
  reviewDecision: z.string(),
  checks: z.array(PrCheckSchema).optional(),
  additions: z.number(),
  deletions: z.number(),
  changedFiles: z.number(),
  checksTotal: z.number().optional(),
  // S-gap: Add author, labels, isDraft, assignees, createdAt, updatedAt, milestone, projectItems
  author: z.string().optional(),
  labels: z.array(z.string()).optional(),
  isDraft: z.boolean().optional(),
  assignees: z.array(z.string()).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  milestone: z.string().nullable().optional(),
  projectItems: z.array(z.string()).optional(),
  // P1-gap #147: Add multi-reviewer visibility
  reviews: z.array(PrReviewItemSchema).optional(),
  /** Conversation comments, present when requested with `comments: true` (#1259). */
  comments: z.array(IssueCommentSchema).optional(),
  /** Summary of commits in the PR (count + latest SHA). */
  commitCount: z.number().optional(),
  latestCommitSha: z.string().optional(),
});

export type PrViewResult = z.infer<typeof PrViewResultSchema>;

/** Zod schema for a single PR in list output. */
export const PrListItemSchema = z.object({
  number: z.number(),
  state: z.string(),
  title: z.string(),
  url: z.string().optional(),
  headBranch: z.string().optional(),
  author: z.string().optional(),
  // S-gap: Add labels, isDraft, baseBranch, reviewDecision, mergeable
  labels: z.array(z.string()).optional(),
  isDraft: z.boolean().optional(),
  baseBranch: z.string().optional(),
  reviewDecision: z.string().optional(),
  mergeable: z.string().optional(),
});

/** Zod schema for structured pr-list output. */
export const PrListResultSchema = z.object({
  prs: z.array(PrListItemSchema),
  /** Results from other repositories dropped from a `search` (#1173). */
  excludedOtherRepos: z.number().optional(),
});

export type PrListResult = z.infer<typeof PrListResultSchema>;

/** Zod schema for structured pr-create output. */
export const PrCreateResultSchema = z.object({
  number: z.number(),
  url: z.string(),
  draft: z.boolean().optional(),
  errorType: z
    .enum(["base-branch-missing", "no-commits", "permission-denied", "validation", "unknown"])
    .optional(),
  errorMessage: z.string().optional(),
});

export type PrCreateResult = z.infer<typeof PrCreateResultSchema>;

/** Zod schema for structured pr-merge output. */
export const PrMergeResultSchema = z.object({
  number: z.number(),
  merged: z.boolean(),
  method: z.string(),
  // S-gap: Add branchDeleted field
  branchDeleted: z.boolean().optional(),
  /** Merge commit SHA when available from the output. */
  mergeCommitSha: z.string().optional(),
  /** Distinguishes immediate merge vs auto-merge enabled. */
  state: z.enum(["merged", "auto-merge-enabled", "auto-merge-disabled"]).optional(),
  errorType: z
    .enum(["blocked-checks", "merge-conflict", "permission-denied", "already-merged", "unknown"])
    .optional(),
  errorMessage: z.string().optional(),
});

export type PrMergeResult = z.infer<typeof PrMergeResultSchema>;

/** Zod schema for structured pr-review output. */
export const PrReviewResultSchema = z.object({
  number: z.number(),
  event: z.string(),
  // S-gap: Add reviewId, reviewDecision, body echo
  reviewId: z.string().optional(),
  reviewDecision: z.string().optional(),
  body: z.string().optional(),
  // P1-gap #146: Structured error classification for review failures
  errorType: z
    .enum(["not-found", "permission-denied", "already-reviewed", "draft-pr", "unknown"])
    .optional(),
});

export type PrReviewResult = z.infer<typeof PrReviewResultSchema>;

/** Zod schema for a single file entry in a PR diff. */
export const PrDiffFileSchema = z.object({
  file: z.string(),
  status: z.enum(["added", "modified", "deleted", "renamed", "copied"]),
  additions: z.number(),
  deletions: z.number(),
  oldFile: z.string().optional(),
  chunks: z
    .array(
      z.object({
        header: z.string(),
        lines: z.string(),
      }),
    )
    .optional(),
  // S-gap: Add mode/permissions field
  mode: z.string().optional(),
  /** True when the file is binary (e.g. images, compiled assets). */
  binary: z.boolean().optional(),
});

/** Zod schema for structured pr-diff output. */
export const PrDiffResultSchema = z.object({
  files: z.array(PrDiffFileSchema),
  // S-gap: Add truncation detection
  truncated: z.boolean().optional(),
});

export type PrDiffResult = z.infer<typeof PrDiffResultSchema>;

// ── Issue schemas ────────────────────────────────────────────────────

/** Zod schema for structured issue-view output. */
export const IssueViewResultSchema = z.object({
  number: z.number(),
  state: z.string(),
  title: z.string(),
  body: z.string().nullable().optional(),
  /**
   * True when `body` was shortened — `<details>` blocks collapsed to their
   * `<summary>` and/or the text capped at `maxBodyLength` (issue #1067).
   */
  bodyTruncated: z.boolean().optional(),
  /** Character length of the original, untruncated body. Only set when truncated. */
  bodyLength: z.number().optional(),
  labels: z.array(z.string()),
  assignees: z.array(z.string()),
  url: z.string(),
  createdAt: z.string(),
  // S-gap: Add stateReason, author, milestone, updatedAt, closedAt, isPinned, projectItems
  stateReason: z.string().nullable().optional(),
  author: z.string().optional(),
  milestone: z.string().nullable().optional(),
  updatedAt: z.string().optional(),
  closedAt: z.string().nullable().optional(),
  isPinned: z.boolean().optional(),
  projectItems: z.array(z.string()).optional(),
  comments: z.array(IssueCommentSchema).optional(),
});

export type IssueViewResult = z.infer<typeof IssueViewResultSchema>;

/** Zod schema for a single issue in list output. */
export const IssueListItemSchema = z.object({
  number: z.number(),
  state: z.string(),
  title: z.string(),
  url: z.string().optional(),
  labels: z.array(z.string()).optional(),
  assignees: z.array(z.string()).optional(),
  // S-gap: Add author, createdAt, milestone
  author: z.string().optional(),
  createdAt: z.string().optional(),
  milestone: z.string().nullable().optional(),
});

/** Zod schema for structured issue-list output. */
export const IssueListResultSchema = z.object({
  issues: z.array(IssueListItemSchema),
  /** Results from other repositories dropped from a `search` (#1173). */
  excludedOtherRepos: z.number().optional(),
});

export type IssueListResult = z.infer<typeof IssueListResultSchema>;

/** Zod schema for structured issue-create output. */
export const IssueCreateResultSchema = z.object({
  number: z.number(),
  url: z.string(),
  partial: z.boolean().optional(),
  errorType: z.enum(["validation", "permission-denied", "partial-created", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type IssueCreateResult = z.infer<typeof IssueCreateResultSchema>;

/** Zod schema for structured issue-close output. */
export const IssueCloseResultSchema = z.object({
  number: z.number(),
  state: z.string(),
  /** Omitted when it could not be determined, rather than "" (#1170). */
  url: z.string().optional(),
  // S-gap: Add reason echo, commentUrl
  reason: z.string().optional(),
  commentUrl: z.string().optional(),
  /**
   * Present when a comment was given. false when it was not posted: gh skips
   * the comment on an issue that is already closed, so post it with issue-comment.
   */
  commentPosted: z.boolean().optional(),
  // P1-gap #144: Detect already-closed issues
  alreadyClosed: z.boolean().optional(),
  errorType: z.enum(["not-found", "permission-denied", "already-closed", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type IssueCloseResult = z.infer<typeof IssueCloseResultSchema>;

// ── Comment schemas (shared by pr-comment and issue-comment) ─────────

/** Zod schema for structured comment result output. */
export const CommentResultSchema = z.object({
  // S-gap: Make url optional (may not always be available)
  url: z.string().optional(),
  // S-gap: Add operation type, commentId, issueNumber/prNumber
  operation: z.enum(["create", "edit", "delete"]).optional(),
  commentId: z.string().optional(),
  issueNumber: z.number().optional(),
  prNumber: z.number().optional(),
  errorType: z.enum(["not-found", "permission-denied", "validation", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type CommentResult = z.infer<typeof CommentResultSchema>;

/** Zod schema for structured pr-update / issue-update output. */
export const EditResultSchema = z.object({
  number: z.number(),
  url: z.string(),
  updatedFields: z.array(z.string()).optional(),
  operations: z.array(z.string()).optional(),
  errorType: z.enum(["not-found", "permission-denied", "validation", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type EditResult = z.infer<typeof EditResultSchema>;

// ── PR Checks schemas ───────────────────────────────────────────────

/** Zod schema for a single check entry from `gh pr checks`. */
export const PrChecksItemSchema = z.object({
  name: z.string(),
  state: z.string(),
  bucket: z.string(),
  description: z.string(),
  event: z.string(),
  workflow: z.string(),
  link: z.string(),
  startedAt: z.string(),
  completedAt: z.string(),
});

/** Zod schema for summary counts of PR checks. */
export const PrChecksSummarySchema = z.object({
  total: z.number(),
  passed: z.number(),
  failed: z.number(),
  pending: z.number(),
  skipped: z.number(),
  cancelled: z.number(),
});

/** Zod schema for structured pr-checks output. */
export const PrChecksResultSchema = z.object({
  pr: z.number(),
  checks: z.array(PrChecksItemSchema).optional(),
  summary: PrChecksSummarySchema.optional(),
  errorType: z
    .enum([
      "not-found",
      "permission-denied",
      "in-progress",
      "no-checks",
      "watch-timeout",
      "unknown",
    ])
    .optional(),
  errorMessage: z.string().optional(),
  /**
   * Aggregate outcome derived from the check buckets, so callers can branch
   * without re-deriving from `summary`: "passed" (at least one check, all
   * terminal, none failed), "failed" (at least one failed/cancelled), "pending"
   * (checks still running), "none" (GitHub reports zero checks on this PR — a
   * merge gate must NOT treat this as success, issue #1077), or "timed_out"
   * (watch mode hit its deadline with checks still pending or absent).
   *
   * Invariant: `conclusion === "passed"` implies `checks.length > 0`.
   */
  conclusion: z.enum(["passed", "failed", "pending", "none", "timed_out"]).optional(),
  /**
   * Workflow runs for the PR's head commit that have not completed although
   * every reported check has (a run queued behind a concurrency group has no
   * check yet). Present only when non-empty; the conclusion is then "pending"
   * or "timed_out", never "passed" (#1159).
   */
  pendingRuns: z.array(z.string()).optional(),
  /** True when watch mode returned because it hit `watchTimeout` (checks still pending). */
  timedOut: z.boolean().optional(),
  /** Number of times the wrapper polled gh (only set when watch=true). */
  pollCount: z.number().optional(),
  /** Total wall-clock seconds spent in the watch loop (only set when watch=true). */
  waitedSeconds: z.number().optional(),
});

export type PrChecksItem = z.infer<typeof PrChecksItemSchema>;
export type PrChecksSummary = z.infer<typeof PrChecksSummarySchema>;
export type PrChecksResult = z.infer<typeof PrChecksResultSchema>;

// ── PR lifecycle schemas (close / reopen / ready) ───────────────────

/** Zod schema for structured pr-close output. */
export const PrCloseResultSchema = z.object({
  number: z.number(),
  state: z.string(),
  url: z.string(),
  /** True when the branch was deleted as part of the close. */
  deletedBranch: z.boolean().optional(),
  /** True when gh reports the PR was already closed. */
  alreadyClosed: z.boolean().optional(),
  errorType: z
    .enum(["not-found", "permission-denied", "already-closed", "merged", "unknown"])
    .optional(),
  errorMessage: z.string().optional(),
});

export type PrCloseResult = z.infer<typeof PrCloseResultSchema>;

/** Zod schema for structured pr-reopen output. */
export const PrReopenResultSchema = z.object({
  number: z.number(),
  state: z.string(),
  url: z.string(),
  /** True when gh reports the PR was already open. */
  alreadyOpen: z.boolean().optional(),
  errorType: z
    .enum(["not-found", "permission-denied", "already-open", "merged", "unknown"])
    .optional(),
  errorMessage: z.string().optional(),
});

export type PrReopenResult = z.infer<typeof PrReopenResultSchema>;

/** Zod schema for structured pr-ready output. */
export const PrReadyResultSchema = z.object({
  number: z.number(),
  state: z.string(),
  url: z.string(),
  /** Resulting draft status after the operation (true when undo=true). */
  isDraft: z.boolean(),
  errorType: z
    .enum(["not-found", "permission-denied", "already-ready", "already-draft", "unknown"])
    .optional(),
  errorMessage: z.string().optional(),
});

export type PrReadyResult = z.infer<typeof PrReadyResultSchema>;

// ── Run schemas ──────────────────────────────────────────────────────

/** Zod schema for a single step in a job. */
export const RunStepSchema = z.object({
  name: z.string(),
  status: z.string(),
  conclusion: z.string().nullable(),
});

/** Zod schema for a single job in a workflow run. */
export const RunJobSchema = z.object({
  /** Job id, for run-view's `job` filter (#1257). */
  id: z.number().optional(),
  name: z.string(),
  status: z.string(),
  conclusion: z.string().nullable(),
  // S-gap: Add steps array
  steps: z.array(RunStepSchema).optional(),
});

/** Zod schema for structured run-view output. */
export const RunViewResultSchema = z.object({
  id: z.number(),
  status: z.string(),
  conclusion: z.string().nullable(),
  name: z.string().optional(),
  workflowName: z.string(),
  headBranch: z.string(),
  jobs: z.array(RunJobSchema).optional(),
  url: z.string(),
  createdAt: z.string().optional(),
  jobsTotal: z.number().optional(),
  /** The HEAD commit SHA for this run. */
  headSha: z.string().optional(),
  /** The event that triggered the run (e.g. push, pull_request). */
  event: z.string().optional(),
  /** When the run actually started executing. */
  startedAt: z.string().optional(),
  /** Last update timestamp for the run. */
  updatedAt: z.string().optional(),
  /** The attempt number for re-runs (1 = first attempt). */
  attempt: z.number().optional(),
  /** Raw log output when --log or --log-failed is used. */
  logs: z.string().optional(),
  /** Full log length in lines (#1108, #1257). */
  logsTotalLines: z.number().optional(),
  /** Lines in `logs` (#1257). */
  logsReturnedLines: z.number().optional(),
  /** Lines matching `grep`, when given (#1257). */
  logsMatchedLines: z.number().optional(),
  /** True when `logs` is not the whole (grep-filtered) log (#1257). */
  logsTruncated: z.boolean().optional(),
});

export type RunViewResult = z.infer<typeof RunViewResultSchema>;

/** Zod schema for a single run in list output. */
export const RunListItemSchema = z.object({
  id: z.number(),
  status: z.string(),
  conclusion: z.string().nullable(),
  name: z.string().optional(),
  workflowName: z.string(),
  headBranch: z.string().optional(),
  url: z.string().optional(),
  createdAt: z.string().optional(),
  // P1-gap #148: Expand run-list with additional fields
  headSha: z.string().optional(),
  event: z.string().optional(),
  startedAt: z.string().optional(),
  attempt: z.number().optional(),
});

/** Zod schema for structured run-list output. */
export const RunListResultSchema = z.object({
  runs: z.array(RunListItemSchema),
});

export type RunListResult = z.infer<typeof RunListResultSchema>;

/** Zod schema for structured run-rerun output. */
export const RunRerunResultSchema = z.object({
  runId: z.number(),
  status: z.enum(["requested-full", "requested-failed", "requested-job", "error"]),
  failedOnly: z.boolean(),
  url: z.string(),
  // S-gap: Add job field when rerunning a specific job
  job: z.string().optional(),
  // P1-gap #149: Track rerun attempt number and new run URL
  attempt: z.number().optional(),
  newRunUrl: z.string().optional(),
  errorType: z.enum(["not-found", "permission-denied", "in-progress", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type RunRerunResult = z.infer<typeof RunRerunResultSchema>;

/** Zod schema for structured run-download output (gh run download). */
export const RunDownloadResultSchema = z.object({
  runId: z.number(),
  status: z.enum(["downloaded", "error"]),
  /** Absolute destination directory passed to gh (-D). */
  dir: z.string(),
  /** One entry per downloaded artifact, with its directory, file count and total bytes. */
  artifacts: z.array(
    z.object({
      name: z.string(),
      dir: z.string(),
      fileCount: z.number(),
      totalBytes: z.number(),
    }),
  ),
  errorType: z.enum(["expired", "not-found", "no-artifacts", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type RunDownloadResult = z.infer<typeof RunDownloadResultSchema>;

// ── Release schemas ─────────────────────────────────────────────────

/** Zod schema for structured release-create output. */
export const ReleaseCreateResultSchema = z.object({
  tag: z.string(),
  url: z.string(),
  draft: z.boolean(),
  prerelease: z.boolean(),
  // S-gap: Expanded output schema fields
  id: z.string().optional(),
  title: z.string().optional(),
  isLatest: z.boolean().optional(),
  errorType: z.enum(["tag-conflict", "permission-denied", "no-new-commits", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type ReleaseCreateResult = z.infer<typeof ReleaseCreateResultSchema>;

// ── Gist schemas ────────────────────────────────────────────────────

/** Zod schema for structured gist-create output. */
export const GistCreateResultSchema = z.object({
  id: z.string(),
  url: z.string(),
  public: z.boolean(),
  // S-gap: Add files, description, fileCount echoes
  files: z.array(z.string()).optional(),
  description: z.string().optional(),
  fileCount: z.number().optional(),
  errorType: z.enum(["validation", "permission-denied", "rate-limit", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type GistCreateResult = z.infer<typeof GistCreateResultSchema>;

/** Zod schema for a single release in list output. */
export const ReleaseListItemSchema = z.object({
  tag: z.string(),
  name: z.string(),
  draft: z.boolean(),
  prerelease: z.boolean(),
  publishedAt: z.string().optional(),
  // Note: `url` is intentionally omitted — `gh release list --json` does not
  // expose a `url` field. Use `release-view` for release URLs. See issue #868.
  isLatest: z.boolean().optional(),
  createdAt: z.string().optional(),
});

/** Zod schema for structured release-list output. */
export const ReleaseListResultSchema = z.object({
  releases: z.array(ReleaseListItemSchema),
});

export type ReleaseListResult = z.infer<typeof ReleaseListResultSchema>;

// ── API schemas ─────────────────────────────────────────────────────

/** Zod schema for structured gh api output. */
export const ApiResultSchema = z.object({
  /** Real HTTP status code parsed from response headers. */
  statusCode: z.number(),
  body: z.unknown(),
  endpoint: z.string(),
  method: z.string(),
  responseHeaders: z.record(z.string(), z.string()).optional(),
  pagination: z
    .object({
      hasNext: z.boolean(),
      next: z.string().optional(),
      last: z.string().optional(),
    })
    .optional(),
  graphqlErrors: z.array(z.unknown()).optional(),
  // P1-gap #141: Preserve API error body for debugging
  errorBody: z.unknown().optional(),
  /** Why the call failed when gh could not decode a non-JSON body (#1256). */
  errorMessage: z.string().optional(),
  /** True when a non-JSON error body (e.g. an HTML error page) was cut to a snippet. */
  bodyTruncated: z.boolean().optional(),
  /** Full length in characters of a body cut to a snippet. */
  bodyLength: z.number().optional(),
});

export type ApiResult = z.infer<typeof ApiResultSchema>;

// ── Label schemas ───────────────────────────────────────────────────

/** Zod schema for a single label item. */
export const LabelItemSchema = z.object({
  name: z.string(),
  description: z.string(),
  color: z.string(),
  isDefault: z.boolean(),
});

/** Zod schema for structured label-list output. */
export const LabelListResultSchema = z.object({
  labels: z.array(LabelItemSchema),
  errorType: z.enum(["not-found", "permission-denied", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type LabelListResult = z.infer<typeof LabelListResultSchema>;

/** Zod schema for structured label-create output. */
export const LabelCreateResultSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  color: z.string().optional(),
  url: z.string().optional(),
  errorType: z.enum(["already-exists", "validation", "permission-denied", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type LabelCreateResult = z.infer<typeof LabelCreateResultSchema>;

// ── Actions secret / variable schemas ───────────────────────────────

const GithubConfigScopeSchema = z.enum(["repo", "org", "environment"]);
const GithubConfigErrorSchema = z.enum(["not-found", "permission-denied", "validation", "unknown"]);

/** Zod schema for a single GitHub Actions secret item. Values are never exposed by GitHub. */
export const SecretItemSchema = z.object({
  name: z.string(),
  updatedAt: z.string().optional(),
  visibility: z.string().optional(),
  numSelectedRepos: z.number().optional(),
  selectedReposURL: z.string().optional(),
});

/** Zod schema for structured secret-list output. */
export const SecretListResultSchema = z.object({
  secrets: z.array(SecretItemSchema),
  scope: GithubConfigScopeSchema,
  errorType: GithubConfigErrorSchema.optional(),
  errorMessage: z.string().optional(),
});

export type SecretListResult = z.infer<typeof SecretListResultSchema>;

/** Zod schema for structured secret set/delete output. */
export const SecretMutationResultSchema = z.object({
  name: z.string(),
  action: z.enum(["set", "delete"]),
  scope: GithubConfigScopeSchema,
  secretValueMasked: z.literal(true),
  errorType: GithubConfigErrorSchema.optional(),
  errorMessage: z.string().optional(),
});

export type SecretMutationResult = z.infer<typeof SecretMutationResultSchema>;

/** Zod schema for a single GitHub Actions variable item. */
export const VariableItemSchema = z.object({
  name: z.string(),
  value: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  visibility: z.string().optional(),
  numSelectedRepos: z.number().optional(),
  selectedReposURL: z.string().optional(),
});

/** Zod schema for structured variable-list output. */
export const VariableListResultSchema = z.object({
  variables: z.array(VariableItemSchema),
  scope: GithubConfigScopeSchema,
  errorType: GithubConfigErrorSchema.optional(),
  errorMessage: z.string().optional(),
});

export type VariableListResult = z.infer<typeof VariableListResultSchema>;

/** Zod schema for structured variable set/delete output. */
export const VariableMutationResultSchema = z.object({
  name: z.string(),
  action: z.enum(["set", "delete"]),
  scope: GithubConfigScopeSchema,
  errorType: GithubConfigErrorSchema.optional(),
  errorMessage: z.string().optional(),
});

export type VariableMutationResult = z.infer<typeof VariableMutationResultSchema>;

// ── Repo schemas ────────────────────────────────────────────────────

/** Zod schema for structured repo-view output. */
export const RepoViewResultSchema = z.object({
  name: z.string(),
  owner: z.string(),
  description: z.string().nullable(),
  url: z.string(),
  homepageUrl: z.string().nullable().optional(),
  defaultBranch: z.string(),
  isPrivate: z.boolean(),
  isArchived: z.boolean(),
  isFork: z.boolean(),
  stars: z.number(),
  forks: z.number(),
  languages: z.array(z.string()).optional(),
  topics: z.array(z.string()).optional(),
  license: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  pushedAt: z.string().optional(),
  errorType: z.enum(["not-found", "permission-denied", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type RepoViewResult = z.infer<typeof RepoViewResultSchema>;

/** Zod schema for structured repo-clone output. */
export const RepoCloneResultSchema = z.object({
  success: z.boolean(),
  repo: z.string(),
  directory: z.string().optional(),
  message: z.string(),
  errorType: z.enum(["not-found", "permission-denied", "already-exists", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type RepoCloneResult = z.infer<typeof RepoCloneResultSchema>;

// ── Discussion schemas ──────────────────────────────────────────────

/** Zod schema for a single discussion item. */
export const DiscussionItemSchema = z.object({
  number: z.number(),
  title: z.string(),
  author: z.string(),
  category: z.string(),
  createdAt: z.string(),
  url: z.string(),
  isAnswered: z.boolean(),
  comments: z.number(),
});

/** Zod schema for structured discussion-list output. */
export const DiscussionListResultSchema = z.object({
  discussions: z.array(DiscussionItemSchema),
  errorType: z.enum(["not-found", "permission-denied", "unknown"]).optional(),
  errorMessage: z.string().optional(),
});

export type DiscussionItem = z.infer<typeof DiscussionItemSchema>;
export type DiscussionListResult = z.infer<typeof DiscussionListResultSchema>;
