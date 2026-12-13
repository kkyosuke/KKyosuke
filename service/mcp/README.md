# mcp-kyosuke (Engineering Remote MCP Server & Hooks Installer)

開発・実務向けのリモート MCP（Model Context Protocol）サーバーです。
Cloudflare Workers 上で **Streamable HTTP（Stateless）** として動作し、**Antigravity（Agy）・Claude Code・OpenAI Codex CLI** をはじめ、**Cursor・Windsurf・Claude Desktop など任意の MCP クライアント**から開発プレイブック・標準ディレクトリ構成ブループリント・各種開発規約・ワークフロープロンプトを取得・自動適用できます。

## ワンライナーセットアップ（Agy / Claude Code / Codex 一括対応）

```bash
# 全3クライアント（Antigravity / Claude Code / Codex CLI）へ一括導入（MCP + Hooks, global）
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh

# MCP + Hooks に加えて Agent Skills（kk-*）も一括導入
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --with-skills

# MCP / Hooks を触らず Agent Skills（kk-*）のみ導入（オフライン完結・制約環境向け）
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --skills-only

# クライアント指定 / ワークスペース指定 / ドライラン / アンインストール
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target agy,claude,codex --scope global
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target claude --scope workspace --with-skills
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --dry-run --with-skills
curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --uninstall --with-skills

# npx skills / Claude Code Plugin Marketplace からの導入にも対応
npx skills add kkyosuke/KKyosuke
npx skills add https://mcp.kyosuke.dev
claude plugin marketplace add kkyosuke/KKyosuke && claude plugin install kk@kyosuke-skills
```

`MCP_AUTH_TOKEN` を設定している場合は、秘密情報を設定ファイルへ直書きせずシェル環境変数に設定します：

```bash
export KYOSUKE_MCP_TOKEN="<YOUR_MCP_AUTH_TOKEN>"
```

### クライアント別の配置先（`--scope global` 時）

| クライアント | MCP 設定 | SessionStart Hook 設定 | Agent Skills 配置先（`--with-skills` / `--skills-only`） |
| :--- | :--- | :--- | :--- |
| **Antigravity (Agy)** | `~/.gemini/config/mcp_config.json` | `~/.gemini/config/hooks.json` | `~/.gemini/config/skills/kk-*`（workspace: `./.agents/skills/kk-*`） |
| **Claude Code** | `~/.claude.json` (`type: "http"`, `${KYOSUKE_MCP_TOKEN}`) | `~/.claude/settings.json` | `~/.claude/skills/kk-*`（workspace: `./.claude/skills/kk-*`） |
| **OpenAI Codex CLI** | `~/.codex/config.toml` (`bearer_token_env_var`) | `~/.codex/hooks.json` | `~/.agents/skills/kk-*`（workspace: `./.agents/skills/kk-*`） |
| 共通 Hook スクリプト | — | `~/.kyosuke/hooks/session-start.sh`（オフラインキャッシュ対応） | — |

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

> 既存設定や他のユーザー独自スキルを壊さず kyosuke エントリのみを冪等にマージ・同期します。プレイブックやルール更新時は `tools/jiku` で再生成して `service/mcp` を再デプロイするだけで、すべての接続 AI クライアントおよび Agent Skills 配信へ反映されます。

## 提供エンドポイント・機能

### HTTP エンドポイント
- `POST /mcp`: Stateless Streamable HTTP MCP エンドポイント（`MCP_AUTH_TOKEN` で Bearer 保護可能）
- `GET /bundle`: `SessionStart` Hook 用の軽量コンテキストバンドル（`?format=json` / `?lang=ja|en` 対応、`MCP_AUTH_TOKEN` 保護）
- `GET /install.sh`: 3 クライアント対応ワンライナーインストーラー（`--with-skills` / `--skills-only` 対応、秘密情報は含まない）
- `GET /hooks/session-start.sh`: Hook スクリプト単体
- `GET/HEAD /.well-known/agent-skills/index.json` & `/.well-known/agent-skills/<name>.tar.gz`（および `/<name>/<file>`）: Agent Skills Discovery RFC v0.2.0 準拠エンドポイント（SHA-256 ダイジェスト付き決定論的 `.tar.gz` アーカイブ配信）
- `GET/HEAD /.well-known/skills/index.json` & `/.well-known/skills/<name>/<file>`: Well-Known Skills v0.1.0 互換エンドポイント
- `GET /`・`GET /health`: サーバーメタデータおよびヘルスチェック

