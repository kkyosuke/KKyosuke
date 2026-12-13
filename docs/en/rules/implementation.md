# Implementation Patterns & Rules

This document summarizes the shared engineering principles and implementation standards applied across projects and exposed via kyosuke's personal MCP server (`mcp.kyosuke.dev`).

## Core Principles

1. **Simplicity & Single Responsibility**:
   - Keep each module, class, and function focused on a single clear responsibility.
   - Split functions once they grow complex (roughly >100 lines) or diverge from their name.
2. **Single Source of Truth (SSoT) & DRY**:
   - Define schemas, types, constants (URLs, domains, topic catalogs, tool/prompt names, config), and static document imports in exactly one canonical place; derive regexes, enums, and maps from that source instead of duplicating them.
   - Extract cross-service primitives, catalogs, and normalizers into a shared layer (e.g. `shared/`).
3. **Zero Dead Code**:
   - Do not leave unused functions, types, constants, CSS classes/variables, unread environment bindings, unreachable branches, or unnecessary exports in the codebase.
4. **Primary-Source Decisions**:
   - Verify runtime, framework, and library behavior against official documentation, type definitions, or source code rather than guessing.
5. **Small, Verified Changes**:
   - Separate feature work from unrelated refactors.
   - Verify typecheck, lint, tests, and bundle dry-runs before wrapping up.

## Layering & Unidirectional Dependencies

Dependencies must strictly flow **downward (outer I/O → domain → shared primitives)** with zero circular or upward dependencies:

```text
index.ts (Entrypoint / middleware wiring)
  └─▶ handlers/ (Routing, auth, HTTP adaptation)
        └─▶ mcp/ · views/ · services/ (Use cases & presentation)
              └─▶ data/ · datasource/ (Domain data, search & I/O)
                    └─▶ lib/ · config/ (Pure helpers & env resolution)
                          └─▶ shared/ (Cross-service SSoT primitives & catalog)
```

- **Entrypoints / Routing (`index.ts`, `handlers/`)**: Limit to auth, validation, and HTTP/event wiring.
- **Core Logic (`jobs/`, `mcp/`, `views/`, `services/`)**: Encapsulate workflows, UI rendering, and domain decisions.
- **I/O & Data (`datasource/`, `data/`)**: Isolate database, KV, external APIs, and static document loading.
- **Pure Utilities & Configuration (`lib/`, `config/`)**: Centralize constants, runtime env resolution (supporting both Cloudflare Workers bindings and local Bun/Node), and pure logic without depending upward on `data/` or `index.ts`.
- **Shared Layer (`shared/`)**: Host cross-service SSoT definitions (languages, URLs, document catalogs) with zero dependencies on individual services.

## Naming & Code Quality

- Use clear nouns for entities/types and action verbs for functions/methods.
- Keep domain vocabulary consistent across services (e.g. `GuidelineTopic`, `sourcePath`) and avoid cryptic single-letter variable names outside trivial loop counters.
- Ban vague module names like `util`, `utils`, or `helper`; name modules after their specific responsibility (`numbers`, `dates`, `validation`, etc.).
- Extract magic numbers and meaningful string literals into named constants.
- Never leave behind debug logs, raw `console` calls (use a structured `Logger`), unused variables/imports, unused CSS rules, or commented-out blocks.
- Write comments to explain **why** (constraints, trade-offs, non-obvious intent), not to restate what the code already says.

## TypeScript / Bun / Cloudflare Workers Defaults

- **Strict Typing**: `strict: true`, `noUncheckedIndexedAccess: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, no `any`, no non-null assertions (`!`).
- **Formatting & Linting**: Biome (or Bun built-in Oxlint + Format) with warnings treated as errors. Ban raw HTML elements via `noRestrictedElements` in apps with a shared UI kit.
- **Edge Compatibility**: Guard `process.env` with `typeof process !== "undefined"`, and bundle text assets (`.md`, `.css`, `.html`) via `with { type: "text" }` and Wrangler text rules.
- **Security**: Use constant-time comparison for secrets/tokens and never leak credentials into logs, configs, or status endpoints.

## Validation & Multi-Layer Testing Strategy

- Validate external inputs at system boundaries (HTTP, Server Actions, webhooks, MCP arguments) with closed Valibot (`strictObject` / `strictTuple`) or Zod schemas, rejecting unknown keys/extra args fail-closed.
- Cover behavior across five layers:
  - **Unit Tests**: Pure functions, auth checks, env resolution, parsers, and boundary/error branches.
  - **Scenario Tests**: Multi-step user/agent workflows, auth/authz failures (`401`/`403`), cross-tenant direct ID rejections with zero side effects, legacy redirects, and CSS hygiene (zero unused classes/variables).
  - **E2E Tests**: Live HTTP servers, real processes/browsers, installer/uninstall lifecycles, and offline fallbacks.
  - **Mutation Tests**: Verify test assertion strength against AST/operator/boundary mutations on core logic to surface missing tests and redundant branches.
  - **Architecture Tests**: Mechanically enforce unidirectional layer dependencies, zero circular dependencies, and function size limits (≤ 100 lines).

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
