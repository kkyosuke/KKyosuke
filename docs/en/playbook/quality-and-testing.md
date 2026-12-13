# Quality Assurance, Testing & Mechanical Enforcement

This document codifies kyosuke's quality assurance standards built on one rule: **anything that can be enforced mechanically should be enforced by types, linters, and automated tests rather than human memory**.

## Core Quality Philosophy

1. **Automate Every Rule You Can**: Turn architecture rules, cycle prevention, design-system usage, SSoT synchronization, and link integrity into automated checks.
2. **Test Depth Follows Behavior, Not Arbitrary Quotas**: Size tests by how thoroughly changed behavior, edge cases, and authorization paths are proven (pairing with 100% coverage + debt budgets for critical cores).
3. **Verify Close to Production**: Prefer real SQLite/MySQL, real Worker runtimes, real Chrome, and real PTY/daemons over fragile mocks.
4. **Bug Fixes Start with a Failing Regression Test**: Confirm the new test fails on the pre-fix code and passes after the fix.

## 1. Static Analysis, Strict Types & Toolchain Pins

| Area | Standard Rule | Mechanical Enforcement |
| :--- | :--- | :--- |
| **TypeScript Strictness** | `strict: true`, `noUncheckedIndexedAccess: true`, `noUnusedLocals`, `noUnusedParameters`; ban `any` and `!` | `tsc --noEmit` across every app/Worker/package `tsconfig` |
| **Lint & Format** | Biome (or Bun built-in Oxlint + Format) with warnings treated as errors (`--error-on-warnings`); ban raw `console` in favor of structured `Logger` | `biome ci .` / `oxlint` / `bun fmt --check` |
| **Design System Enforcement** | In web apps with a UI kit, ban raw HTML controls (`button`, `a`, `input`, `textarea`, `select`, `dialog`, `details`, `summary`) | Biome `noRestrictedElements` as Error |
| **Closed Boundary Validation** | Validate all external inputs (HTTP, Server Actions, webhooks, MCP args, configs) with closed schemas (`strictObject` / `strictTuple`) — fail-closed on unknown keys or extra args | Valibot / Zod schemas + AST guard for loose tuples |
| **Pinned Toolchain** | Pin Node.js (`.nvmrc` / `.node-version`), Bun (`.bun-version` / `packageManager`), and Rust (`rust-toolchain.toml`) from a single source | `--frozen-lockfile`, `bunfig.toml` preload version guard, `check:toolchain` |
| **Documented Exceptions** | Any lint suppression or `#[allow(...)]` requires an explicit rationale (ADR for TS lint rules; inline reason comment for Rust) | Review gate + lint check |

## 2. Four Structural Guard Tests to Include

Include automated structural tests alongside functional tests so architecture never erodes:

1. **Architecture & Cycle Guard Tests**:
   - TypeScript: Use `Bun.Transpiler` or the TypeScript Compiler API + Tarjan's SCC algorithm to fail CI on layer violations, cross-feature/pack imports, circular imports (including type cycles), or external deps leaking into pure core modules.
   - Rust: Use `syn` AST tests (`tests/architecture.rs`) to enforce crate/layer boundaries and heavy E2E serialization locks.
2. **SSoT Sync & Docs Integrity Tests**:
   - Mechanically verify agreement between DB schemas and metadata JSON, manifests and JSON Schemas/routes/docs, Markdown links and heading anchors (`lychee`), and bilingual requirement/diagnostic IDs.
