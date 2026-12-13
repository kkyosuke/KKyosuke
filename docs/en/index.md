# Documents (English)

This directory contains documentation regarding the project's development process and conventions in English.

## Table of Contents

### Development Playbook (`playbook/`)

- **[Development Workflow & AI Collaboration](playbook/workflow.md)**
  - End-to-end 7-step workflow from worktree isolation and auth modeling through Draft PRs, independent AI diff reviews, Stacked PRs, and Squash Merge.
- **[Standard Directory Structure & Layer Architecture](playbook/directory-structure.md)**
  - Canonical blueprints for Full-stack Monorepos, Next.js SaaS, Workers/MCP services, Rust CLIs/Workspaces, DAG boundaries, and `doc/` layout.
- **[Quality Assurance, Testing & Mechanical Enforcement](playbook/quality-and-testing.md)**
  - Architecture/cycle guard tests, 4-case authorization matrix, targeted mutation testing, CLS checks, and coverage debt ledgers.
- **[CI/CD, Infrastructure & Security Operations](playbook/ci-cd-and-security.md)**
  - Fail-safe local isolation, 40-char SHA-pinned Actions, Build/Deploy privilege separation, double release gates, and forward-only migrations.

### Implementation & Documentation Rules (`rules/`)

- **[Implementation Patterns & Rules](rules/implementation.md)**
  - Layering, naming, TypeScript/Cloudflare Workers defaults, validation, and testing standards.
- **[Documentation Guidelines](rules/documentation.md)**
  - Principles and templates for writing READMEs, design docs, and ADRs.

### Development Process & Conventions (`code/`)

- **[Commit Conventions](code/commit.md)**
  - Guidelines for Git commit message formatting, change types, and commit granularity.
- **[Issue Creation Policy](code/issue.md)**
  - Guidelines for the granularity and structure of issues, including templates for bug reports and feature requests.
- **[Pull Request Creation Policy](code/pull-request.md)**
  - Guidelines for PR granularity, structure, documentation of tests and evidence, and points to note when requesting reviews.
- **[Code Review Perspectives](code/review.md)**
  - Checklist for code reviews, items to verify in PR descriptions, and prefixes for review comments.

