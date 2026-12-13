# Standard Directory Structure & Layer Architecture

This document defines kyosuke's standard directory layouts, layer dependency boundaries, and `doc/` organization for bootstrapping new repositories or extending existing ones.
Following these blueprints ensures consistent architecture regardless of which AI assistant or environment is used.

## Six Directory Design Principles

1. **Thin Root Entrypoint, Canonical `doc/`**:
   - Keep repository root minimal: `AGENTS.md` (thin pointer), `README.md`, and toolchain/config pins.
   - Outside `doc/`, restrict `README.md` files to root and depth-1 directories (e.g., `infra/README.md`, `docker/README.md`); never scatter READMEs deep inside source trees.
2. **Right-Sized Structure (Avoid Premature Abstraction)**:
   - Keep standalone services and small CLIs in a single package.
   - Use an `apps/*` + `packages/*` workspace (or Rust `crates/*`) when hosting multiple deployable surfaces or shared cores.
   - Extract a shared package under `packages/` **only once at least two real consumers need it**.
3. **Strict One-Way DAG Dependencies**:
   - Enforce `entrypoint → use case → domain → infrastructure/shared` with zero circular imports and zero cross-feature leakage via automated architecture tests.
4. **Encapsulated Public Surfaces (`exports`)**:
   - Shared packages expose only deliberate subpath entrypoints in `package.json#exports` with `"sideEffects": false`, blocking direct imports of internals or `*.test.ts` files.
5. **Name by Responsibility — Ban `Util` / `Utils`**:
   - Never create vague dumping grounds named `util`, `utils`, `helper`, or `common`.
   - Name modules after their concrete responsibility (`numbers`, `dates`, `validation`, `formatting`, `auth`, `storage`).
6. **Isolate Scratch & Generated Files**:
   - Place scratch notes/scripts in `.work/` and shareable verification artifacts in `artifacts/` (both `.gitignore`d). Never hand-edit generated directories (e.g., `generated/`).

## Choosing the Right Blueprint

| Project Type | Recommended Layout | Best Fit |
| :--- | :--- | :--- |
| **TypeScript Full-stack Monorepo (Default)** | `apps/{api,web,admin,site}` + `packages/*` + `infra/` + `doc/` | Hono + React/Vite SPA on Cloudflare Workers / D1 / R2 |
| **Next.js SaaS (Feature-based 4-Layer)** | `src/{app,application,features,shared}` + `prisma/` + `infra/` + `doc/` | Next.js App Router SaaS and multi-screen business apps |
| **Standalone Workers / MCP Service** | `index.ts` + `src/{handlers,mcp,services,data,lib,views,config}` + `tests/` | Personal web apps, remote MCP servers, lightweight APIs |
| **Rust CLI / TUI (Small / Large)** | Small: single-crate domain split / Large: `crates/{core,daemon,tui,cli}` + composition root `src/` | Developer CLIs, ops tools, parallel agent TUIs |
| **TypeScript Library / DSL** | `src/{core,specs,tools,renderer}` + `spec/` + `test/` | Zero-dep core parsers, specs, and shared SDKs |

---

## 1. TypeScript Full-stack Monorepo (Default Blueprint)

Fast, lightweight modern standard built on Hono (API Worker) + React/Vite (SPA) + Cloudflare Workers / D1 / R2.

