# Agent

## Prerequisites

This project requires `cloudflared` to be installed.

```bash
brew install cloudflare/cloudflare/cloudflared
```

## Homepage & Docs (`kyosuke.dev`)

`service/agent` serves kyosuke's bilingual multi-page portfolio and in-site Engineering Handbook (`kyosuke.dev`):

- `/` — Bilingual (JA/EN) top hub (profile, 6 services preview, work offerings, guidelines)
- `/about` — Bio, career timeline, skills (`skills.toml`), engineering principles, contact links
- `/products` & `/products/:slug` — Services & products catalog (`ai pal`, `ADeT X`, `Usagi`, `Tora`, `Gutara games`, `TenPla`) + OSS
- `/work` — Work With Me offerings (Development, IT Advisory, Claude Code & AI Workshops) + contact
- `/docs` — Engineering Handbook index (`/docs/:lang/:slug` guidelines and `/docs/setup/:slug` setup memos)
- Legacy 301 redirects: `/:lang/code/:slug` → `/docs/:lang/:slug`, `/setup/:slug` → `/docs/setup/:slug`

To update profile, products, or work menus, edit `src/data/profile.ts`, `src/data/products.ts`, and `src/data/work.ts`.

## Development

Start the local development server:

```bash
bun run dev
```

In a separate terminal, start the cloudflared tunnel to expose your local server to a public URL:

```bash
cloudflared tunnel run --token <token>
```

## Database Migrations

To apply database changes to the local development environment:

```bash
bunx wrangler d1 migrations apply ai_kyosuke --local
```

To apply database changes to the production (Cloudflare) environment:

```bash
bunx wrangler d1 migrations apply ai_kyosuke --remote
```
