# 開発時の入口（KKyosuke Monorepo）

作業を始める前に、以下の正本ドキュメント（Jiku）を確認し、従ってください。
各ルールの詳細はリンク先を正本とし、このファイルには重複記載しません。

- 開発の進め方・7ステップ: [docs/ja/playbook/workflow.jiku](docs/ja/playbook/workflow.jiku)
- 標準ディレクトリ構成・層 DAG: [docs/ja/playbook/directory-structure.jiku](docs/ja/playbook/directory-structure.jiku)
- 品質保証・テスト・機械強制: [docs/ja/playbook/quality-and-testing.jiku](docs/ja/playbook/quality-and-testing.jiku)
- CI/CD・セキュリティ運用: [docs/ja/playbook/ci-cd-and-security.jiku](docs/ja/playbook/ci-cd-and-security.jiku)
- 実装・ドキュメント・Git 規約一覧: [docs/ja/index.md](docs/ja/index.md)

## 最優先の制約
- `service/web`・`service/mcp`・`tools/jiku` の変更時は対応する `bun run build` / `bun test` / `bun run check:ci`（および重要ロジック変更時の `bun run test:mutation`）を通過させてから PR を開く。
- `docs/**/*.jiku`・`setup/*.jiku`・`installation/*.jiku` を更新したら `tools/jiku` で `bun run generate` と `bun run verify` を実行し、生成物ドリフトを残さない。
- 横断ドキュメントを日常の小さな変更でむやみに更新せず、未検証項目がある場合は完了報告・PR 本文へ明記する。
