# 品質保証・テスト・機械強制ルール

> Spec Key: `PB-QUALITY-JA` | 文書ステータス: 現行

レビュー時の注意力に頼らず「機械で縛れるものはすべて静的解析・型・自動テストで強制する」ための、kyosuke 標準の品質保証体系。

## 1. 品質保証のコア方針

1. **ルールは文書で終わらせず機械化する**: 依存方向・循環参照・UI コンポーネント統一・SSoT 同期・リンク切れは自動テストと Lint に落とす。
2. **テスト量は「振る舞いの確証度」で決める**: 形式的な最低件数ではなく、変更した振る舞い・境界条件・権限マトリクス・異常系をどこまで証明できたかで判断する（重要コア領域ではカバレッジ 100%＋負債台帳管理を採用）。
3. **実物に近い環境で検証する**: DB・ブラウザ・コンテナ・プロセス境界は過度なモックを避け、実環境に近いテストで「テストしたつもり」を防ぐ。
4. **バグ修正は再現テスト先行**: 修正前のコードで失敗する回帰テストを必ず追加し、再発を永久に防ぐ。

## 2. 1. 静的解析・型・ツールチェーンの機械強制

| 領域 | 標準ルール | 機械強制の手段 |
| --- | --- | --- |
| **TypeScript 型安全** | `strict: true`, `noUncheckedIndexedAccess: true`, `noUnusedLocals`, `noUnusedParameters`, `any` 禁止, `!` 禁止 | `tsc --noEmit`（各 Worker / package ごとの専用 `tsconfig` を全検証） |
| **Lint / Format** | Biome（または Bun 組み込み Oxlint + Format）。警告もエラー扱い（`--error-on-warnings`）。`console` 直接使用禁止（構造化 Logger を使用） | `biome ci .` / `oxlint` / `bun fmt --check` |
| **デザインシステム強制** | 共通 UI ライブラリを持つ Web アプリでは、生 HTML 要素（`button`, `a`, `input`, `textarea`, `select`, `dialog`, `details`, `summary`）の直書きを禁止 | Biome `noRestrictedElements`（Error） |
| **閉じた境界バリデーション** | 外部入力（HTTP / Server Action / Webhook / MCP 引数 / 設定ファイル）は Valibot（または Zod）で **`strictObject` / `strictTuple`** による閉構造検証（余剰キー・余剰引数を fail-closed で拒否） | スキーマ定義＋AST 検査（`looseTuple` / `tuple` 検知） |
| **ツールチェーン固定** | Node.js（`.nvmrc` / `.node-version`）・Bun（`.bun-version` / `packageManager`）・Rust（`rust-toolchain.toml`）を単一正本で固定 | `--frozen-lockfile`、`bunfig.toml` の `preload` バージョン検査、`check:toolchain` |
| **ルール無効化の記録** | Lint 無効化や `#[allow(...)]` を使う場合は必ず理由を明記（TS は ADR、Rust はインライン理由コメント必須） | レビューチェック＋静的検査 |

## 3. 2. 必ず導入する 4 種の構造・ガードテスト

機能テストだけでなく、設計崩壊を防ぐための自動ガードテストをリポジトリに組み込みます。

1. **アーキテクチャ依存境界・循環依存テスト**:
   - TypeScript: `Bun.Transpiler` や TypeScript Compiler API と Tarjan SCC アルゴリズムを用い、層逆依存・feature/pack 間横結合・循環 import（型含む）・コア層への外部依存混入をテストで即エラーにする。
   - Rust: `syn` AST 解析テスト（`tests/architecture.rs`）でクレート境界・層方向・重い E2E ロック使用を強制する。
2. **SSoT 同期・ドキュメント整合テスト**:
   - DB スキーマとデータモデル説明 JSON の一致、マニフェストと JSON Schema / ルート / ドキュメントの一致、リンクとアンカー切れ（`lychee` / Jiku 参照検査等）、日英ドキュメントの要件 ID・診断コード一致を自動検証する。
3. **プラットフォーム固有制約テスト**:
   - Cloudflare D1 の SQL 式深度上限（100）をローカル共通テスト fixture に組み込み、迂回自体もテストで禁止する。
   - Docker イメージのメモリ制限（例: 512MiB）下での実起動スモークテストなど、本番基盤固有の制約を CI で先に踏む。
4. **運用スクリプト・CI アクション自身のテスト**:
   - `scripts/` や `.github/actions/` のビルド・リリース・リンター・インストールスクリプトにも専用のユニットテストを書き、運用基盤の回帰を防ぐ。

## 4. 3. 多層テスト戦略

