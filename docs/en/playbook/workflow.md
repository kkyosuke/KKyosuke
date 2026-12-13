# Development Workflow & AI Collaboration

This document defines kyosuke's standard end-to-end engineering workflow and AI-agent collaboration process, distilled from production web SaaS platforms, business applications, CLIs, and open-source tools.
Apply this workflow consistently across any repository and any AI coding assistant (Antigravity, Claude Code, Codex CLI, Cursor, etc.).

## Five Core Principles

1. **Strict Single Source of Truth (SSoT) & Drift Prevention**:
   - Keep every specification, rule, config, version pin, and schema in one canonical source; never copy-paste definitions.
   - Verify consistency between code, generated artifacts, and docs automatically via scripts and tests.
2. **Mechanical Enforcement over Best-Effort Discipline**:
   - Replace "remember to be careful" rules with strict typing, linting, architectural boundary tests, SSoT sync checks, and targeted mutation testing.
3. **One Entrypoint and Shared Docs for Humans & AI**:
   - Keep root `AGENTS.md` (and `CLAUDE.md` / `GEMINI.md` where needed) as a thin 5–15 line pointer delegating all details to `doc/`.
   - Humans and AI agents read the exact same acceptance criteria, architecture guides, and verification commands.
4. **One Concern per PR, Stacked PRs & Linear History**:
   - Scope each PR to a single requirement. Split larger initiatives into explicitly ordered Stacked PRs (`[1/3]..[3/3]`, `Wave`).
   - Prefer **1 PR = 1 Squash commit** so the PR description serves as a permanent audit log of rationale and verification evidence.
5. **Production-Like Verification & Evidence First**:
   - Avoid excessive mocking; verify against real databases, real browsers, and real processes where practical.
   - Every PR and completion report must include executed commands, concrete counts/results, authorization checks, and any unverified gaps with reasons.

## End-to-End 7-Step Cycle

```text
Step 0: Isolate workspace (feature branch / git worktree)
   ↓
Step 1: Define requirements, acceptance criteria, non-goals & auth matrix
   ↓
Step 2: Confirm layer boundaries, data model & forward-only compatibility
   ↓
Step 3: Implement minimal slice + update tests & canonical specs together
   ↓
Step 4: Run fast local verification (fmt / lint / typecheck / unit / architecture / mutation)
   ↓
Step 5: Open Draft PR + attach verification evidence & UI proof (screenshots / video)
   ↓
Step 6: Run independent AI diff review & fix loop (1–3 iterations)
   ↓
Step 7: Confirm green CI on final SHA → Ready for review → Squash Merge
```

### Step 0: Workspace Isolation (Branch / Worktree)

- Never edit or commit directly on `main` or a managed coordinator root.
- Isolate each task in its own branch or Git worktree so parallel work and AI sessions never collide.
- Keep scratch notes/scripts in `.work/` and shareable verification HTML/videos in `artifacts/` (both `.gitignore`d).

### Step 1: Requirements, Acceptance Criteria & Authorization

Clarify the following before writing code:

- **Goals & Non-Goals**: Explicitly define what is in scope and what is intentionally deferred.
- **Definition of Done (DoD)**: List concrete acceptance scenarios to verify.
- **Authorization Matrix**: For every operation, define who can perform what action on which data scope (organization / project / owner), checking every alternate entrypoint (list, detail, update, delete, bulk).
- **Specification SSoT Mode**:
  - **Repository-hosted specs**: Update canonical `doc/specs/` in the same PR as the code change.
  - **External spec platform (e.g., ADeT X)**: Never duplicate spec Markdown in the repo; update specs via platform change requests (MCP / CLI) and link the change request or issue key in the PR body.

### Step 2: Architecture, Layer Boundaries & Compatibility

- Confirm which layer owns the change (entrypoint / use case / domain / data / shared UI) and verify it preserves one-way DAG dependencies and public package `exports` (see [Standard Directory Structure & Layer Architecture](./directory-structure.md)).
- Design database migrations to be **forward-only** and backward-compatible with currently running code (additive changes first, destructive drops in a follow-up release).
- Capture major technical decisions, trade-offs, and revisit triggers in an ADR (`doc/decisions/` or `proposals/`).

### Step 3: Minimal Implementation & Synchronized Updates

- Keep feature work separate from unrelated refactors.
- Update corresponding tests, types, data-model metadata, and canonical specifications in the same PR.
- **Cross-cutting doc discipline**: Do not edit repository-wide overview docs on routine small PRs (file renames, minor UI tweaks, PR logs); update them only when rules, top-level structure, screens, or schema change to avoid merge conflicts and rot.
- **Protected core logic**: Never casually reformat or refactor critical domain algorithms (e.g., solvers, billing, crypto, frozen grammar layers) without explicit agreement.

