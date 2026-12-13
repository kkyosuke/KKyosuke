---
name: kk-write-doc
description: >-
  kyosuke標準のドキュメント作成規約に従って、README・AGENTS.md・設計書・ADR（decision_record）・手順書を作成・更新する。
  Markdown（ルート入口）とJiku（.jiku構造化ドキュメント）の使い分け、.drawio.svg図表正本、
  結論ファースト・一次ソース明記を徹底する。
  Use when writing or updating READMEs, AGENTS.md, design docs, ADRs, or runbooks.
metadata:
  author: kyosuke
  version: "1.0"
  source: "https://github.com/kkyosuke/KKyosuke"
---

# kyosuke ドキュメント作成標準

README・`AGENTS.md`・設計書・ADR・運用手順書を一貫した形式・構造で執筆するためのスキルです。

## 1. リファレンス確認

執筆・更新前に必ず [references/documentation.md](references/documentation.md) を読み込み、種別ごとの構成テンプレート・Jiku 記法・文体ルールを確認してください。

## 2. フォーマットの使い分け（厳守）

対象リポジトリに別の明示規約がない限り、以下の切り分けを適用します：

- **Markdown（`.md`）を使う対象**:
  - ルート `README.md`（GitHub トップ表示用の概要・最短クイックスタート）
  - ルート `AGENTS.md`（5〜15 行の薄い入口。詳細を直書きせず `doc/*.jiku` へのポインタに徹する）
  - `.github/pull_request_template.md` や Agent Skills の `SKILL.md` 等、外部仕様で Markdown が必須のファイル
- **Jiku（`.jiku` / `@jiku-lang/jiku`）を使う対象**:
  - `doc/`（または `docs/`）配下の設計書・仕様書・ガイド・運用手順書
  - ADR（`[[decision_record]]` ブロックで背景・決定・トレードオフ・影響を記録）

## 3. 執筆・更新の必須チェック

1. **結論・目的ファースト**: 冒頭で「この文書が何を決める／説明するのか」と読者の次アクションを明示する。
2. **そのまま動く具体例**: コマンド・設定・コード例は省略しすぎず、実際に検証できる形で記載する。
3. **一次ソースの明記**: 外部仕様・依存ツール・参照実装は一次ソース URL または `spec://` 参照で裏付ける。
4. **図表の正本ルール**: 構成図・フロー図を画像化する場合の正本は `.drawio.svg` とし、Jiku 文書内では対応するビルトイン図表または参照リンクを使う。
5. **Jiku 機械検証**: `.jiku` を作成・更新したら、可能な環境では必ずパース・lint・`spec://` 参照検証および生成物同期（例: `bun run generate` / `bun run verify`）を実行し、警告・差分ゼロを確認する。