| 層 | 目的 | 実践ルール |
| --- | --- | --- |
| **Unit テスト** | 純粋ロジック・状態遷移・パーサー・境界値・エラー処理 | 高速に実行できる構造を保ち、IO を分離して境界値を徹底検証 |
| **権限・認可マトリクス** | マルチテナント・RBAC・所有権の防御（**AI 実装時は必須**） | [必須 4 ケース（品質保証・テスト・機械強制ルール / 権限・認可マトリクスの必須 4 ケース）](spec://PB-QUALITY-JA#authz-matrix)を必ずサーバー入口で検証（UI 非表示だけで済ませない） |
| **実環境結合テスト** | DB トランザクション・SQL 制約・Worker バインディング・実 PTY/daemon | 実 SQLite / 実 Docker MySQL / 実 Worker ランタイムで検証し、モックの乖離を排除 |
| **ブラウザ E2E・UI 検証** | 実ユーザー導線・レスポンシブ・アクセシビリティ・レイアウト安定性 | 実 Chrome で PC / Mobile 幅・`prefers-reduced-motion`・WCAG AA（コントラスト比 4.5+）・CLS を検証 |
| **標的ミューテーションテスト** | 「テストが通るだけでバグを検知できない穴」の駆除 | 変更した重要判定・権限・境界条件のコード変異を全件検出（survived = 0） |

## 5. 権限・認可マトリクスの必須 4 ケース

```jiku
[[permission_matrix #authz-matrix]] "権限・認可マトリクスの必須 4 ケース"
display.menu_group = "テスト戦略"

[role #authorized_owner] "許可ユーザー（正規所属）" { description = "対象組織・プロジェクト・所有権に正当な権限を持つ利用者" }
[role #readonly_role] "閲覧専用 / 権限不足" { description = "認証済みだが書き込みや管理権限を持たないロール" }
[role #other_tenant] "別組織 / 別所有者" { description = "他テナントで権限を持つが対象リソースの所有権を持たない利用者" }
[role #unauthenticated] "未ログイン" { description = "有効なセッション・トークンを持たないリクエスト" }

[action] "一覧取得・詳細閲覧（Read）"
resource = "対象リソース（一覧・詳細・検索）"
permissions.authorized_owner = allow
permissions.readonly_role = conditional
permissions.other_tenant = deny
permissions.unauthenticated = deny
condition = "閲覧専用ロールは公開許可された読み取り操作のみ許可。他テナントは一覧に混入させず、ID 直接指定も拒否"

[action] "作成・更新・削除・一括操作（Write）"
resource = "対象リソース（単体・一括エンドポイント）"
permissions.authorized_owner = allow
permissions.readonly_role = deny
permissions.other_tenant = deny
permissions.unauthenticated = deny
condition = "同じデータを扱う別入口（詳細更新・一括処理・バッチ等）もすべてサーバー側で認可検証"

[action] "永続ストア変更・外部通知（副作用）"
resource = "永続ストア・メール・Webhook"
permissions.authorized_owner = allow
permissions.readonly_role = deny
permissions.other_tenant = deny
permissions.unauthenticated = deny
condition = "拒否された操作で DB 更新・ストレージ変更・メール送信・外部通知が一切発生していないことまで自動テストで検証"
```

## 6. 標的ミューテーションテスト ＆ UI 安定性（CLS）

### 標的ミューテーションテストの運用

全ファイル総当たりで CI を遅くするのではなく、**重要判定・権限・境界条件に絞って高密度に実行**する。

- **TypeScript**: 対象モジュールの比較演算子・条件分岐・境界値・権限判定を 1 件ずつ変異させ、サブプロセス（`node:module` の `registerHooks` や Bun preload 等）でインメモリ置換して元のチェックアウトを汚さず実行する。リファクタで変異対象が見つからなくなった場合は通常テストで即通知する。
- **Rust**: `cargo mutants --in-diff`（テスト・`Display`/`Debug` 除外設定）で差分中心に生存ミュータントを洗い出し、境界テストで駆除する。
- **証跡**: 検出結果（例: `15 / 15 killed`）を PR 本文へ明記する。

### UI レイアウト安定性（CLS）と性能チェック

- 同一行に並ぶコントロールの高さ差（`ΔH <= 1px`）・中央揃え差（`ΔY <= 1.5px`）、ローディング中のラベル切替による幅ぶれ（`ΔW <= 1px`）、インライン編集時の高さ固定を実ブラウザ測定で守る。
- データ取得の直列ウォーターフォールを避け、キャッシュ・ETag `304`・細粒度 `exports` によるバンドル分割・AI API の Prompt Caching を設計段階から織り込む。

## 7. 4. カバレッジ 100% 負債台帳 ＆ 5. フレーキー排除

### カバレッジ 100% と負債台帳管理（高信頼コア・OSS 向け）

CLI コアや共通ライブラリなど高い信頼性が求められるプロジェクトでは、行・関数カバレッジ 100% をゲートに据えつつ、例外を厳格に台帳管理する。

- ファイル名正規表現による雑な除外を禁止し、対象箇所のみ明示属性（例: `#[coverage(off)]`）で除外する。
- 除外理由を限定列挙（例: `real_io` / `composition` / `generic_monomorphization`）し、ビジネスロジック（reducer / parser / validation）の除外を禁止する。
- すべての例外に **所有者・期限・代替テスト証跡** を付けた allowlist と件数 budget を置き、無断増加・期限切れ・陳腐化を CI で自動ブロックして継続的に返済する。

### フレーキーテスト排除の原則

- 固定時間の `sleep` に頼らず、状態条件のポーリングまたは明示イベント待機を使う。
- 並列実行でポート・ファイル・プロセスが衝突する重い E2E は隔離ディレクトリとロック制御をテストコード側で強制する。
- 失敗時にプロダクトバグか一時的な環境揺らぎかを切り分けられるログ（stderr / daemon panic log）を必ず採取する。

## 8. 関連ドキュメント

- [開発の進め方・AI 協働ワークフロー（開発の進め方・AI 協働ワークフロー）](spec://PB-WORKFLOW-JA)
- [標準ディレクトリ構成・レイヤー設計（標準ディレクトリ構成・レイヤー設計）](spec://PB-STRUCTURE-JA)
- [CI/CD・インフラ・セキュリティ運用（CI/CD・インフラ・セキュリティ運用）](spec://PB-CICD-JA)
- [実装方式・実装ルール（実装方式・実装ルール）](spec://RULE-IMPL-JA)
- [コードレビュー観点（コードレビュー観点）](spec://CODE-REVIEW-JA)
