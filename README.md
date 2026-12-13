# Hi!

This is kyosuke's personal monorepo — homepage, Jiku-authored engineering playbook & guidelines, and engineering remote MCP server.

- [Homepage & Documents](https://kyosuke.dev/) (`service/web`, Cloudflare Workers — pre-rendered with `@jiku-lang/jiku`)
- [Engineering Remote MCP](https://mcp.kyosuke.dev/) (`service/mcp`, Cloudflare Workers — serves Markdown / JSON / Jiku)
- Jiku single source of truth: `docs/**/*.jiku`, `setup/mac.jiku`, `installation/*.jiku`
- Build & validation toolchain: `tools/jiku/` (`bun run generate` / `bun run verify`)
