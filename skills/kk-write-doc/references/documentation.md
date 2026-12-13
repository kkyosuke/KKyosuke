# ドキュメントの書き方

> Spec Key: `RULE-DOC-JA` | 文書ステータス: 現行

README・設計書・ADR（Architecture Decision Record）・運用手順書を書く際のガイドライン。

## 1. 基本原則

1. **結論・目的を最初に書く（結論ファースト）**:
   - 冒頭の 2〜3 行で「このドキュメントは何のためのものか」「読むと何ができるか」が分かるようにする。
2. **Single Source of Truth（単一ソース）を守る**:
   - 同じ仕様や手順を複数箇所にコピペせず、正本を 1 箇所に置いてリンクで参照する。
   - コードの変更と同時にドキュメントも更新し、実装と乖離させない。
3. **一次ソースを明記する**:
   - 外部仕様・フレームワークの制約・設定スキーマに言及する場合は、公式ドキュメントや仕様書の URL を添える。
4. **そのまま動かせる具体例を書く**:
   - コマンドや設定例は省略しすぎず、プレースホルダ（例: `<YOUR_TOKEN>`）を明示してコピー＆ペーストで試せる形にする。

## 2. Markdown と Jiku（.jiku）の使い分け

*新規プロジェクトではルート入口を Markdown、doc/ 配下の構造化ドキュメントを Jiku（@jiku-lang/jiku）で統一する。*

| 対象 | 標準形式 | 理由・検証方法 |
| --- | --- | --- |
| ルート `README.md`・`AGENTS.md`（`.agents/workflow.md` 含む） | **Markdown (`.md`)** | GitHub のトップ表示および各 AI エージェントのネイティブ読込に最適。`AGENTS.md` は `doc/*.jiku` への薄いポインタに徹する。 |
| `doc/`・`document/`・`docs/` 配下の設計書・規約・仕様・ADR・ランブック | **Jiku (`.jiku`)** | `[[diagram]]`・`[[decision_record]]`・`[[permission_matrix]]`・`[[runbook]]`・型安全な `spec://` 相互参照を `@jiku-lang/jiku` で CI 検証できる。 |

## 3. ドキュメント種別ごとの構成テンプレート

```jiku
[[code_tabs #templates]] "ドキュメント種別ごとの構成テンプレート"
display.menu_group = "テンプレート"

[tab] "1. サービス / プロジェクト README (Markdown)"
language = markdown
caption = "概要からローカル起動・環境変数・デプロイまでを最短で把握できる構成。"
code = """markdown
# <サービス名>

- **概要**: 何をするサービスか（1〜3行）
- **アーキテクチャ / 仕組み**: 主要なエンドポイント・機能・依存サービス
- **ローカル開発**: 依存インストール・起動・テスト・Lint コマンド
- **環境変数 / シークレット**: 必須・任意の変数名と設定方法（実値は書かない）
- **デプロイ / 運用手順**: 本番反映コマンドと事前・事後確認
"""

[tab] "2. 設計書・実装方針ドキュメント (Jiku)"
language = jiku
caption = "背景・非ゴール・構成図・移行/ロールバックを Jiku (.jiku) で構造化する標準テンプレート。"
code = """"jiku
[spec DESIGN-001] "<機能・設計タイトル>"
version = 1
doc_status = active
description = "結論・目的を 1〜2 文で明記する。"
lang = "ja"

[[markdown #context]] "背景・ゴール / 非ゴール"
display.menu_group = "概要"
body = """markdown
- **背景・課題**: なぜこの設計が必要か
- **ゴール**: 今回達成すること
- **非ゴール**: あえて今回やらないこと
"""

[[diagram #data-flow]] "構成・データフロー"
display.menu_group = "設計"
description = "主要な境界とデータフローを示す。"
source = """mermaid
flowchart LR
  client[Client] --> api[API]
  api --> db[Database]
"""

[[markdown #rollout]] "影響範囲・移行 / ロールバック"
display.menu_group = "運用"
body = """markdown
- **影響範囲**: 既存機能・互換性への影響
- **ロールバック手順**: 安全に戻す方法
"""

[[links #related]] "関連ドキュメント"
display.menu_group = "参照"

[link] "ドキュメント一覧" { href = &DOC-INDEX }
""""

[tab] "3. ADR / 意思決定記録 (Jiku decision_record)"
language = jiku
caption = "大きな技術選定や構造判断は doc/decisions/*.jiku に decision_record ブロックで記録する。"
code = """jiku
[spec ADR-001] "ADR-001: <決定事項のタイトル>"
version = 1
doc_status = active
description = "意思決定の要約と採用理由。"
lang = "ja"

[[decision_record #decision]] "<決定事項のタイトル>"
display.menu_group = "意思決定"
status = accepted
date = "2026-01-01"
context = "どのような課題・制約があったか"
decision = "何を採用したか"
consequences = ["得られるメリット", "受け入れる制約・見直し条件"]

[alternative] "検討した代替案 A"
pros = "長所"
cons = "短所"
reason = "不採用とした理由"

[[links #related]] "関連ドキュメント"
display.menu_group = "参照"

[link] "ドキュメント一覧" { href = &DOC-INDEX }
"""
```

## 4. 文体・記法・図表ルール

- **見出し階層**: 1 ファイルにつき `#`（H1）は 1 つだけにし、`##` → `###` と順番に使う（Jiku 文書では `[[block]]` 構造と `display.menu_group` で一貫性を保つ）。
- **Jiku ブロックの使い分け**: 比較は `table` / `compare`、手順は `runbook`、確認項目は `checklist`、権限は `permission_matrix`、意思決定は `decision_record`、参照は `links`（`spec://`）を使う。
- **図表の正本**: 構成図・ER 図・画面遷移図など編集が必要な図は、編集データ内包の一体型 `.drawio.svg` を唯一正本とする。テキスト中心の処理フローでは Jiku `[[diagram]]`（Mermaid）または ASCII 図を使い分ける。
- **記載＝実装済み**: 現行仕様書には未実装構想や進捗絵文字を混ぜず、計画・設計履歴は `planning/` や `decisions/` / `proposals/` へ分離する。
- **識別子の装飾**: ファイルパス・コマンド・関数名・環境変数名はバッククォート（`` ` ``）で囲む。
- **機密情報の禁止**: トークン・API キー・パスワード・個人固有の内部 URL は一切記載しない。

## 5. 関連ドキュメント

- [開発の進め方・AI 協働ワークフロー（開発の進め方・AI 協働ワークフロー）](spec://PB-WORKFLOW-JA)
- [標準ディレクトリ構成・レイヤー設計（標準ディレクトリ構成・レイヤー設計）](spec://PB-STRUCTURE-JA)
- [実装方式・実装ルール（実装方式・実装ルール）](spec://RULE-IMPL-JA)
- [Issue作成方針（Issue作成方針）](spec://CODE-ISSUE-JA)
- [Pull Request作成方針（Pull Request作成方針）](spec://CODE-PR-JA)
