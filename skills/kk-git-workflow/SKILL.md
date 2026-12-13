---
name: kk-git-workflow
description: >-
  kyosuke標準のGitコミット規約・Issue作成方針・Pull Request作成方針に従って、
  コミットメッセージ作成、コミット粒度分割、GitHub Issue起票（バグ報告・機能追加・DoD）、
  Pull Requestドラフト作成（構成・一次ソース・テスト証跡・セルフチェック）を行う。
  Use when writing git commit messages, splitting commits, drafting GitHub Issues,
  or creating Pull Requests with evidence and primary-source links.
metadata:
  author: kyosuke
  version: "1.0"
  source: "https://github.com/kkyosuke/KKyosuke"
---

# kyosuke Git / GitHub 開発プロセス標準

コミット・Issue・Pull Request を一貫した粒度・形式・証跡付きで作成するためのスキルです。

## 1. タスクに応じて該当リファレンスを読む

- **コミットメッセージ作成・粒度分割**: [references/commit.md](references/commit.md)
- **GitHub Issue 起票（バグ報告 / 機能追加・タスク）**: [references/issue.md](references/issue.md)
- **Pull Request 作成・ドラフト・証跡記載**: [references/pull-request.md](references/pull-request.md)

## 2. コミット作成フロー

1. 差分（`git diff` / `git diff --staged`）を確認し、1 コミット 1 関心事（機能追加・バグ修正・リファクタ・フォーマット等を混ぜない）になっているか判定する。
2. 関心事が混在している場合は、コミット分割案を簡潔に提案する。
3. [references/commit.md](references/commit.md) の `type`・`summary`・`body` ルールに従い、そのまま使えるコミットメッセージをコードブロックで提示する。

## 3. Issue 作成フロー

1. 1 Issue 1 目的になっているか確認し、独立した目的が複数混ざっている場合は Issue 分割案を提示する。
2. [references/issue.md](references/issue.md) に従い、適切なプレフィックス付きタイトル（`feat:` / `fix:` / `docs:` / `chore:` 等）と構造化 Markdown 本文を作成する。
3. 必ず明確な **完了条件（Definition of Done）** を含める。バグ報告では「概要・再現手順・期待される挙動・実際の挙動・環境」を漏れなく整理する。

## 4. Pull Request 作成フロー

1. 変更規模を確認し、レビュー負荷が高い（目安 200〜400 行超・複数関心事）場合は Stacked PR 分割やレビュアー向け読解ガイドを添える。
2. [references/pull-request.md](references/pull-request.md) に従い、タイトル＋本文に以下を漏れなく構成する：
   - **対応内容 / 目的**（なぜこの変更が必要か）
   - **主な変更点**（ファイル・責務単位の要約）
   - **影響範囲**（破壊的変更・互換性・運用影響の有無）
   - **関連リンク（一次ソース）**（関連 Issue・設計書・公式仕様 URL）
   - **テストとエビデンス**（実行コマンド・テスト件数・標的ミューテーション結果・未検証ゲートがあれば明記）
   - **独立 AI レビュー結果・セルフレビュー要点**（確認してほしい設計判断やセルフコメント箇所）
3. レビュー依頼前チェックリストで最終確認を行う。
