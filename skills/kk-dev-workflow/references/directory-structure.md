# 標準ディレクトリ構成・レイヤー設計

> Spec Key: `PB-STRUCTURE-JA` | 文書ステータス: 現行

新規プロジェクト立ち上げ時および既存リポジトリへの機能追加時に共通して採用する、kyosuke 標準のディレクトリ構成・レイヤー境界・doc/ 設計。どの AI エージェント・どの環境で開発を始めても、同じ構造と責務分離になることを目的とする。

## 1. ディレクトリ設計の 6 原則

1. **入口は薄く、正本は `doc/` へ集約**:
   - リポジトリルートには `AGENTS.md`（薄いポインタ）・`README.md`・ツールチェーン固定ファイルのみを置く。
   - `doc/` 外の `README.md` はルートと第 1 階層（例: `infra/README.md`, `docker/README.md`）までに留め、2 階層目以降に散らさない。
2. **規模と性質に比例した構造を選ぶ（早すぎる共通化をしない）**:
   - 単体サービスや小型 CLI は単一パッケージで軽快に保つ。
   - 複数アプリ・複数実行面を持つプロダクトは `apps/*` + `packages/*`（Rust は `crates/*`）の Workspace 構成にする。
   - 共有パッケージ（`packages/`）は **実際に 2 箇所以上の利用先ができてから切り出す**。
3. **厳密な一方向 DAG（循環依存・逆依存・横結合ゼロ）**:
   - 入口層 → ユースケース層 → ドメイン層 → 基盤・共通層の一方向依存を守り、アーキテクチャ自動テストで機械強制する。
4. **公開面の隔離（`exports` と内部隠蔽）**:
   - 共有パッケージは `package.json` の細粒度 `exports` と `sideEffects: false` で公開 API だけを露出し、内部実装や `*.test.ts` への直参照を遮断する。
5. **責務で命名し、`Util` / `Utils` を禁止する**:
   - `util` / `utils` / `helper` / `common` のような曖昧な汎用ファイル・ディレクトリを作らない。
   - `numbers`, `dates`, `validation`, `formatting`, `auth`, `storage` のように役割が一目で分かる責務名を使う。
6. **作業一時ファイル・自動生成物の分離**:
   - 調査メモ・一時スクリプトは `.work/`、提示用確認ファイル・録画は `artifacts/`（いずれも `.gitignore`）へ分離し、自動生成ディレクトリ（`generated/` 等）は手編集を禁止する。

## 2. プロジェクト種別ごとの選び方

| プロジェクト種別 | 推奨構成 | 想定ユースケース |
| --- | --- | --- |
| **TypeScript Full-stack Monorepo（標準推奨）** | `apps/{api,web,admin,site}` + `packages/*` + `infra/` + `doc/` | Hono + React/Vite SPA + Cloudflare Workers / D1 / R2 の Web プロダクト・SaaS |
| **Next.js SaaS（Feature-based 4 層）** | `src/{app,application,features,shared}` + `prisma/` + `infra/` + `doc/` | Next.js App Router + 業務画面多数の SaaS・構造化業務アプリ |
| **単体 Workers / MCP サービス** | `index.ts` + `src/{handlers,mcp,services,data,lib,views,config}` + `tests/` | 個人サービス・API / MCP サーバー・マイクロサービス |
| **Rust CLI / TUI（小型 / 大規模）** | 小型: 単一クレート機能分割 / 大規模: `crates/{core,daemon,tui,cli}` + 合成ルート `src/` | 開発者ツール・運用 CLI・並列エージェント TUI |
| **TypeScript ライブラリ / DSL** | `src/{core,specs,tools,renderer}` + `spec/` + `test/` | 外部依存ゼロのコアを持つ仕様・パーサー・共通 SDK |

## 3. プロジェクト種別別 標準ディレクトリ構成（全 6 パターン）