3. **Platform Constraint Tests**:
   - Embed real runtime limits into shared local fixtures (e.g., Cloudflare D1's SQL expression depth limit of 100) and test that fixtures cannot be bypassed.
   - Smoke-test built Docker images under real memory caps (e.g., 512 MiB) in CI.
4. **Tests for Tooling, Scripts & CI Actions**:
   - Write unit tests for `scripts/` and `.github/actions/` (release, lint, installer, token-isolation scripts) just like application code.

## 3. Multi-Layer Test Strategy

| Layer | Purpose | Practices |
| :--- | :--- | :--- |
| **Unit Tests** | Pure domain logic, state reducers, parsers, edge cases | Keep fast and I/O-free; cover boundaries exhaustively |
| **Authorization Matrix** | Multi-tenant isolation, RBAC & ownership (**mandatory for AI changes**) | Verify all 4 scenarios below at the server boundary (never rely on hiding UI controls) |
| **Real-Runtime Integration** | DB transactions, SQL limits, Workers bindings, real PTY/daemon | Run against real SQLite, Docker MySQL, or local Worker runtime |
| **Browser E2E & UI Stability** | User journeys, responsive viewports, a11y, CLS | Run real Chrome across desktop/mobile viewports, `prefers-reduced-motion`, WCAG AA (4.5:1 contrast), and CLS box checks |
| **Targeted Mutation Testing** | Catch tests that pass without actually asserting critical branches | Kill all mutants (`0 survived`) across changed decision logic, auth guards, and boundaries |

### Mandatory 4-Case Authorization Matrix

Whenever modifying or adding an authenticated/authorized operation, test every entrypoint touching the same data (list, detail, update, delete, bulk):

1. **Authorized user in matching scope** → succeeds.
2. **Unauthenticated / insufficient role / read-only role** → rejected for both read and write as applicable.
3. **Authorized user targeting another org/owner/project ID directly** → excluded from listings and rejected on direct ID access.
4. **Zero side effects on rejection** → assert that rejected calls leave DB rows, storage objects, emails, and notifications completely untouched.

### Targeted Mutation Testing

Rather than slowing CI with full-repo mutation runs, focus high-signal mutation tests on changed critical guards and boundary conditions:

- **TypeScript**: Mutate operators, branches, limits, and auth checks one at a time in an isolated subprocess (in-memory loader/preload hooks so the git checkout stays untouched). Alert via normal tests if refactoring orphans a mutation target.
- **Rust**: Run `cargo mutants --in-diff` (excluding tests and `Display`/`Debug`) to eliminate surviving boundary mutants.
- **Evidence**: Record kill ratios (e.g., `15 / 15 killed`) in the PR description.

### UI Layout Stability (CLS) & Performance Checks

- Measure real browser geometry to prevent jitter: aligned controls on the same row stay within `ΔH <= 1px` and `ΔY <= 1.5px`, loading state labels keep `ΔW <= 1px`, and inline editors keep fixed height.
- Design against data-fetching waterfalls; leverage caching, ETag `304`, granular `exports` + `sideEffects: false` tree-shaking, and AI Prompt Caching from day one.

## 4. 100% Coverage & Debt Ledger (For Critical Cores / OSS)

For core CLIs or foundational libraries requiring extreme reliability:

- Enforce 100% line and function coverage in CI without broad regex file exclusions.
- Restrict exclusions to explicit per-item annotations (e.g., `#[coverage(off)]`) limited to approved categories (`real_io`, `composition`, `generic_monomorphization`) — never business logic, reducers, or parsers.
- Track every exclusion in an allowlist with `owner`, `expires`, and compensating `tests`, plus a numeric budget file so debt shrinks over time and expired/unapproved entries fail CI.

## 5. Eliminating Flaky Tests

- Ban fixed `sleep` waits; poll explicit state conditions or wait for deterministic signals.
- Isolate ports, temp directories, and heavy E2E locks deterministically per checkout.
- Always capture stderr / daemon panic logs so transient infra issues are cleanly distinguished from product bugs.

---

Related Documents:
- [Development Workflow & AI Collaboration](./workflow.md)
- [Standard Directory Structure & Layer Architecture](./directory-structure.md)
- [CI/CD, Infrastructure & Security Operations](./ci-cd-and-security.md)
- [Implementation Patterns & Rules](../rules/implementation.md)
- [Code Review Perspectives](../code/review.md)
