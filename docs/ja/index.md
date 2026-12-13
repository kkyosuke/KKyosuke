# ドキュメント (日本語)

本ディレクトリには、プロジェクトの開発プロセスや規約に関する日本語のドキュメント（[Jiku](https://github.com/Accel-Hack/jiku) 形式）が格納されています。

- Web 閲覧: https://kyosuke.dev/docs
- Remote Dev MCP: https://mcp.kyosuke.dev/

## 目次

### 開発プレイブック (`playbook/`)

- **[開発の進め方・AI 協働ワークフロー](playbook/workflow.jiku)** (`PB-WORKFLOW-JA`)
  - 作業隔離から設計・実装・Draft PR・独立 AI 差分レビュー（1〜3回）・Stacked PRs・Squash Merge までの標準開発プロセスと `AGENTS.md` テンプレート。
- **[標準ディレクトリ構成・レイヤー設計](playbook/directory-structure.jiku)** (`PB-STRUCTURE-JA`)
  - Full-stack Monorepo・Next.js SaaS・Workers/MCP・Rust CLI/Workspace・TS Library/DSL の標準ディレクトリ構成、依存方向 DAG、Jiku（`.jiku`）標準の `doc/` 設計。
- **[品質保証・テスト・機械強制ルール](playbook/quality-and-testing.jiku)** (`PB-QUALITY-JA`)
  - アーキテクチャ境界テスト・循環依存ゼロ・権限マトリクス・標的ミューテーションテスト・CLS 検証・カバレッジ負債管理。
- **[CI/CD・インフラ・セキュリティ運用](playbook/ci-cd-and-security.jiku)** (`PB-CICD-JA`)
  - 開発環境隔離・GitHub Actions 40桁 SHA 固定・Build/Deploy 権限分離・2重リリースゲート・forward-only DB 移行。

### 実装ルール・ドキュメント方針 (`rules/`)

- **[実装方式・実装ルール](rules/implementation.jiku)** (`RULE-IMPL-JA`)
  - 責務分離、レイヤー構成、命名規則、TypeScript/Workers標準、エラーハンドリングおよびテスト方針。
- **[ドキュメントの書き方](rules/documentation.jiku)** (`RULE-DOC-JA`)
  - 結論ファースト・一次ソース重視の記述原則、`AGENTS.md`/`README.md` は Markdown・`doc/` 配下は Jiku（`.jiku`）とする使い分けと設計書・ADR テンプレート。

### 開発プロセス・規約 (`code/`)

- **[コミット規約](code/commit.jiku)** (`CODE-COMMIT-JA`)
  - Gitのコミットメッセージのフォーマット、変更の種類（type）、およびコミットの粒度に関するガイドライン。
- **[Issue作成方針](code/issue.jiku)** (`CODE-ISSUE-JA`)
  - 課題（Issue）作成時の粒度、構成、およびバグ報告や機能追加時のテンプレート。
- **[Pull Request作成方針](code/pull-request.jiku)** (`CODE-PR-JA`)
  - プルリクエスト（PR）作成時の粒度、構成、テスト・エビデンスの記載、およびレビュー依頼時の注意点。
- **[コードレビュー観点](code/review.jiku)** (`CODE-REVIEW-JA`)
  - コードレビュー時のチェックリスト、PR記載内容の確認項目、およびレビューコメントのプレフィックス。
