# ドキュメントの書き方

> Spec Key: `RULE-DOC-JA` | 文書ステータス: 現行

README・設計書・ADR（Architecture Decision Record）・運用手順書を簡潔かつ保守可能に書くためのガイドライン。図・表優先と現行文書からの経緯分離を標準とする。

## 1. 基本原則

1. **結論・目的ファースト**: 冒頭 1〜2 文で「この文書が何を決める／説明するか」を示し、前置き・つなぎ文・末尾「まとめ」は書かない。
2. **図・表・型付きブロック優先**: 下表に該当する内容は散文で書かず、図表の内容を本文で言い直さない。
3. **現行文書は現在形のみ（経緯分離）**: 仕様書・設計書・README・手順書は現在の仕様と制約だけを書く。過去の経緯・変遷・代替案比較は ADR（`[[decision_record]]`）または PR 本文へ分離し、必要時は ADR へ `spec://`（Markdown は相対パス）、PR へ URL で 1 行参照する。
4. **SSoT とコード非重複**: 仕様を複製せずリンクで参照し、コード変更と同時に更新する。コード・型・スキーマを読めば自明な逐語説明は書かない。
5. **一次ソース明記と最小実行例**: 外部仕様には公式 URL を添え、コマンド・設定例はプレースホルダ（例: `<YOUR_TOKEN>`）を明示して最小限で動く形にする。

## 2. 図・表・ブロック変換と経緯の分離先

*以下に該当する内容は散文で書かず、指定の図・表・ブロックまたは分離先へ配置する。*

| 書きたい内容 | 標準表現（散文禁止） | 補足・分離ルール |
| --- | --- | --- |
| 構成・依存関係・データフロー・状態遷移・シーケンス | **図**（Jiku `[[diagram]]` / 編集要は `.drawio.svg`） | キャプション 1〜2 文。図の矢印を文章でなぞらない |
| 比較・一覧・マッピング・設定/環境変数・条件分岐・エラー定義 | **表**（`[[table]]` / `[[compare]]`） | 表に載らない例外・制約のみ 1〜2 文 |
| 権限・認可ルール | **`[[permission_matrix]]`** | 例外条件は `condition` に 1 文で記載 |
| 作業手順・障害対応 | **`[[runbook]]`** | コマンドと確認条件のみ。背景解説を挟まない |
| 確認ゲート・チェック観点 | **`[[checklist]]`** | 1 項目 1〜2 行で判定可能な条件にする |
| 意思決定・技術選定・過去の経緯・代替案比較 | **ADR（`[[decision_record]]`）**または **PR 本文** | 現行文書へ混在させず、ADR は `spec://`（Markdown は相対パス）・PR は URL で 1 行参照 |

## 3. 簡潔化ルール（推奨 / 禁止）

```jiku
[[compare #conciseness-rules]] "簡潔化ルール（推奨 / 禁止）"
display.menu_group = "原則"
mode = do_dont

[left] "推奨（Do）"
body = """markdown
- 見出し直下に結論・図・表を置き、1 段落 3 行以内・箇条書き 1 項目 1〜2 行に収める。
- 現行文書は現在の仕様・制約だけを現在形で記述し、過去の変遷や判断理由は ADR / PR へ分離する。
- 条件・制約は「条件＋結果」で言い切る（例: `トークン未設定時は 401 を返す`）。
- 執筆後に必ず下の削減チェックを通し、冗長箇所を削除する。
"""

[right] "禁止（Don't）"
body = """markdown
- 図や表で簡潔に示せる構成・比較・一覧・条件分岐を長文テキストで書き連ねない。
- 図・表・コードブロックの内容を直前・直後の本文で言い直さない（二重記述禁止）。
- 現行文書に「以前は〜」「〜という経緯で」「改修履歴」「試行錯誤」を混ぜない。
- 前置き（「本ドキュメントでは〜」）、つなぎ文、末尾の「まとめ」、クッション語（「適切に」「〜に注意が必要です」等）を書かない。
- コード・型定義・スキーマを見れば分かる引数・処理の逐語訳を散文で複製しない。
"""
```

## 4. Markdown と Jiku（.jiku）の使い分け

*新規プロジェクトではルート入口を Markdown、doc/ 配下の構造化ドキュメントを Jiku（@jiku-lang/jiku）で統一する。*

| 対象 | 標準形式 | 理由・検証方法 |
| --- | --- | --- |
| ルート `README.md`・`AGENTS.md`（`.agents/workflow.md` 含む） | **Markdown (`.md`)** | GitHub のトップ表示および各 AI エージェントのネイティブ読込に最適。`AGENTS.md` は `doc/*.jiku` への薄いポインタに徹する。 |
| `doc/`・`document/`・`docs/` 配下の設計書・規約・仕様・ADR・ランブック | **Jiku (`.jiku`)** | `[[diagram]]`・`[[decision_record]]`・`[[permission_matrix]]`・`[[runbook]]`・型安全な `spec://` 相互参照を `@jiku-lang/jiku` で CI 検証できる。 |

## 5. ドキュメント種別ごとの構成テンプレート

