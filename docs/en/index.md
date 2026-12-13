# Documents (English)

This directory contains English engineering documentation authored in [Jiku](https://github.com/Accel-Hack/jiku) format.

- Web Reader: https://kyosuke.dev/docs?lang=en
- Remote Dev MCP: https://mcp.kyosuke.dev/

## Table of Contents

### Development Playbook (`playbook/`)

- **[Development Workflow & AI Collaboration](playbook/workflow.jiku)** (`PB-WORKFLOW-EN`)
  - End-to-end 7-step workflow from worktree isolation and auth modeling through Draft PRs, independent AI diff reviews, Stacked PRs, and Squash Merge.
- **[Standard Directory Structure & Layer Architecture](playbook/directory-structure.jiku)** (`PB-STRUCTURE-EN`)
  - Canonical blueprints for Full-stack Monorepos, Next.js SaaS, Workers/MCP services, Rust CLIs/Workspaces, TS Libraries/DSLs, DAG boundaries, and Jiku (`.jiku`) `doc/` layout.
- **[Quality Assurance, Testing & Mechanical Enforcement](playbook/quality-and-testing.jiku)** (`PB-QUALITY-EN`)
  - Architecture/cycle guard tests, 4-case authorization matrix, targeted mutation testing, CLS checks, and coverage debt ledgers.
- **[CI/CD, Infrastructure & Security Operations](playbook/ci-cd-and-security.jiku)** (`PB-CICD-EN`)
  - Fail-safe local isolation, 40-char SHA-pinned Actions, Build/Deploy privilege separation, double release gates, and forward-only migrations.

### Implementation & Documentation Rules (`rules/`)

- **[Implementation Patterns & Rules](rules/implementation.jiku)** (`RULE-IMPL-EN`)
  - Layering, naming, TypeScript/Cloudflare Workers defaults, validation, and testing standards.
- **[Documentation Guidelines](rules/documentation.jiku)** (`RULE-DOC-EN`)
  - Conclusion-first principles, primary-source citations, Markdown root entrypoints vs Jiku (`.jiku`) `doc/` templates for design docs and ADRs.

### Development Process & Conventions (`code/`)

- **[Commit Conventions](code/commit.jiku)** (`CODE-COMMIT-EN`)
  - Guidelines for Git commit message formatting, change types, and commit granularity.
- **[Issue Creation Policy](code/issue.jiku)** (`CODE-ISSUE-EN`)
  - Guidelines for the granularity and structure of issues, including templates for bug reports and feature requests.
- **[Pull Request Creation Policy](code/pull-request.jiku)** (`CODE-PR-EN`)
  - Guidelines for PR granularity, structure, documentation of tests and evidence, and points to note when requesting reviews.
- **[Code Review Perspectives](code/review.jiku)** (`CODE-REVIEW-EN`)
  - Checklist for code reviews, items to verify in PR descriptions, and prefixes for review comments.