```text
<repo>/
├── AGENTS.md                       # Thin pointer (5–15 lines delegating to doc/)
├── README.md                       # Overview & shortest local quickstart
├── package.json                    # Bun Workspaces + catalog for shared deps
├── bun.lock
├── bunfig.toml                     # Preload Bun version guard, test defaults
├── biome.json                      # Formatter & linter (incl. noRestrictedElements)
├── tsconfig.json                   # strict + noUncheckedIndexedAccess
├── .nvmrc                          # Node.js version SSoT
├── apps/
│   ├── api/                        # Hono Worker API + DB schema/migrations + CLI
│   │   ├── src/
│   │   │   ├── worker.ts           # Production Worker entrypoint
│   │   │   ├── local.ts            # Local dev entrypoint
│   │   │   ├── scheduled.ts        # Cron / scheduled jobs
│   │   │   ├── http/
│   │   │   │   ├── middleware/     # Auth, authz, CORS, logging, error handling
│   │   │   │   └── routes/         # HTTP I/O boundary only (no business logic)
│   │   │   ├── <feature>/          # Domain services, repositories, domain types
│   │   │   └── db/                 # Drizzle schema & client
│   │   ├── migrations/             # Forward-only SQL migrations
│   │   ├── test/                   # API unit & integration tests
│   │   └── tools/                  # CLI & schema/spec sync generators
│   ├── web/                        # End-user SPA (React + Vite)
│   │   ├── src/
│   │   │   ├── app/                # Routing, providers, shell
│   │   │   ├── features/<feature>/ # Feature views, state, components
│   │   │   └── shared/             # Feature-agnostic app components & hooks
│   │   └── test/                   # Web unit tests
│   ├── admin/                      # Admin console SPA (dedicated Worker + Access)
│   └── site/                       # Static marketing site (no DB or secrets)
├── packages/
│   ├── schema/                     # Shared Valibot schemas & types (granular exports)
│   ├── ui/                         # Design system components
│   └── web-core/                   # HTTP client, query cache, shared web runtime
├── test/                           # Cross-workspace tests only
│   ├── architecture-deps.test.ts   # Layer boundaries & Tarjan SCC cycle check
│   ├── workspaces.test.ts          # Cross-workspace SSoT consistency checks
│   ├── browser/                    # Real Chrome regression + CLS layout checks
│   └── mutation/                   # Targeted mutation test suite
├── infra/                          # Pulumi (dev/stg/prd) + YAML-SSoT Wrangler (+ optional prod WAF Terraform)
├── tools/                          # Cross-repo verification, generation & deploy scripts
├── doc/                            # Principles, architecture & ops by lifecycle
│   ├── README.md
│   ├── guides/                     # development.md, ui-design.md, performance.md
│   ├── architecture/               # data-model.md, screen-list.md, diagrams/*.drawio.svg
│   ├── operations/                 # infrastructure.md, deployment-pipeline.md
│   └── planning/                   # roadmap.md
└── .github/
    ├── pull_request_template.md
    ├── rulesets/                   # Release tag rulesets as code
    ├── actions/                    # Composite Actions
    └── workflows/                  # ci | PR - Check, ci | App - Check, deploy | ...
```

### Dependency Direction (Monorepo)

```text
apps/{web,admin}  ──▶ packages/{web-core,ui,schema}
apps/api          ──▶ packages/schema
apps/api/http     ──▶ apps/api/<feature> ──▶ apps/api/db
apps/web/app      ──▶ apps/web/features/<feature> ──▶ apps/web/shared
```

- Domain modules (`apps/api/<feature>`) must never import from `apps/api/http`.
- Forbid ad-hoc cross-references between `features/` and forbid core modules from depending on isolated leaf features (e.g., external integrations or sharing adapters).
- Keep unit/integration tests inside each workspace's `test/` directory; reserve root `test/` strictly for cross-workspace guards, browser regressions, and mutation tests.

---

## 2. Next.js SaaS (Feature-based 4-Layer Blueprint)

For Next.js App Router applications, strictly isolate framework entrypoints from feature logic.

```text
<repo>/
├── AGENTS.md
├── src/
│   ├── app/                        # Next.js App Router (URL & HTTP entrypoints only)
│   │   ├── (authentication)/       # Public / unauthenticated route group
│   │   ├── (authenticated)/        # Auth-required route group
│   │   └── (api)/                  # Route Handler JSON APIs (large payloads, strict validation)
│   ├── application/                # Authz, initial data loading, cross-feature useCases, actions, api
│   ├── features/
│   │   └── <feature>/              # Feature slice (component / form / overlay / view / server)
│   ├── shared/                     # Feature-agnostic UI, numbers, dates, validation, logging, config
│   ├── batch/                      # Isolated batch job entrypoints
│   └── generated/                  # Generated ORM/client outputs (never hand-edit)
├── __tests__/                      # Shared fixtures/support (colocate *.test.ts(x) next to source)
├── e2e/                            # Playwright E2E tests
├── .config/                        # architecture.ts, tsconfig bases, static checks + self-tests
├── prisma/                         # schema, migrations, typedSql, seed
├── infra/                          # Terraform / Pulumi
├── docker/                         # Role-specific Dockerfiles
└── doc/
    ├── README.md
    ├── rules/                      # develop.md, tests.md, document.md
    ├── spec/
    │   ├── application/            # Business specs, screens, permissions
    │   └── repository/             # Architecture, testing infra, CI, security
    ├── develop/                    # setup.md, migration plans
    ├── decisions/                  # ADRs
    ├── operations/                 # release.md, monitoring.md, batch/
    └── reference/                  # Adopted library usage guides
```

