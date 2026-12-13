# Hi!

This is kyosuke's personal monorepo — homepage, Jiku-authored engineering playbook & guidelines, engineering remote MCP server, and Agent Skills (`kk-*`).

- [Homepage & Documents](https://kyosuke.dev/) (`service/web`, Cloudflare Workers — pre-rendered with `@jiku-lang/jiku`)
- [Engineering Remote MCP](https://mcp.kyosuke.dev/) (`service/mcp`, Cloudflare Workers — serves Markdown / JSON / Jiku)
- Agent Skills (`skills/kk-*` & `.claude-plugin/`): `kk-dev-workflow`, `kk-git-workflow`, `kk-code-review`, `kk-write-doc` — synced from Jiku & Blueprints SSoT and served via `/.well-known/agent-skills/index.json` on both `kyosuke.dev` and `mcp.kyosuke.dev`
- Jiku single source of truth: `docs/**/*.jiku`, `setup/mac.jiku`, `installation/*.jiku`, `service/shared/blueprints.ts`
- Build & validation toolchain: `tools/jiku/` (`bun run generate` / `bun run verify`)

## Quick Install (Agent Skills)

```bash
# Cross-agent CLI (Antigravity / Claude Code / Codex / Cursor / etc.)
npx skills add kkyosuke/KKyosuke
# or via Well-Known discovery
npx skills add https://kyosuke.dev

# One-liner installer (Skills only, or MCP + Hooks + Skills)
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --skills-only
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --with-skills

# Claude Code plugin marketplace
claude plugin marketplace add kkyosuke/KKyosuke
claude plugin install kk@kyosuke-skills
```
