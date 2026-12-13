---
name: kk-write-doc
description: >-
  kyosuke標準のドキュメント作成規約に従って、README・AGENTS.md・設計書・ADR（decision_record）・手順書を簡潔に作成・更新する。
  散文より図・表・Jiku型付きブロックを優先し、現行文書への経緯・変遷混入を禁止（ADR/PRへ分離）、
  Markdown/Jiku使い分け・.drawio.svg図表正本・結論ファースト・一次ソース明記を徹底する。
  Use when writing or updating READMEs, AGENTS.md, design docs, ADRs, or runbooks.
metadata:
  author: kyosuke
  version: "1.0"
  source: "https://github.com/kkyosuke/KKyosuke"
---

# kyosuke ドキュメント作成標準

README・`AGENTS.md`・設計書・ADR・運用手順書を、冗長化を防ぎながら一貫した構造で執筆するためのスキルです。

## 1. リファレンス確認

執筆・更新前に必ず [references/documentation.md](references/documentation.md) を読み込み、図・表変換基準・簡潔化ルール・構成テンプレート・Jiku 記法を確認してください。

## 2. フォーマットの使い分け（厳守）

対象リポジトリに別の明示規約がない限り、以下を適用します：

- **Markdown（`.md`）**: ルート `README.md`、ルート `AGENTS.md`（5〜15 行の薄い入口。詳細を直書きせず `doc/*.jiku` へのポインタに徹する）、`.github/pull_request_template.md` や `SKILL.md` 等、外部仕様で Markdown が必須のファイル
- **Jiku（`.jiku` / `@jiku-lang/jiku`）**: `doc/`（または `docs/`）配下の設計書・仕様書・ガイド・運用手順書・ADR（`[[decision_record]]`）

## 3. 簡潔化の絶対ルール（図表優先・経緯分離）

1. **図・表・型付きブロックを優先し、散文で書かない**:
   - 構成・依存関係・フロー・状態遷移・シーケンス → **図**（`[[diagram]]` / 編集要は `.drawio.svg`）
   - 比較・一覧・マッピング・設定/環境変数・条件分岐・エラー定義 → **表**（`[[table]]` / `[[compare]]`）
   - 権限 → `[[permission_matrix]]`、手順 → `[[runbook]]`、確認項目 → `[[checklist]]`
   - **二重記述禁止**: 図・表・コードブロックを見れば自明な内容を直前・直後の本文で言い直さない（補足は図表に載らない制約・例外のみ 1〜2 文）。
2. **現行文書に経緯を混ぜない（現在形のみ）**:
   - 仕様書・設計書・README・手順書は**現在の仕様と制約だけ**を書く。
   - 「以前は〜」「〜という経緯で」「改修履歴」「試行錯誤」「代替案比較」は現行文書へ書かず、**ADR（`doc/decisions/*.jiku` の `[[decision_record]]`）または PR 本文**へ分離し、参照が必要な場合は ADR へ `spec://`（Markdown は相対パス）、PR へ URL のリンク 1 行で参照する。
3. **冗長ノイズとコード自明説明の禁止**:
   - 見出し直下に結論・図・表を置き、散文は **1 段落 3 行以内・箇条書き 1 項目 1〜2 行** を上限とする。
   - 前置き（「本ドキュメントでは〜」）、つなぎ文、末尾の「まとめ」、クッション語（「適切に」「〜に注意が必要です」等）、コード/型を読めば分かる逐語説明を書かない。

## 4. 執筆後の必須チェック（削減パス＋検証）

出力・コミット前に必ず以下を順に実行する：

1. **削減パス（必須）**: 本文を見直し、(a) 図表化できる散文、(b) 図表と本文の二重記述、(c) 現行文書へ混入した経緯・変遷、(d) 前置き・まとめ・コード自明な説明を削除する。
2. **結論・実行例・一次ソース**: 冒頭 1〜2 文で目的を示し、コマンド・設定例は最小限でそのまま動く形にし、外部仕様には一次ソース URL または `spec://` 参照を添える。
3. **Jiku 機械検証**: `.jiku` を作成・更新したら、可能な環境でパース・lint・`spec://` 参照検証および生成物同期（例: `bun run generate` / `bun run verify`）を実行し、警告・差分ゼロを確認する。
