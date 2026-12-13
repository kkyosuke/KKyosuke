# CI/CD, Infrastructure & Security Operations

This document defines kyosuke's standard practices for development environment isolation, risk-proportional CI/CD pipelines, supply-chain security, and safe production releases.

## 1. Fail-Safe Dev/Test Isolation from Production

Make it **structurally impossible** for local runs or automated tests to touch production databases, live cloud credentials, or real user home configs:

- **Automatic Local Isolation**:
  - For CLI projects, use a dev runner (e.g., `.cargo/config.toml` `runner`) that redirects `HOME`, config paths, and cloud env vars into `<repo>/.cache/dev/` and disables cloud metadata endpoints.
  - Default daemons and local stateful tools to an isolated `local` mode path, enabling production paths only via an explicit release feature flag (e.g., `--features production`).
- **Environment Guards & Explicit Stubs**:
  - Validate target environment / tenant identifiers before running migrations or destructive scripts.
  - Separate local deterministic stubs (e.g., `*_STUB=true` for paid LLM/email APIs) from opt-in live integration checks.
- **Safe User Config Patching**:
  - Tools that modify user config files (`.zshrc`, `config.toml`, `settings.json`) must update only a bounded marker block (`# >>> managed >>>` / `# <<< managed <<<`) via same-directory temp file + atomic rename, preserving permissions, symlinks, and unrelated entries.

## 2. Risk-Proportional Quality Gates (Fast Local × Full CI)

Keep everyday iteration fast while guaranteeing full coverage before release:

| Stage | Gates Executed | Rationale |
| :--- | :--- | :--- |
| **Local Edit / Pre-commit** | Format, lint, typecheck, targeted/diff-recommended unit tests, `guard-root` | Fast feedback loop in seconds (avoid heavy `pre-push` hooks) |
| **Draft / PR Checks** | Scoped static checks, unit/integration tests, architecture guard tests, diff security scan | Exclusion-based `paths-filter` (so new folders are never missed) + single aggregate Required Context |
| **`main` Merge / Scheduled Full CI** | Full suite, real DB integration, sharded real-Chrome E2E, mutation tests, cross-platform builds, release archive | Thorough verification to certify releasable commit SHAs |
| **Release Promotion** | Deploy pre-built immutable artifact (SHA-256 verified) + post-deploy state drift verification | Never rebuild for production; promote the exact verified artifact |

## 3. GitHub Actions Supply-Chain & Least-Privilege Standards

Apply these rules across every workflow (and enforce them via an automated workflow policy linter where feasible):

- **Pin Third-Party Actions to 40-Character Commit SHAs**: Never pin mutable tags alone; add the version tag as a trailing comment.
- **Least-Privilege Permissions**: Declare `permissions: {}` (or `contents: read`) at workflow top level, grant write scopes only to the specific job that needs them, and use `persist-credentials: false` on checkout wherever possible.
- **Strict Separation of Build vs. Publish/Deploy**:
  - **Build job**: Read-only permissions, zero production secrets; outputs verified artifacts (SHA-256 / tarballs).
  - **Deploy / Publish job**: Runs inside a protected GitHub Environment with OIDC credentials (no long-lived static cloud keys) and deploys only the pre-built artifact.
- **Serialized Environment Deploys**: Use per-environment `concurrency` groups with `cancel-in-progress: false`.
- **Zero-Exception Dependency Auditing**: Run `bun audit` / OSV-Scanner / CodeQL on PRs and weekly schedules; remediate upstream dependencies rather than suppressing findings.
- **Consistent Workflow Naming**: Use `<type> | <order>. <target>` (e.g., `ci | 01. pr checks`, `deploy | 1. app - Dev`) so pipeline order and blast radius are immediately scannable.

## 4. Two-Layer Release Gates & Environment Promotion

```text
PR (Fast CI + Independent AI Review)
   ↓ Squash Merge
main (Full CI + Immutable Artifact Built & Stored)
   ↓ Tag Ruleset (only main ancestors with green Full CI allowed)
vX.Y.Z tag → automatic stg deploy & verification
   ↓ Manual workflow_dispatch approval
prd promotion (same verified artifact + post-apply drift check)
```

- **Double Release Gate**:
  1. Protect `v*` release tags with a GitHub Ruleset (managed as code) requiring green Full CI contexts.
  2. Re-verify inside the release workflow that the tagged SHA is an ancestor of `main` and passed Full CI before publishing or deploying.
- **Synchronized Release Prep**: When shipping multiple targets (TS packages, Rust binaries, editor extensions), prepare a dedicated version-sync PR, confirm green CI, merge, and then tag.

## 5. Forward-Only Migrations, IaC & Defensive Security

### Forward-Only Database Migrations
- Treat production DB migrations (Cloudflare D1, MySQL, etc.) as **forward-only**.
- Keep schema changes backward-compatible with the currently deployed app during rollouts: **add columns/tables first; drop deprecated columns in a subsequent release**.
- Document migration/deploy ordering and non-rollback conditions explicitly in the PR or release runbook.

### IaC & Configuration SSoT
- **Cloudflare Stack**: Manage resources with Pulumi (isolated per-env stacks and remote state) + YAML-SSoT Wrangler config generation, complementing with Terraform for production WAF / spending caps when appropriate.
- **AWS Stack**: Modular Terraform + GitHub Actions OIDC (no static IAM keys) + self-modification guards; verify post-apply convergence with `terraform plan -detailed-exitcode`.
- **Minimal Non-Root Containers**: Use digest-pinned distroless non-root images and strip source maps from runtime images (uploading them separately to observability via OIDC).

### Defensive Security Defaults
- **Defense in Depth (Fail-Closed)**: Protect admin/internal surfaces with both edge authentication (e.g., Cloudflare Access) and application-level authorization, defaulting to deny when configuration is missing.
- **Multi-Tenant Isolation**: Enforce tenant boundaries at both the database layer (composite foreign keys) and server query layer.
- **Secret & Log Hygiene**:
  - Use constant-time comparison for secrets and tokens.
  - Never expose secrets or PII in source, config, health endpoints, error payloads, or structured logs (enforce automatic redaction in the logging layer).

---

Related Documents:
- [Development Workflow & AI Collaboration](./workflow.md)
- [Standard Directory Structure & Layer Architecture](./directory-structure.md)
- [Quality Assurance, Testing & Mechanical Enforcement](./quality-and-testing.md)
- [Implementation Patterns & Rules](../rules/implementation.md)
- [Pull Request Creation Policy](../code/pull-request.md)