```jiku
[[code_tabs #blueprints]] "プロジェクト種別別 標準ディレクトリ構成（全 6 パターン）"
display.menu_group = "標準ディレクトリ構成"

[tab] "1. Full-stack Monorepo"
language = text
caption = "Hono（API Worker）＋ React/Vite（SPA）＋ Cloudflare Workers / D1 / R2 を中心とした最新標準構成。"
code = """text
<repo>/
├── AGENTS.md                       # 薄い入口（5〜15行・doc/*.jiku へのポインタのみ）
├── README.md                       # 概要と最短の起動手順（GitHub 表示用 Markdown）
├── package.json                    # Bun Workspaces + catalog で共通依存を一元管理
├── bun.lock
├── bunfig.toml                     # preload による Bun バージョン検査等
├── biome.json                      # フォーマット・Lint（noRestrictedElements 等）
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── .nvmrc                          # Node.js バージョン SSOT
├── apps/
│   ├── api/                        # Hono Worker API + DB schema/migrations + CLI
│   │   ├── src/
│   │   │   ├── worker.ts           # 本番 Worker エントリ
│   │   │   ├── local.ts            # ローカル開発エントリ
│   │   │   ├── scheduled.ts        # Cron / 定期ジョブ
│   │   │   ├── http/
│   │   │   │   ├── middleware/     # 認証・認可・CORS・ログ・エラー処理
│   │   │   │   └── routes/         # HTTP I/O 境界（業務ロジックを書かない）
│   │   │   ├── <feature>/          # ドメイン単位のサービス・リポジトリ・型
│   │   │   └── db/                 # Drizzle schema / client
│   │   ├── migrations/             # Forward-only SQL マイグレーション
│   │   ├── test/                   # API 単体・結合テスト
│   │   └── tools/                  # CLI・スキーマ/仕様同期生成スクリプト
│   ├── web/                        # 利用者向け SPA（React + Vite）
│   │   ├── src/
│   │   │   ├── app/                # ルーティング・プロバイダ・シェル
│   │   │   ├── features/<feature>/ # 機能単位の画面・状態・コンポーネント
│   │   │   └── shared/             # アプリ内の機能非依存部品・フック
│   │   └── test/                   # Web 単体テスト
│   ├── admin/                      # 運営管理画面 SPA（専用 Worker・Access 保護）
│   └── site/                       # 静的サービスサイト（DB / 機密値を持たない）
├── packages/
│   ├── schema/                     # 共有 Valibot スキーマ・型（細粒度 exports）
│   ├── ui/                         # デザインシステム共通 UI 部品
│   └── web-core/                   # HTTP クライアント・キャッシュ・共通基盤
├── test/                           # ワークスペース横断テストのみ集約
│   ├── architecture-deps.test.ts   # 層境界・循環依存（Tarjan SCC）自動検査
│   ├── workspaces.test.ts          # ワークスペース間 SSOT 一致検査
│   ├── browser/                    # 実 Chrome 回帰テスト＋CLS レイアウト検証
│   └── mutation/                   # 標的ミューテーションテスト群
├── infra/                          # Pulumi（dev/stg/prd）+ YAML SSOT Wrangler + 必要に応じ本番 WAF Terraform
├── tools/                          # リポジトリ横断の検証・生成・配備ツール（jiku/ の .jiku 検証含む）
├── doc/                            # Jiku (.jiku) 構造化ドキュメント正本（ライフサイクル別）
│   ├── index.jiku                  # 全体目次・SSoT 配置表・spec:// ハブ
│   ├── guides/                     # development.jiku, ui-design.jiku, performance.jiku
│   ├── architecture/               # data-model.jiku, screen-list.jiku, diagrams/*.drawio.svg
│   ├── operations/                 # infrastructure.jiku, deployment-pipeline.jiku
│   └── planning/                   # roadmap.jiku
└── .github/
    ├── pull_request_template.md
    ├── rulesets/                   # タグ保護ルールセット等の宣言管理
    ├── actions/                    # Composite Actions
    └── workflows/                  # ci | PR - Check, ci | App - Check, ci | Jiku Docs, deploy | ...
"""

[tab] "2. Next.js SaaS"
language = text
caption = "Next.js App Router 採用の業務アプリ・SaaS。フレームワーク入口と機能ロジックを 4 層で厳格分離する。"
code = """text
<repo>/
├── AGENTS.md
├── README.md
├── src/
│   ├── app/                        # Next.js App Router（URL 解釈・HTTP 入口のみ）
│   │   ├── (authentication)/       # 未ログイン向けルートグループ
│   │   ├── (authenticated)/        # 認証必須ルートグループ
│   │   └── (api)/                  # Route Handler JSON API（大容量・厳格検証）
│   ├── application/                # 認可・初期データ取得・複数機能連携（useCases/actions/api/pages）
│   ├── features/
│   │   └── <feature>/              # 機能単位（component / form / overlay / view / server）
│   ├── shared/                     # 機能非依存の UI・numbers・dates・validation・logging・config
│   ├── batch/                      # バッチジョブ独立エントリ
│   └── generated/                  # Prisma 等の生成物（手編集禁止）
├── __tests__/                      # 共用テスト資産（fixtures / support）※単体テストは実装隣接 *.test.ts(x)
├── e2e/                            # Playwright E2E テスト
├── .config/                        # architecture.ts / jiku-docs.test.ts / tsconfig / 静的検証スクリプト
├── prisma/                         # schema / migrations / typedSql / seed
├── infra/                          # Terraform / Pulumi
├── docker/                         # 役割別 Dockerfile
└── doc/                            # Jiku (.jiku) 構造化ドキュメント正本
    ├── index.jiku                  # 全体目次・SSoT 配置表・spec:// ハブ
    ├── rules/                      # develop.jiku, tests.jiku, document.jiku
    ├── spec/
    │   ├── application/            # 業務仕様・画面・権限（*.jiku / permission_matrix）
    │   └── repository/             # architecture.jiku, testing.jiku, ci.jiku, security.jiku
    ├── develop/                    # setup.jiku, 移行計画
    ├── decisions/                  # ADR 群（*.jiku / decision_record）
    ├── operations/                 # release.jiku, monitoring.jiku, batch/（runbook）
    └── reference/                  # 採用ライブラリ利用方針（*.jiku）
"""

[tab] "3. Workers / MCP"
language = text
caption = "個人サービスや軽量 API・MCP サーバー向けの 4 層構成（公開リポジトリ KKyosuke/service/* 型）。"
code = """text
<service>/
├── AGENTS.md                       # 薄い入口（README.md / doc/index.jiku 参照）
├── README.md
├── doc/                            # Jiku (.jiku) 設計・運用正本（モノレポ時はルート docs/**/*.jiku）
├── tools/jiku/                     # Jiku 検証＋ビルド時プリレンダリング
├── index.ts                        # Hono ルーティング・ミドルウェア・Worker export
├── wrangler.toml                   # [[rules]] で .css / .txt / .sh 等を Text バンドル
├── biome.json
├── package.json
├── tsconfig.json
├── src/
│   ├── config/                     # 定数・環境変数解決（Workers バインディング / ローカル吸収）
│   ├── handlers/                   # HTTP リクエスト検証・レスポンス整形
│   ├── mcp/ or services/           # ユースケース・MCP tools/prompts/resources/server
│   ├── data/ or datasource/        # プリレンダリング済み Jiku JSON・DB / KV / 外部 API 境界
│   ├── generated/                  # tools/jiku 生成物（手編集禁止）
│   ├── lib/                        # 認証・エスケープなど純粋な境界処理
│   └── views/                      # HTML テンプレート・CSS アセット（jiku-bridge.css 含む）
└── tests/                          # ユニット・アーキテクチャ・シナリオ・E2E テスト
"""

[tab] "4A. Rust CLI (小型)"
language = text
caption = "中小型 CLI 向けの単一クレート機能分割構成（公開 OSS tora 型）。"
code = """text
<repo>/
├── Cargo.toml
├── .cargo/config.toml              # runner = ["./scripts/run-dev.sh"] でローカル開発を本番から隔離
├── src/
│   ├── main.rs                     # 最小エントリ・ディスパッチ
│   ├── cli.rs                      # 引数定義
│   ├── <domain>.rs                 # ドメインディスパッチ
│   └── <domain>/                   # サブコマンド・責務ごとのモジュール分割
├── tests/<domain>/                 # 実装モジュールと 1:1 対応する結合テスト＋fixture
├── scripts/
│   ├── check.sh                    # ローカル・CI・リリース共通の単一検証スクリプト
│   ├── run-dev.sh                  # HOME / 設定を .cache/dev/ へ隔離
│   └── tests/                      # スクリプト自身の自動テスト
└── docs/                           # Jiku (.jiku) 詳細コマンドガイド（README は全体像とクイックスタート）
"""

[tab] "4B. Rust Workspace (大規模)"
language = text
caption = "大規模 CLI / TUI 向けの Cargo Workspace + 合成ルート構成（公開 OSS usagi 型）。"
code = """text
<repo>/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # 同一内容の薄いポインタ（@.agents/workflow.md 等）
├── .agents/
│   └── workflow.md                 # AI エージェント作業手順・Draft PR〜レビュー運用
├── Cargo.toml                      # Workspace + workspace lints (all + pedantic)
├── rust-toolchain.toml             # 日付固定ツールチェーン
├── lefthook.yml                    # guard-root / branch-name / fmt / commit-msg
├── src/
│   ├── main.rs                     # 合成ルート（Composition Root）
│   └── runtime/                    # 実 IO（PTY / signal / flock / 実 git）を閉じ込める
├── crates/
│   ├── core/                       # 共通 domain（IO 禁止） / usecase / infrastructure
│   ├── daemon/                     # 常駐サーバ面
│   ├── tui/                        # TUI 面（純粋 reducer + views/widgets/layouts）
│   └── cli/                        # CLI + MCP サーバ面
├── tests/
│   ├── architecture.rs             # syn AST によるクレート・層境界・heavy E2E 検査
│   └── support/                    # 隔離 fixture・プロセス回収ヘルパー
├── scripts/                        # coverage.sh / mutants.sh / recommend-tests.sh / ci/*
└── document/                       # Jiku (.jiku) 仕様正本（現在ビルド準拠）
    ├── index.jiku                  # 全体目次・spec:// ハブ
    ├── 01-overview.jiku .. 06-conventions.jiku  # 現在ビルドで動く仕様のみを記載する正本群
    └── proposals/                  # 設計履歴・採用理由（*.jiku / decision_record・Status / Baseline 明記）
"""

[tab] "5. TS Library / DSL"
language = text
caption = "複数プロダクトから参照する DSL・パーサー・共通 SDK 向けのゼロ依存コア 4 層構成。"
code = """text
<repo>/
├── AGENTS.md                       # 薄い入口（docs/index.jiku・spec/ 参照）
├── README.md / README.jp.md / README.en.md
├── package.json                    # 細粒度 exports + sideEffects: false + pinned bun
├── bun.lock
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── src/
│   ├── core/                       # Layer 1: 外部依存ゼロの字句/構文解析・AST・正規形整形・Diff
│   ├── specs/                      # Layer 2-3: プロトコル・相互独立パック・マニフェスト合成
│   ├── tools/                      # Layer 4: CLI（fmt / lint / convert / lsp）
│   └── renderer/                   # Layer 4: SSR / DOM レンダラー・図表レンダラー
├── spec/                           # 規範仕様書（*.jiku 標準。DSL 自身の自己ブートストラップ時のみ *.md）
│   ├── grammar.jiku / layers.jiku / governance.jiku / rationale.jiku
│   ├── document.schema.json        # スキーマ定義からの自動生成物
│   └── conformance/                # 層別の言語非依存適合テスト（JSON）
├── docs/                           # Jiku (.jiku) 構造化開発・レビューガイド
│   ├── index.jiku                  # 全体目次・spec:// ハブ
│   ├── architecture.jiku           # 層設計・依存 DAG・公開面方針
│   └── layer-review-guide.jiku     # 人と AI 共通の PR レイヤー判定ガイド
├── test/
│   ├── code-health.test.ts         # 全ファイル層分類・DAG・循環ゼロ・未使用 export 禁止
│   ├── boundaries.test.ts          # core/ 等の外部依存ゼロを Bun.Transpiler で検証
│   ├── layer-guards.test.ts        # 構文凍結・マニフェスト一致・閉構造検査
│   ├── spec-docs.test.ts           # Jiku 構文/Lint/spec:// 参照・規範純度・診断コード双方向網羅
│   └── mutation.test.ts            # ミュータント対象コード喪失検知
├── scripts/
│   ├── mutation.ts                 # 自前ミューテーションランナー（0 survived 強制）
│   └── browser-e2e.ts              # 依存ゼロ CDP ブラウザ実描画検証
└── .github/workflows/check.yml     # typecheck → test → mutation → browser E2E 一気通貫 CI
"""
```