### Step 4: Fast Local Verification Loop

Run fast local gates before committing or pushing:

- Formatting, linting (zero warnings), and strict typechecking.
- Targeted unit and integration tests for the changed behavior.
- **Bug-fix rule**: Reproduce the failure with an automated test before fixing, confirm it passes after the fix, and record that in the PR.
- Architectural boundary / circular dependency checks.
- **Targeted mutation testing** on changed decision logic, auth guards, and boundary checks (see [Quality Assurance, Testing & Mechanical Enforcement](./quality-and-testing.md)).

### Step 5: Draft PR & Evidence

- Open a **Draft PR** first to trigger CI and structure review evidence.
- Follow the [Pull Request Creation Policy](../code/pull-request.md) and include:
  - Purpose, background, and blast radius (explicitly noting whether docs, DB, or infra are affected).
  - Exact verification commands, test counts, and mutation kill ratio.
  - **Unverified gates and reasons** — never omit skipped checks.
  - Screenshots or walkthrough video (e.g., MP4) for UI or behavioral changes.

### Step 6: Independent AI Diff Review Loop (1–3 Iterations)

Even after AI-assisted implementation, run an **independent review pass** (a read-only subagent or separate session) so authoring assumptions do not carry over:

1. **Inputs**: Latest `git diff`, specification / acceptance criteria / auth matrix, and verification results.
2. **Severity Prefixes**: Classify findings with `must` / `want` / `nits` / `Q` per [Code Review Perspectives](../code/review.md).
3. **Fix & Re-verify**: Cross-check every finding against actual code, apply fixes, re-run checks, and re-review on the updated diff.
4. **Escalation Cap**: Cap review-fix cycles at **3 iterations**. If any `must` item remains unresolved, never downgrade it to optional to beat the cap — keep the PR in **Draft** and report the remaining blockers clearly to the human.

### Step 7: Green CI → Ready for Review → Squash Merge

- Verify CI is green on the final commit SHA before marking the PR `Ready for review`.
- If follow-up edits are needed on an already-ready PR, convert it back to Draft before pushing, re-verifying, and re-reviewing.
- Merge via **Squash Merge** to maintain a clean, auditable linear history.

## Scaling Large Changes with Stacked PRs

When a change exceeds roughly 200–400 lines or spans multiple subsystems, plan Stacked PRs up front:

| Split Pattern | Example | Key Rule |
| :--- | :--- | :--- |
| **By Layer / Foundation** | `[1/3]` Schema & types → `[2/3]` API & logic → `[3/3]` UI & E2E | Every PR compiles and passes tests independently |
| **By Change Type** | `(1/3)` Refactor → `(2/3)` Feature / breaking change → `(3/3)` Docs restructure | Eliminate diff noise to sharpen review focus |
| **By Wave / Domain** | `Wave N Stack 1/k` (Security → Core → UI → QA/Mutation) | Explicitly document base PR and merge order in each PR body |

## Conflict Resolution Rules

- Never blindly accept `git checkout --ours` or `--theirs` in bulk.
- Inspect the common ancestor to understand both sides' intent, re-evaluate SSoT and layer boundaries, re-run full static checks and tests, and document the resolution rationale in the PR.

## Standard `AGENTS.md` Thin-Entrypoint Template

Place a thin `AGENTS.md` at repository root and keep canonical details inside `doc/`. When supporting multiple AI CLIs (`CLAUDE.md`, `GEMINI.md`), mirror the exact same thin pointer or consolidate into `AGENTS.md` to eliminate drift.

```markdown
# Engineering Entrypoint

Before making changes, read and follow these canonical documents.
Do not duplicate detailed rules here; treat the linked files as the single source of truth.

- Development workflow & rules: [doc/guides/development.md](doc/guides/development.md)
- Architecture & directory layout: [doc/architecture/overview.md](doc/architecture/overview.md)
- Testing & quality gates: [doc/guides/testing.md](doc/guides/testing.md)
- Documentation index: [doc/README.md](doc/README.md)

## Top-Priority Constraints
- Do not modify cross-cutting overview docs for routine small changes.
- Attach concrete verification evidence to every change; never declare work ready if required gates remain unresolved.
```

---

Related Documents:
- [Standard Directory Structure & Layer Architecture](./directory-structure.md)
- [Quality Assurance, Testing & Mechanical Enforcement](./quality-and-testing.md)
- [CI/CD, Infrastructure & Security Operations](./ci-cd-and-security.md)
- [Implementation Patterns & Rules](../rules/implementation.md)
- [Documentation Guidelines](../rules/documentation.md)
- [Pull Request Creation Policy](../code/pull-request.md)
- [Code Review Perspectives](../code/review.md)
