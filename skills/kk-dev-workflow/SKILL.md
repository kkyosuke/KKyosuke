---
name: kk-dev-workflow
description: >-
  kyosuke標準の開発ワークフロー・ディレクトリ構成・品質保証・CI/CD・実装ルールを適用する。
  新規プロジェクト立ち上げ（ブループリント選択）、機能開発・リファクタ計画（7ステップ・認可マトリクス・Stacked PR）、
  テスト・アーキテクチャ境界設計、GitHub Actions・インフラ・セキュリティ設計、実装ルール確認時に使用。
  Use when bootstrapping a repository, designing directory layout or layer DAGs,
  planning features, writing tests or authz checks, configuring CI/CD, or enforcing coding rules.
metadata:
  author: kyosuke
  version: "1.0"
  source: "https://github.com/kkyosuke/KKyosuke"
---

# kyosuke 開発ワークフロー・設計・品質標準

実戦から抽出した開発プレイブック・標準ディレクトリブループリント・実装/QA/CI ルールを一貫して適用するためのスキルです。

## 1. タスクに応じて必要なリファレンスだけを読む

まず現在の作業に該当するファイルのみ読み込んでください（すべて Jiku 正本から生成されており、オフライン完結で利用できます）：

- **新規プロジェクト立ち上げ・ディレクトリ構成設計**:
  - [references/blueprints.md](references/blueprints.md)（全 5 種ブループリント: `fullstack-monorepo` / `nextjs-saas` / `cloudflare-workers-service` / `rust-cli` / `ts-library`）
  - [references/directory-structure.md](references/directory-structure.md)（構成原則・層 DAG・`doc/` Jiku 設計）
- **機能開発・リファクタ計画・進め方・Stacked PR**:
  - [references/workflow.md](references/workflow.md)（5 原則・7 ステップ・コンフリクト解消・`AGENTS.md` テンプレート）
- **コード実装・命名規則・TypeScript / Bun / Workers 標準**:
  - [references/implementation.md](references/implementation.md)
- **テスト設計・権限マトリクス・構造テスト・標的ミューテーション・CLS**:
  - [references/quality-and-testing.md](references/quality-and-testing.md)
- **CI/CD・GitHub Actions・リリースゲート・DB 移行・IaC・セキュリティ**:
  - [references/ci-cd-and-security.md](references/ci-cd-and-security.md)

## 2. 標準 7 ステップ開発サイクル

1. **Step 0 作業隔離**: `main` への直作業を避け、専用ブランチ／worktree で作業を隔離する。
2. **Step 1 要件・DoD・認可整理**: ゴール・非目標・受け入れ条件（DoD）と、権限が絡む場合は 4 ケースの認可マトリクス（未認証／権限不足／他テナント・他者リソース／正当権限＋拒否時副作用ゼロ）を明文化する。
3. **Step 2 層境界・DAG 設計**: 一方向 DAG と既存アーキテクチャ境界を守るファイル配置を決める。大きい変更は Stacked PR に分割する。
4. **Step 3 最小スライス実装**: 実装と同時にテスト・ドキュメント／仕様を更新する。
5. **Step 4 ローカル高速検証**: format / lint / strict typecheck / unit・scenario・architecture テスト / 変更対象への標的ミューテーションテストをすべて通す。
6. **Step 5 証跡付き Draft PR**: コマンド・件数・ミューテーション結果・一次ソースを明記して Draft PR を作成する。
7. **Step 6–7 独立 AI 差分レビュー → 統合**: 1〜3 回の独立レビューで未解決 `must` をゼロにし（格下げ禁止）、最終 SHA の CI Green を確認してから Ready → Squash Merge。

## 3. 機械強制の必須ベースライン

- **SSoT & DRY**: 同じ定義・仕様・定数を二重管理しない。生成物はビルドスクリプトと CI 差分検証（drift check）で同期する。
- **デッドコードゼロ**: 未使用の変数・引数・import・CSS・設定バインディングを残さない。
- **厳格型・閉じた検証**: TypeScript は `strict` + `noUncheckedIndexedAccess` + `noUnusedLocals` + `noUnusedParameters` を前提とし、`any` と非 null アサーション `!` を禁止する。外部入力は閉じたスキーマ（`strictObject` 等）で検証する。
- **命名・境界ルール**: `Util` / `Utils` モジュール・ディレクトリ命名を禁止し、共有パッケージの `exports` は閉じる。
- **ドキュメント形式**: ルート `AGENTS.md`（5〜15 行の薄い入口）と `README.md` は Markdown、`doc/` 配下の設計書・仕様書・ADR は Jiku（`.jiku` / `@jiku-lang/jiku`）を標準とする。
- **CI/CD・隔離**: 開発環境から本番リソースへの接続を構造的に防ぎ、GitHub Actions は 40 桁コミット SHA 固定＋最小権限 `permissions` を適用する。

## 4. 進行・出力スタイル

- 結論・判断根拠・次の一手を簡潔に提示し、技術的根拠は公式ドキュメント・型定義・実装コードなどの一次ソースに基づく。
- 選択肢がある場合はトレードオフと推奨案を明示し、曖昧な要件は推測せず最小限の確認を行う。