## 4. 依存方向ルール（一方向 DAG）

Monorepo・Next.js SaaS・TS Library における許可された依存方向。逆依存・feature/pack 間横結合・循環 import は自動テストで禁止する。

```mermaid
flowchart LR
  subgraph Monorepo
    M_WEB["apps/web, admin"] --> M_PKG["packages/web-core, ui, schema"]
    M_WEB_APP["apps/web/app"] --> M_WEB_FEAT["apps/web/features"]
    M_WEB_FEAT --> M_WEB_SHARED["apps/web/shared"]
    M_API_HTTP["apps/api/http"] --> M_API_FEAT["apps/api/feature"]
    M_API_FEAT --> M_API_DB["apps/api/db"]
    M_API_FEAT --> M_SCHEMA["packages/schema"]
  end

  subgraph NextJS["Next.js SaaS (4層)"]
    N_APP["src/app"] --> N_USE["src/application"]
    N_USE --> N_FEAT["src/features"]
    N_FEAT --> N_SHARED["src/shared"]
  end

  subgraph DSL["TS Library / DSL"]
    L4["Layer 4: tools / renderer"] --> L3["Layer 3: packs ＋ composition"]
    L3 --> L2["Layer 2: protocol"]
    L2 --> L1["Layer 1: core (zero deps)"]
  end
```