### Layer Rules (Next.js SaaS)

```text
src/app  ──▶  src/application  ──▶  src/features  ──▶  src/shared
```

- Ban URL hooks (`useParams`, `useSearchParams`) inside `features/` and `application/`; parse URL state in `app/` and pass props downward.
- Ban direct cross-feature `server/` or repository imports; coordinate multi-feature flows inside `application/useCases/`.
- Validate public Server Actions with closed tuple schemas (`strictTuple`), and route large payloads through dedicated Route Handler JSON APIs instead of raising `bodySizeLimit`.

---

## 3. Standalone Cloudflare Workers / MCP Service

For personal web apps, remote MCP servers, or focused edge APIs (as in public `KKyosuke/service/*`):

```text
<service>/
├── index.ts                        # Hono router, middleware, Worker default export
├── wrangler.toml                   # [[rules]] Text bundling for .md / .css / .sh
├── biome.json
├── package.json
├── tsconfig.json
├── src/
│   ├── config/                     # Constants & env resolution (Workers bindings + local Bun)
│   ├── handlers/                   # HTTP validation & response formatting
│   ├── mcp/ or services/           # Use cases / MCP tools, prompts, resources, server
│   ├── data/ or datasource/        # Static docs, DB / KV / external API I/O
│   ├── lib/                        # Pure boundary helpers (auth, markdown, etc.)
│   └── views/                      # HTML templates & CSS assets
└── tests/                          # Unit, integration & E2E tests
```

---

## 4. Rust CLI / TUI Blueprints (Small vs. Large)

### A. Small/Medium CLI (Single Crate by Domain — public OSS `tora` pattern)

```text
<repo>/
├── Cargo.toml
├── .cargo/config.toml              # runner = ["./scripts/run-dev.sh"] isolates dev state
├── src/
│   ├── main.rs                     # Minimal entrypoint & dispatch
│   ├── cli.rs                      # Argument definitions
│   ├── <domain>.rs                 # Domain router
│   └── <domain>/                   # Focused subcommand/responsibility modules
├── tests/<domain>/                 # 1:1 integration tests + fixtures
├── scripts/
│   ├── check.sh                    # Single verification script shared across local/CI/release
│   ├── run-dev.sh                  # Redirects HOME/config into .cache/dev/
│   └── tests/                      # Automated tests for shell/python scripts
└── docs/                           # Deep command references (keep README crisp)
```

### B. Large CLI / TUI (Cargo Workspace + Composition Root — public OSS `usagi` pattern)

```text
<repo>/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Identical thin pointers (@.agents/workflow.md, etc.)
├── .agents/
│   └── workflow.md                 # AI workflow, Draft PR & review loop
├── Cargo.toml                      # Workspace + workspace lints (all + pedantic)
├── rust-toolchain.toml             # Date-pinned toolchain
├── lefthook.yml                    # guard-root / branch-name / fmt / commit-msg
├── src/
│   ├── main.rs                     # Composition root
│   └── runtime/                    # Real I/O (PTY, signals, flock, real git)
├── crates/
│   ├── core/                       # Pure domain (zero I/O) / usecase / infrastructure
│   ├── daemon/                     # Background server surface
│   ├── tui/                        # TUI surface (pure reducer + views/widgets/layouts)
│   └── cli/                        # CLI + MCP server surface
├── tests/
│   ├── architecture.rs             # syn AST enforcement of crate/layer boundaries
│   └── support/                    # Isolated fixtures & exact process cleanup
├── scripts/                        # coverage.sh / mutants.sh / recommend-tests.sh / ci/*
└── document/
    ├── README.md
    ├── 01-overview.md .. NN-*.md   # Current-build canonical specs only
    └── proposals/                  # Design proposals & rationale (Status / Baseline SHA)
```

- **Surface = Crate boundary**: Prevent cross-imports between `daemon`, `tui`, and `cli` via both `rustc` and `tests/architecture.rs`.
- **Inside each crate**: Enforce `presentation → usecase → domain ← infrastructure`, keeping `domain` free of real I/O.

---

## 5. TypeScript Library / DSL (Zero-Dep Core 4-Layer Blueprint)

For shared DSLs, parsers, SDKs, or rendering engines consumed by multiple products, strictly separate a zero-dependency pure core from pluggable packs and tool surfaces.