### Agent Skills（4 スキル・日本語リファレンス同梱）
- `kk-dev-workflow`: 7 ステップ開発ワークフロー・標準ディレクトリ構成・全 5 種ブループリント・品質保証・CI/CD・実装ルール
- `kk-git-workflow`: コミット規約・Issue 作成方針・Pull Request 作成方針
- `kk-code-review`: 9 項目コードレビュー観点・`must/want/nits/Q` プレフィックス・独立 AI 差分レビュー
- `kk-write-doc`: Markdown（ルート入口）と Jiku（`.jiku` 設計書・ADR）の使い分けと執筆規約

### MCP Prompts / Tools / Resources
- **Prompts (7)**: `bootstrap-project`, `plan-feature`, `commit-message`, `create-pr`, `code-review`, `create-issue`, `write-doc`
- **Tools (7)**:
  - `get_development_playbook`: 開発プレイブック全体またはセクション別取得（`workflow` / `directory-structure` / `quality-and-testing` / `ci-cd-and-security`）
  - `get_project_blueprint`: 種別別ディレクトリ構成・層 DAG・`doc/` 構成・`AGENTS.md` テンプレート・検証チェックリスト（`fullstack-monorepo` / `nextjs-saas` / `cloudflare-workers-service` / `rust-cli` / `ts-library`）
  - `list_guidelines`, `get_guideline`, `search_rules`, `get_hook_setup`, `get_setup_guide`
- **Resources (41)**:
  - `kyosuke://playbook/{ja,en}`
  - `kyosuke://blueprints/{fullstack-monorepo,nextjs-saas,cloudflare-workers-service,rust-cli,ts-library}`（および `kyosuke://blueprints/{ja,en}/*`）
  - `kyosuke://guidelines/{ja,en}/{workflow,directory-structure,quality-and-testing,ci-cd-and-security,implementation,documentation,commit,issue,pull-request,review}`
  - `kyosuke://setup/{mac,neovim,nvm,firebase}`

> 開発プレイブック・規約・実装ルール・ドキュメント方針・セットアップメモはリポジトリルートの Jiku ファイル（`docs/**/*.jiku`・`setup/mac.jiku`・`installation/*.jiku`）を単一正本とし、`tools/jiku/` のビルド時プリレンダリングで `kyosuke.dev`・`service/mcp`・`skills/kk-*/references/*.md` と同期されています。`get_development_playbook`・`get_guideline`・`get_setup_guide` は既定で AI に読みやすい `markdown` を返し、必要に応じて `format: "json"`（Jiku `SpecDocument` JSON）や `format: "jiku"`（Jiku 原本）も取得できます。

## カスタマイズ方法

- サーバー自動参照指示: `src/data/instructions.md`
- 開発プレイブック: `../../docs/{ja,en}/playbook/{workflow,directory-structure,quality-and-testing,ci-cd-and-security}.jiku`
- プロジェクトブループリント: `../shared/blueprints.ts`
- Agent Skills 定義: `../../skills/kk-*/SKILL.md`・`../shared/skills-catalog.ts`・`../../.claude-plugin/`
- 実装ルール・ドキュメント規約: `../../docs/{ja,en}/rules/{implementation,documentation}.jiku`
- ビルド時プリレンダリング再生成: `tools/jiku/` で `bun run generate`（CI は `bun run verify` で差分ゼロを検証）

編集して再生成・再デプロイするだけで、すべての接続クライアントと Agent Skills 配信へ即時反映されます。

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