## 5. 各アーキテクチャの禁止事項・境界ルール

### Monorepo
- `apps/api/<feature>` から `apps/api/http` への逆依存は禁止。
- `features/` 同士の無秩序な相互参照や、独立リーフ機能（外部連携・共有等）へのコア依存は禁止。
- 単体・結合テストは各 workspace 配下の `test/` に置き、ルート `test/` は横断ガード・ブラウザ回帰・ミューテーション専用とする。

### Next.js SaaS
- `features/`・`application/` で `useParams` / `useSearchParams` などの URL フックを直接使わず、`app/` で解釈して props として渡す。
- feature 間の `server/` 直接参照や他 feature の repository 直呼び出しを禁止し、複数機能連携は `application/useCases/` へ集約する。
- Server Actions は `strictTuple` 等の閉じたスキーマで入口検証し、大容量データ送信は `bodySizeLimit` を引き上げず専用 Route Handler API に分離する。

### Rust Workspace
- **実行面＝クレート境界**: `daemon` / `tui` / `cli` の相互依存を `rustc` と `tests/architecture.rs` で二重禁止する。
- **クレート内部**: `presentation → usecase → domain ← infrastructure` とし、`domain` に外部 IO を持ち込まない。

### TypeScript Library / DSL
- Layer 1（`src/core/`）は外部依存ゼロを維持し、`boundaries.test.ts` で自動検査する。
- Layer 3 の独立パック間の横結合（pack-to-pack import）と循環依存を `code-health.test.ts` で禁止する。
- 1 記法原則を守り、別名キーや暗黙の `??` フォールバック・後方互換エイリアスを持ち込まない。
- 仕様改訂は「規範文案・適合テスト・参照実装・CHANGELOG」を 1 PR に同時採択する。