```text
<repo>/
├── README.md / README.jp.md / README.en.md
├── ARCHITECTURE.jp.md / ARCHITECTURE.en.md
├── package.json                    # Granular exports + sideEffects: false + pinned bun
├── bun.lock
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── src/
│   ├── core/                       # Layer 1: zero-dep lexer/parser, AST, canonical formatter, diff
│   ├── specs/                      # Layer 2-3: protocol, isolated packs, manifest composition
│   ├── tools/                      # Layer 4: CLI (fmt / lint / convert / lsp)
│   └── renderer/                   # Layer 4: SSR / DOM & diagram renderers
├── spec/                           # Language-neutral normative specs (canonical + translation + generated index)
│   ├── grammar.jp.md / layers.jp.md / governance.jp.md / rationale.jp.md
│   ├── document.schema.json        # Auto-generated from schema definitions
│   └── conformance/                # Language-neutral conformance suites by layer (JSON)
├── docs/
│   └── layer-review-guide.en.md    # Practical PR layer review guide shared by humans & AI
├── test/
│   ├── code-health.test.ts         # Exhaustive file layer map, DAG, zero cycles, no unused exports
│   ├── boundaries.test.ts          # Enforces zero external deps in core/ via Bun.Transpiler
│   ├── layer-guards.test.ts        # Frozen L1 syntax, manifest parity, closed schemas
│   ├── spec-docs.test.ts           # Normative purity, link integrity, diagnostic code parity
│   └── mutation.test.ts            # Alerts when refactoring orphans a mutation target
├── scripts/
│   ├── mutation.ts                 # Custom mutation runner (0 survived enforced)
│   └── browser-e2e.ts              # Zero-dep CDP real-browser rendering checks
└── .github/workflows/check.yml     # Single-pipeline typecheck → test → mutation → browser E2E
```

### Layer Rules (TypeScript Library / DSL)

```text
Layer 4 (src/tools, src/renderer) ──▶ Layer 3 (packs & composition) ──▶ Layer 2 (protocol) ──▶ Layer 1 (src/core: zero deps)
```

- Keep Layer 1 (`src/core/`) strictly zero-dependency, verified automatically by `boundaries.test.ts`.
- Ban lateral pack-to-pack imports in Layer 3 and all circular dependencies via `code-health.test.ts`.
- Follow the single-notation principle: reject alias keys, silent `??` fallbacks, and unnecessary compatibility shims.
- Adopt specification changes atomically in one PR combining normative text, conformance tests, reference implementation, and CHANGELOG.

---

## 6. `doc/` Structure & SSoT Discipline

Organize documentation by **reader purpose and change cadence**, maintaining a single canonical path index in `doc/README.md`:

| Directory | Contents | Change Cadence |
| :--- | :--- | :--- |
| `doc/guides/` (or `doc/rules/`) | Workflow, coding rules, UI/perf standards, testing policy | Very low (principle changes only) |
| `doc/architecture/` (or `doc/spec/repository/`) | Data model, screen inventory, navigation, system diagrams | Low (structural changes only) |
| `doc/decisions/` (or `document/proposals/`) | ADRs, alternatives evaluated, trade-offs, revisit conditions | Per major decision |
| `doc/operations/` | Infrastructure, CI/CD pipeline, release, monitoring, runbooks | Per operational change |
| `doc/specs/` (repo-hosted mode only) | Feature specs & acceptance criteria (omit if hosted externally) | Per feature change |
| `doc/planning/` | Roadmap, completed milestones, future candidates | Per milestone |

### Diagram & Spec Conventions

- **System, ER, Navigation & Infra Diagrams**: Use editable self-contained **`.drawio.svg`** as the single source of truth (never split `.drawio` and `.svg`).
- **Simple Flows & Sequences**: Use ASCII diagrams or Mermaid where plain-text diffability matters.
- **Documented = Shipped**: Keep current specs strictly present-tense for implemented behavior; move unshipped ideas into `planning/` or `proposals/`.

---

Related Documents:
- [Development Workflow & AI Collaboration](./workflow.md)
- [Quality Assurance, Testing & Mechanical Enforcement](./quality-and-testing.md)
- [CI/CD, Infrastructure & Security Operations](./ci-cd-and-security.md)
- [Implementation Patterns & Rules](../rules/implementation.md)
- [Documentation Guidelines](../rules/documentation.md)
