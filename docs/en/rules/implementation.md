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
- Extract magic numbers and meaningful string literals into named constants.
- Never leave behind debug logs, unused variables/imports, or commented-out blocks.
- Write comments to explain **why** (constraints, trade-offs, non-obvious intent), not to restate what the code already says.

## TypeScript / Bun / Cloudflare Workers Defaults

- **Strict Typing**: `strict: true`, no `any`, no non-null assertions (`!`).
- **Formatting & Linting**: Biome (tabs, double quotes, sorted imports).
- **Edge Compatibility**: Guard `process.env` with `typeof process !== "undefined"`, and bundle text assets (`.md`, `.css`, `.html`) via `with { type: "text" }` and Wrangler text rules.
- **Security**: Use constant-time comparison for secrets/tokens and never leak credentials into logs, configs, or status endpoints.

## Validation & Testing

- Validate external inputs at system boundaries (HTTP, webhooks, MCP arguments) with Zod.
- Cover happy paths, auth failures (`401`), invalid routes/inputs (`400`/`404`/`405`), and offline/fallback paths with automated tests.

---

Related Documents:
- [Documentation Guidelines](./documentation.md)
- [Commit Conventions](../code/commit.md)
- [Pull Request Creation Policy](../code/pull-request.md)
- [Code Review Perspectives](../code/review.md)