## 6. doc/ ディレクトリ設計と Jiku (.jiku) SSoT 運用

*ルート AGENTS.md / README.md のみ Markdown とし、doc/ 配下の構造化ドキュメントは Jiku (.jiku / @jiku-lang/jiku) を標準正本とする。読む目的と更新頻度で分類し、正本パス一覧を doc/index.jiku に集約する。*

| ディレクトリ / ファイル | 格納する内容（Jiku 推奨ブロック） | 更新頻度 |
| --- | --- | --- |
| `doc/index.jiku` | 全体目次・SSoT 配置表・各文書への `spec://` ハブ（`table` / `links`） | 極低（構成変更時のみ） |
| `doc/guides/*.jiku`（または `doc/rules/*.jiku`） | 開発手順・規約・UI 設計・性能・テスト基準（`compare` / `checklist`） | 極低（原則変更時のみ） |
| `doc/architecture/*.jiku`（または `doc/spec/repository/*.jiku`） | データモデル・画面一覧・画面遷移・構成図・依存ルール（`diagram` / `table`） | 低（構造変更時のみ） |
| `doc/decisions/*.jiku`（または `document/proposals/*.jiku`） | ADR・技術選定の代替案とトレードオフ・見直し条件（`decision_record`） | 意思決定時 |
| `doc/operations/*.jiku` | インフラ構成・配備パイプライン・リリース・監視・障害対応（`runbook`） | 運用変更時 |
| `doc/specs/*.jiku`（リポジトリ完結型のみ） | 個別機能仕様・権限マトリクス・受け入れ条件（`permission_matrix` / `use_case`） | 機能変更時 |
| `doc/planning/roadmap.jiku` | ロードマップ・完了実績・拡張候補 | マイルストーン変更時 |

