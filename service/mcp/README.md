# mcp-kyosuke (Personal Remote MCP Server & Hooks Installer)

kyosuke の個人用リモート MCP（Model Context Protocol）サーバーです。
Cloudflare Workers 上で **Streamable HTTP（Stateless）** として動作し、**Antigravity（Agy）・Claude Code・OpenAI Codex CLI** のいずれからもワンライナー 1 発で MCP 接続＋`SessionStart` Hook を導入し、kyosuke の開発規約・実装ルール・ドキュメント方針を取り込んだカスタマイズ LLM として振る舞わせることができます。

## ワンライナーセットアップ（Agy / Claude Code / Codex 一括対応）

```bash
# 全3クライアント（Antigravity / Claude Code / Codex CLI）へ一括導入（global）
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh

# クライアント指定 / ワークスペース指定 / ドライラン / アンインストール
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target agy,claude,codex --scope global
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target claude --scope workspace
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --dry-run
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --uninstall
```

`MCP_AUTH_TOKEN` を設定している場合は、秘密情報を設定ファイルへ直書きせずシェル環境変数に設定します：

```bash
export KYOSUKE_MCP_TOKEN="<YOUR_MCP_AUTH_TOKEN>"
```

### クライアント別の配置先（`--scope global` 時）

| クライアント | MCP 設定 | SessionStart Hook 設定 |
| :--- | :--- | :--- |
| **Antigravity (Agy)** | `~/.gemini/config/mcp_config.json` | `~/.gemini/config/hooks.json` |
| **Claude Code** | `~/.claude.json` (`type: "http"`, `${KYOSUKE_MCP_TOKEN}`) | `~/.claude/settings.json` |
| **OpenAI Codex CLI** | `~/.codex/config.toml` (`bearer_token_env_var`) | `~/.codex/hooks.json` |
| 共通 Hook スクリプト | — | `~/.kyosuke/hooks/session-start.sh`（オフラインキャッシュ対応） |

> 既存設定を壊さず kyosuke エントリのみを冪等にマージします。ルール更新時は `service/mcp` を再デプロイするだけで次回セッションから自動反映されます。

## 提供エンドポイント・機能

### HTTP エンドポイント
- `POST /mcp`: Stateless Streamable HTTP MCP エンドポイント（`MCP_AUTH_TOKEN` で Bearer 保護可能）
- `GET /bundle`: `SessionStart` Hook 用の軽量コンテキストバンドル（`?format=json` / `?lang=ja|en` 対応、`MCP_AUTH_TOKEN` 保護）
- `GET /install.sh`: 3 クライアント対応ワンライナーインストーラー（秘密情報は含まない）
- `GET /hooks/session-start.sh`: Hook スクリプト単体
- `GET /`・`GET /health`: サーバーメタデータおよびヘルスチェック

### MCP Prompts / Tools / Resources
- **Prompts (6)**: `kyosuke-mode`, `commit-message`, `create-pr`, `code-review`, `create-issue`, `write-doc`
- **Tools (6)**: `get_persona`, `list_guidelines`, `get_guideline`, `search_rules`, `get_hook_setup`, `get_setup_guide`
- **Resources (17)**:
  - `kyosuke://persona`
  - `kyosuke://guidelines/{ja,en}/{commit,issue,pull-request,review,implementation,documentation}`
  - `kyosuke://setup/{mac,neovim,nvm,firebase}`

> 規約・実装ルール・ドキュメント方針はリポジトリルートの `docs/`・`setup/`・`installation/` を直接参照（Single Source of Truth）しています。

## カスタマイズ方法

- ペルソナ・基本方針: `src/persona/persona.md`, `src/persona/instructions.md`
- 実装ルール・ドキュメント規約: `../../docs/ja/rules/implementation.md`, `../../docs/ja/rules/documentation.md`

編集して再デプロイするだけで、すべての接続クライアントの LLM 挙動に即時反映されます。

## ローカル開発・テスト

```bash
bun install
bun test
bun run build
bun run check
bun run dev
```

## デプロイ（Cloudflare Workers）

```bash
# 個人用 Bearer トークンを登録（例: openssl rand -hex 32）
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
