# mcp-kyosuke (Personal Remote MCP Server)

kyosuke の個人用リモート MCP（Model Context Protocol）サーバーです。
Cloudflare Workers 上で **Streamable HTTP（Stateless）** として動作し、Claude / Cursor / Antigravity 等の任意の LLM クライアントから接続するだけで、kyosuke の開発規約・ペルソナ・好みを取り込んだカスタマイズ LLM として振る舞わせることができます。

## 仕組み（接続するだけでカスタマイズ LLM になる理由）

1. **MCP `instructions`（自動適用）**: 接続時の `initialize` 応答に `src/persona/instructions.md` が含まれ、コミュニケーション方針・エンジニアリング原則・各ツールの呼び出しルールが LLM に自動共有されます。
2. **MCP Prompts（開発規約ワークフロー）**:
   - `kyosuke-mode`: 個人カスタマイズプロファイル（`src/persona/persona.md`）をセッション全体へ適用
   - `commit-message`: `docs/{ja,en}/code/commit.md` に従うコミットメッセージ生成
   - `create-pr`: `docs/{ja,en}/code/pull-request.md` に従う PR タイトル・本文作成
   - `code-review`: `docs/{ja,en}/code/review.md` に従うコードレビュー（`must` / `want` / `nits` / `Q`）
   - `create-issue`: `docs/{ja,en}/code/issue.md` に従う Issue 作成（bug / feature）
3. **MCP Tools（LLM による自律参照）**:
   - `get_persona`: kyosuke の個人 LLM プロファイルを取得
   - `list_guidelines`: 利用可能な開発規約・環境構築メモ一覧を取得
   - `get_guideline`: 指定トピック（`commit` / `issue` / `pull-request` / `review`）と言語（`ja` / `en`）の規約本文を取得
   - `get_setup_guide`: 環境構築メモ（`mac` / `neovim` / `nvm` / `firebase`）を取得
4. **MCP Resources（直接コンテキスト添付）**:
   - `kyosuke://persona`
   - `kyosuke://guidelines/{ja,en}/{commit,issue,pull-request,review}`
   - `kyosuke://setup/{mac,neovim,nvm,firebase}`

> 開発規約ドキュメントはリポジトリルートの `docs/`・`setup/`・`installation/` を直接参照（Single Source of Truth）しているため、ドキュメント更新がそのまま MCP 応答へ反映されます。

## カスタマイズ方法

`src/persona/persona.md` と `src/persona/instructions.md` を編集して再デプロイするだけで、すべての接続クライアントの LLM 挙動を更新できます。

## ローカル開発

```bash
bun install
bun run dev
# または Cloudflare Workers 互換ランタイムで起動
bun run dev:wrangler
```

テスト・型チェック・Lint:

```bash
bun test
bun run build
bun run check
```

## デプロイ（Cloudflare Workers）

個人用 MCP として保護するため、本番環境では `MCP_AUTH_TOKEN` を設定してください（未設定の場合は認証なしで動作します）。

```bash
# 個人用 Bearer トークンを登録（例: openssl rand -hex 32 で生成）
bunx wrangler secret put MCP_AUTH_TOKEN
```

### GitHub Actions による自動デプロイ

`main` ブランチへの push（または Actions の `workflow_dispatch`）で `.github/workflows/mcp-ci.yml` がテスト通過後に自動デプロイします。
事前にリポジトリの **Settings → Environments → `homepage`** に以下を登録してください。

- `CLOUDFLARE_API_TOKEN`（Environment secrets：Workers デプロイ用 API トークン）
- `CLOUDFLARE_ACCOUNT_ID`（Environment secrets または variables：Cloudflare アカウント ID）
- `MCP_AUTH_TOKEN`（任意・Environment secrets：設定するとデプロイ時に Worker へ自動同期されます）

### 手動デプロイ

```bash
bun run deploy:prod
```

初回デプロイ後、Cloudflare Dashboard でカスタムドメイン `mcp.kyosuke.dev` を Worker (`mcp-kyosuke`) に割り当ててください。

## クライアント接続設定例

### Claude Code

```bash
claude mcp add --transport http kyosuke https://mcp.kyosuke.dev/mcp \
  --header "Authorization: Bearer <YOUR_MCP_AUTH_TOKEN>"
```

### Cursor / 汎用 Streamable HTTP クライアント (`mcp.json`)

```json
{
  "mcpServers": {
    "kyosuke": {
      "url": "https://mcp.kyosuke.dev/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_MCP_AUTH_TOKEN>"
      }
    }
  }
}
```