## 7. Jiku 検証・図表の正本ルールと記載原則

> **補足**
>
> - **Jiku 機械検証**: 新規プロジェクトの `doc/`（`document/` / `docs/`）は `@jiku-lang/jiku` で構文・Lint 警告ゼロ・`spec://` 相互参照切れゼロを CI で強制する（Web / MCP 配信時は `tools/jiku/` でビルド時プリレンダリング＋ドリフト検査）。
> - **構成図・ER 図・画面遷移図・インフラ図**: 編集データを内包した一体型 **`.drawio.svg`** を唯一正本とする（`.drawio` と `.svg` を分離しない）。
> - **簡易な処理フロー・依存方向・シーケンス**: Jiku の `[[diagram]]`（Mermaid）または ASCII 図を目的に応じて使い分ける。
> - **記載＝実装済み**: 現行仕様書には未実装計画や進捗絵文字を混ぜず、未実装構想は `planning/` や `proposals/` へ分離する。

## 8. 関連ドキュメント

- [開発の進め方・AI 協働ワークフロー（開発の進め方・AI 協働ワークフロー）](spec://PB-WORKFLOW-JA)
- [品質保証・テスト・機械強制ルール（品質保証・テスト・機械強制ルール）](spec://PB-QUALITY-JA)
- [CI/CD・インフラ・セキュリティ運用（CI/CD・インフラ・セキュリティ運用）](spec://PB-CICD-JA)
- [実装方式・実装ルール（実装方式・実装ルール）](spec://RULE-IMPL-JA)
- [ドキュメントの書き方（ドキュメントの書き方）](spec://RULE-DOC-JA)
