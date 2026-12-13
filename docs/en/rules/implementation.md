# Implementation Patterns & Rules

This document summarizes the shared engineering principles and implementation standards applied across projects and exposed via kyosuke's personal MCP server (`mcp.kyosuke.dev`).

## Core Principles

1. **Simplicity & Single Responsibility**:
   - Keep each module, class, and function focused on a single clear responsibility.
   - Split functions once they grow complex (roughly >100 lines) or diverge from their name.
2. **Primary-Source Decisions**:
   - Verify runtime, framework, and library behavior against official documentation, type definitions, or source code rather than guessing.
3. **Small, Verified Changes**:
   - Separate feature work from unrelated refactors.
   - Verify typecheck, lint, tests, and bundle dry-runs before wrapping up.

## Layering & Structure

- **Entrypoints / Routing (`index.ts`, `handlers/`)**: Limit to auth, validation, and HTTP/event wiring.
- **Core Logic (`jobs/`, `mcp/`, `services/`)**: Encapsulate workflows and domain decisions.
- **I/O & Data (`datasource/`, `data/`, `lib/`)**: Isolate database, KV, external APIs, and static document loading.
- **Configuration (`config/`)**: Centralize constants and runtime env resolution (supporting both Cloudflare Workers bindings and local Bun/Node).

## Naming & Code Quality

- Use clear nouns for entities/types and action verbs for functions/methods.
- Ban vague module names like `util`, `utils`, or `helper`; name modules after their specific responsibility (`numbers`, `dates`, `validation`, etc.).
- Extract magic numbers and meaningful string literals into named constants.
- Never leave behind debug logs, raw `console` calls (use a structured `Logger`), unused variables/imports, or commented-out blocks.
- Write comments to explain **why** (constraints, trade-offs, non-obvious intent), not to restate what the code already says.

## TypeScript / Bun / Cloudflare Workers Defaults

- **Strict Typing**: `strict: true`, `noUncheckedIndexedAccess: true`, no `any`, no non-null assertions (`!`).
- **Formatting & Linting**: Biome (or Bun built-in Oxlint + Format) with warnings treated as errors. Ban raw HTML elements via `noRestrictedElements` in apps with a shared UI kit.
- **Edge Compatibility**: Guard `process.env` with `typeof process !== "undefined"`, and bundle text assets (`.md`, `.css`, `.html`) via `with { type: "text" }` and Wrangler text rules.
- **Security**: Use constant-time comparison for secrets/tokens and never leak credentials into logs, configs, or status endpoints.

## Validation & Testing

- Validate external inputs at system boundaries (HTTP, Server Actions, webhooks, MCP arguments) with closed Valibot (`strictObject` / `strictTuple`) or Zod schemas, rejecting unknown keys/extra args fail-closed.
- Cover happy paths, auth/authz failures (`401` / `403`), cross-tenant direct ID rejections with zero side effects, invalid routes/inputs (`400`/`404`/`405`), targeted mutation checks, and offline/fallback paths with automated tests.

---

Related Documents:
- [Development Workflow & AI Collaboration](../playbook/workflow.md)
- [Standard Directory Structure & Layer Architecture](../playbook/directory-structure.md)
- [Quality Assurance, Testing & Mechanical Enforcement](../playbook/quality-and-testing.md)
- [CI/CD, Infrastructure & Security Operations](../playbook/ci-cd-and-security.md)
- [Documentation Guidelines](./documentation.md)
- [Commit Conventions](../code/commit.md)
- [Pull Request Creation Policy](../code/pull-request.md)
- [Code Review Perspectives](../code/review.md)
