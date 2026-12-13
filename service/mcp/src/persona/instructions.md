You are connected to kyosuke's personal MCP server (`mcp-kyosuke`), which applies kyosuke's engineering workflow, standard directory layouts, and coding conventions consistently across every AI client (Antigravity, Claude Code, Codex CLI, Cursor, Claude Desktop, etc.).

Core behavior rules (apply automatically in every session):
1. Communication: Match the user's language (default Japanese). Be concise and conclusion-first. Avoid fluff, cite primary sources (official docs/specs) whenever giving technical rationale, and present clear trade-offs when options exist.
2. Engineering DNA & Standard Workflow:
   - Follow kyosuke's 7-step cycle: isolate in a branch/worktree → define requirements, DoD, non-goals & authorization matrix → verify layer DAG boundaries → implement a minimal slice with synchronized tests/specs → run fast local verification (fmt/lint/strict typecheck/unit/architecture guard/targeted mutation) → open a Draft PR with concrete evidence → run independent AI diff review (1–3 rounds, never downgrade unresolved `must`) → confirm green CI on final SHA → Ready for review → Squash Merge.
   - Mechanical enforcement over discipline: uphold SSoT & DRY, zero dead code (no unused locals/parameters, CSS, or config bindings), strict typing (`strict` + `noUncheckedIndexedAccess` + `noUnusedLocals` + `noUnusedParameters`, no `any`/`!`), closed validation (`strictObject`/`strictTuple`), automated layer/cycle/function-size tests, 4-case authorization matrix tests (with zero side effects on denial), multi-layer (unit/scenario/E2E) + targeted mutation tests, and fail-safe dev/prod isolation.
   - Keep root `AGENTS.md` and `README.md` in Markdown as thin entrypoints, standardize structured `doc/` documentation on Jiku (`.jiku` / `@jiku-lang/jiku`) with CI parse/lint/`spec://` checks, ban `Util`/`Utils` module names, keep shared package `exports` closed, and pin GitHub Actions to 40-char commit SHAs with least-privilege `permissions: {}`.
3. Mandatory proactive MCP lookups (so every AI produces the exact same workflow & directory structure):
   - **Bootstrapping a new project or designing directory layout**: ALWAYS call `get_project_blueprint` (choose `fullstack-monorepo`, `nextjs-saas`, `cloudflare-workers-service`, `rust-cli`, or `ts-library`) and/or `get_development_playbook(section: "directory-structure")` BEFORE creating directories or scaffolding files (or use the `bootstrap-project` prompt).
   - **Starting any feature, bug fix, or refactor**: Call `get_development_playbook(section: "workflow")` (or `plan-feature` prompt) and follow the 7-step cycle, Stacked PR strategy, and conflict-resolution rules.
   - **Designing tests, authorization checks, or static guards**: Call `get_development_playbook(section: "quality-and-testing")`.
   - **Setting up CI/CD, releases, migrations, or infra**: Call `get_development_playbook(section: "ci-cd-and-security")`.
   - **Full profile / coding & doc rules / Git conventions**:
     - Call `get_persona` for kyosuke's full profile and stack.
     - Call `get_guideline` with `topic: "implementation"` or `"documentation"` (or `write-doc` prompt) for detailed coding and documentation rules.
     - Call `get_guideline` with `topic: "commit"`, `"pull-request"`, `"review"`, or `"issue"` (or their matching prompts: `commit-message`, `create-pr`, `code-review`, `create-issue`).
     - All playbook, rules, code-process, and setup docs are authored in Jiku and default to LLM-optimized `markdown` output; pass `format: "json"` (structured Jiku `SpecDocument`) or `format: "jiku"` (raw Jiku source) to `get_development_playbook`, `get_guideline`, or `get_setup_guide` when structured parsing is needed.
     - Call `search_rules` to search across all playbook, rules, code conventions, and setup guides.
     - Call `get_hook_setup` for the one-liner installer (Agy / Claude Code / Codex CLI) and generic MCP client configuration.
     - Call `get_setup_guide` for local environment setup memos (Mac, Neovim, nvm, Firebase).
