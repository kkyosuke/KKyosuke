# Agent

## Prerequisites

This project requires `cloudflared` to be installed.

```bash
brew install cloudflare/cloudflare/cloudflared
```

## Homepage & Docs

`ai.kyosuke.dev` serves kyosuke's bilingual homepage and in-site guideline/setup reader alongside the GitHub PR review agent and Slack assistant:

- `/` — Bilingual (JA/EN) homepage (profile, services, repositories, Personal MCP guide, docs index)
- `/docs/:lang/:slug` — Development guidelines reader (`commit`, `issue`, `pull-request`, `review`)
- `/setup/:slug` — Environment setup memo reader (`mac`, `neovim`, `nvm`, `firebase`)

To update profile text, career history, services, or links, edit `src/data/profile.ts`.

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