```jiku
[[code_tabs #templates]] "ドキュメント種別ごとの構成テンプレート"
display.menu_group = "テンプレート"

[tab] "1. サービス / プロジェクト README (Markdown)"
language = markdown
caption = "概要からローカル起動・環境変数・デプロイまでを最短で把握できる構成（各項目 1〜3 行・コマンドと表中心）。"
code = """markdown
# <サービス名>

- **概要**: 何をするサービスか（1〜2 行・現在形）
- **構成**: 主要エンドポイント・依存サービス（図または表で簡潔に示す）
- **ローカル開発**: インストール・起動・テスト・Lint の実行コマンド
- **環境変数 / シークレット**: 表（変数名 / 必須 / 用途。実値は書かない）
- **デプロイ / 運用**: 本番反映コマンドと確認項目
"""

[tab] "2. 設計書・仕様ドキュメント (Jiku)"
language = jiku
caption = "現行仕様・境界・構成図・運用を表と図中心で記述するテンプレート。経緯や代替案比較は ADR へ分離してリンク参照する。"
code = """"jiku
[spec DESIGN-001] "<機能・設計タイトル>"
version = 1
doc_status = active
description = "現行の責務・結論を 1〜2 文で明記する。"
lang = "ja"

[[markdown #scope]] "ゴール / 非ゴール"
display.menu_group = "概要"
body = """markdown
- **ゴール**: この設計が保証する現行仕様
- **非ゴール**: あえて対象外とする範囲
"""

[[diagram #data-flow]] "構成・データフロー"
display.menu_group = "設計"
description = "主要な境界とデータフローを示す。"
source = """mermaid
flowchart LR
  client[Client] --> api[API]
  api --> db[Database]
"""

[[table #constraints]] "主要コンポーネントと制約"
display.menu_group = "設計"
| "コンポーネント" | "責務" | "制約・境界条件" |
| --- | --- | --- |
| "`api`" | "入力検証・認可・永続化調停" | "余剰キーは 400 で拒否" |
| "`db`" | "状態永続化" | "forward-only 移行のみ許可" |

[[markdown #rollout]] "影響範囲・ロールバック"
display.menu_group = "運用"
body = """markdown
- **影響範囲**: 既存機能・互換性への影響
- **ロールバック手順**: 安全に戻す最小手順
"""

[[links #related]] "関連ドキュメント"
display.menu_group = "参照"

[link] "ドキュメント一覧" { href = &DOC-INDEX }
[link] "判断の経緯・代替案（ADR-001）" { href = &ADR-001 }
""""

[tab] "3. ADR / 意思決定記録 (Jiku decision_record)"
language = jiku
caption = "経緯・判断理由・代替案比較は現行仕様書へ書かず、doc/decisions/*.jiku の decision_record ブロックへ分離する。"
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
context = "判断の前提となった課題・制約（時系列ログや試行錯誤は書かない）"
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

## 6. 記法・図表正本・機密情報

- **見出し階層**: Markdown は 1 ファイルにつき `#`（H1）を 1 つとし `##` → `###` と順に使う。Jiku は `[[block]]` と `display.menu_group` で揃える。
- **図表の正本**: 編集が必要な構成図・ER 図・画面遷移図は一体型 `.drawio.svg` を唯一正本とし、簡易フローは Jiku `[[diagram]]`（Mermaid）または ASCII 図を使う。
- **未実装の分離**: 現行仕様書に未実装構想や進捗絵文字を混ぜず、`planning/` へ分離する。
- **識別子・機密情報**: パス・コマンド・関数名・環境変数名はバッククォート（`` ` ``）で囲み、トークン・API キー・パスワード・個人固有の内部 URL は記載しない。

## 7. 執筆後の削減チェック（必須）

```jiku
[[checklist #compression-check]] "執筆後の削減チェック（必須）"
display.menu_group = "記法"
kind = verify

[item #strip-diagrammable-prose] "図・表・型付きブロックで短く示せる長文散文が残っていない" { category = "図表優先", required = true }
[item #strip-double-narration] "図・表・コードブロックを見れば分かる内容を本文で言い直していない" { category = "非重複", required = true }
[item #strip-history] "現行文書へ過去の経緯・変遷・代替案比較が混入していない（ADR または PR 本文へ分離済み）" { category = "経緯分離", required = true }
[item #strip-filler] "前置き・つなぎ文・末尾「まとめ」・クッション語・コード自明な逐語説明を削除した" { category = "圧縮", required = true }
```

## 8. 関連ドキュメント

- [開発の進め方・AI 協働ワークフロー（開発の進め方・AI 協働ワークフロー）](spec://PB-WORKFLOW-JA)
- [標準ディレクトリ構成・レイヤー設計（標準ディレクトリ構成・レイヤー設計）](spec://PB-STRUCTURE-JA)
- [実装方式・実装ルール（実装方式・実装ルール）](spec://RULE-IMPL-JA)
- [Issue作成方針（Issue作成方針）](spec://CODE-ISSUE-JA)
- [Pull Request作成方針（Pull Request作成方針）](spec://CODE-PR-JA)
- [コードレビュー観点（コードレビュー観点）](spec://CODE-REVIEW-JA)
