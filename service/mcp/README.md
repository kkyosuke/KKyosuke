# mcp-kyosuke (Personal Remote MCP Server & Hooks Installer)

kyosuke の個人用リモート MCP（Model Context Protocol）サーバーです。
Cloudflare Workers 上で **Streamable HTTP（Stateless）** として動作し、**Antigravity（Agy）・Claude Code・OpenAI Codex CLI** をはじめ、**Cursor・Windsurf・Claude Desktop など任意の MCP クライアント**から kyosuke の開発プレイブック・標準ディレクトリ構成ブループリント・各種開発規約を取得・自動適用できます。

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

### その他の MCP クライアント（Cursor / Windsurf / Claude Desktop 等）

任意の Streamable HTTP 対応クライアントへ以下を登録するだけで、`initialize` 時の `instructions` と各種ツール・プロンプト・リソースがそのまま利用できます。

```json
{
  "mcpServers": {
    "kyosuke": {
      "url": "https://mcp.kyosuke.dev/mcp",
      "headers": {
        "Authorization": "Bearer ${KYOSUKE_MCP_TOKEN}"
      }
    }
  }
}
```

> 既存設定を壊さず kyosuke エントリのみを冪等にマージします。プレイブックやルール更新時は `service/mcp` を再デプロイするだけで、すべての接続 AI クライアントの次回セッションから自動反映されます。

## 提供エンドポイント・機能

### HTTP エンドポイント
- `POST /mcp`: Stateless Streamable HTTP MCP エンドポイント（`MCP_AUTH_TOKEN` で Bearer 保護可能）
- `GET /bundle`: `SessionStart` Hook 用の軽量コンテキストバンドル（`?format=json` / `?lang=ja|en` 対応、`MCP_AUTH_TOKEN` 保護）
- `GET /install.sh`: 3 クライアント対応ワンライナーインストーラー（秘密情報は含まない）
- `GET /hooks/session-start.sh`: Hook スクリプト単体
- `GET /`・`GET /health`: サーバーメタデータおよびヘルスチェック

### MCP Prompts / Tools / Resources
- **Prompts (8)**: `kyosuke-mode`, `bootstrap-project`, `plan-feature`, `commit-message`, `create-pr`, `code-review`, `create-issue`, `write-doc`
- **Tools (8)**:
  - `get_persona`: ペルソナ・エンジニアリング DNA・技術スタック
  - `get_development_playbook`: 開発プレイブック全体またはセクション別取得（`workflow` / `directory-structure` / `quality-and-testing` / `ci-cd-and-security`）
  - `get_project_blueprint`: 種別別ディレクトリ構成・層 DAG・`doc/` 構成・`AGENTS.md` テンプレート・検証チェックリスト（`fullstack-monorepo` / `nextjs-saas` / `cloudflare-workers-service` / `rust-cli` / `ts-library`）
  - `list_guidelines`, `get_guideline`, `search_rules`, `get_hook_setup`, `get_setup_guide`
- **Resources (42)**:
  - `kyosuke://persona`
  - `kyosuke://playbook/{ja,en}`
  - `kyosuke://blueprints/{fullstack-monorepo,nextjs-saas,cloudflare-workers-service,rust-cli,ts-library}`（および `kyosuke://blueprints/{ja,en}/*`）
  - `kyosuke://guidelines/{ja,en}/{workflow,directory-structure,quality-and-testing,ci-cd-and-security,implementation,documentation,commit,issue,pull-request,review}`
  - `kyosuke://setup/{mac,neovim,nvm,firebase}`

> 開発プレイブック・規約・実装ルール・ドキュメント方針・セットアップメモはリポジトリルートの Jiku ファイル（`docs/**/*.jiku`・`setup/mac.jiku`・`installation/*.jiku`）を単一正本とし、`tools/jiku/` のビルド時プリレンダリングで `kyosuke.dev` と同期されています。`get_development_playbook`・`get_guideline`・`get_setup_guide` は既定で AI に読みやすい `markdown` を返し、必要に応じて `format: "json"`（Jiku `SpecDocument` JSON）や `format: "jiku"`（Jiku 原本）も取得できます。

## カスタマイズ方法

- ペルソナ・自動参照指示: `src/persona/persona.md`, `src/persona/instructions.md`
- 開発プレイブック: `../../docs/{ja,en}/playbook/{workflow,directory-structure,quality-and-testing,ci-cd-and-security}.jiku`
- プロジェクトブループリント: `src/data/blueprints.ts`
- 実装ルール・ドキュメント規約: `../../docs/{ja,en}/rules/{implementation,documentation}.jiku`
- ビルド時プリレンダリング再生成: `tools/jiku/` で `bun run generate`（CI は `bun run verify` で差分ゼロを検証）

編集して再生成・再デプロイするだけで、すべての接続クライアントの LLM 挙動に即時反映されます。

## ローカル開発・テスト

```bash
bun install
bun test                   # 全テスト（shared / unit / architecture / scenario / e2e）
bun run test:unit          # ユニットテスト
bun run test:architecture  # 単方向レイヤー依存・循環ゼロ・関数長チェック
bun run test:scenario      # MCP プロトコル・認証・全ツール/プロンプト シナリオテスト
bun run test:e2e           # 実HTTP・インストーラ・Hook・オフライン・アンインストール E2E
bun run test:mutation      # TypeScript AST ミューテーションテスト
bun run build              # 型チェック（tsc --noEmit）
bun run check              # Biome フォーマット & Lint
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
