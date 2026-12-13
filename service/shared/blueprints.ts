import { DEFAULT_LANG, type LocalizedText, type SupportedLang } from "./lang";

export const PROJECT_BLUEPRINT_TYPES = [
	"fullstack-monorepo",
	"nextjs-saas",
	"cloudflare-workers-service",
	"rust-cli",
	"ts-library",
] as const;

export type ProjectBlueprintType = (typeof PROJECT_BLUEPRINT_TYPES)[number];

export interface ProjectBlueprint {
	type: ProjectBlueprintType;
	uri: string;
	title: LocalizedText;
	summary: LocalizedText;
	whenToUse: LocalizedText;
	directoryTree: LocalizedText;
	dependencyDiagram: LocalizedText;
	layerRules: Record<SupportedLang, readonly string[]>;
	docLayout: Record<SupportedLang, readonly string[]>;
	toolchain: readonly string[];
	agentsMdTemplate: LocalizedText;
	verificationChecklist: Record<SupportedLang, readonly string[]>;
}

export function getBlueprintUri(
	type: ProjectBlueprintType,
	lang?: SupportedLang,
): string {
	return lang
		? `kyosuke://blueprints/${lang}/${type}`
		: `kyosuke://blueprints/${type}`;
}

export const PROJECT_BLUEPRINTS: readonly ProjectBlueprint[] = [
	{
		type: "fullstack-monorepo",
		uri: getBlueprintUri("fullstack-monorepo"),
		title: {
			ja: "TypeScript Full-stack Monorepo（標準推奨・Hono + React/Vite + Cloudflare）",
			en: "TypeScript Full-stack Monorepo (Default: Hono + React/Vite + Cloudflare)",
		},
		summary: {
			ja: "Hono API Worker・React/Vite SPA・管理画面・静的サイト・共有パッケージを Bun Workspaces で統合し、doc/ を Jiku (.jiku) 正本で管理する標準 Monorepo 構成。",
			en: "Default Bun Workspaces monorepo combining Hono API Worker, React/Vite SPAs, static site, shared packages, and Jiku (.jiku) canonical docs.",
		},
		whenToUse: {
			ja: "Web SaaS や自社プロダクトを Cloudflare Workers / D1 / R2 上で高速・軽量に構築するとき（迷ったらまずこの構成を選ぶ）。",
			en: "Default choice for modern web products and SaaS built on Cloudflare Workers, D1, and R2.",
		},
		directoryTree: {
			ja: `<repo>/
├── AGENTS.md                       # 薄い入口（5〜15行・doc/*.jiku へのポインタのみ）
├── README.md                       # 概要・ローカル起動手順（GitHub 表示用 Markdown）
├── package.json                    # Bun Workspaces + catalog で共通依存を一元管理
├── bun.lock
├── bunfig.toml                     # preload による Bun バージョン検査等
├── biome.json                      # フォーマット・Lint（noRestrictedElements 含む）
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── .nvmrc                          # Node.js バージョン SSOT
├── apps/
│   ├── api/                        # Hono Worker API + Drizzle schema / migrations + CLI
│   │   ├── src/
│   │   │   ├── worker.ts           # 本番 Worker エントリ
│   │   │   ├── local.ts            # ローカル開発エントリ
│   │   │   ├── scheduled.ts        # Cron / 定期ジョブ
│   │   │   ├── http/
│   │   │   │   ├── middleware/     # 認証・認可・CORS・構造化ログ・エラー処理
│   │   │   │   └── routes/         # HTTP I/O 境界（業務ロジックを書かない）
│   │   │   ├── <feature>/          # ドメイン単位のサービス・リポジトリ・型
│   │   │   └── db/                 # Drizzle schema / client
│   │   ├── migrations/             # Forward-only SQL マイグレーション
│   │   ├── test/                   # API 単体・結合テスト
│   │   └── tools/                  # CLI・スキーマ/仕様同期スクリプト
│   ├── web/                        # 利用者向け SPA（React + Vite）
│   │   ├── src/
│   │   │   ├── app/                # ルーティング・プロバイダ・シェル
│   │   │   ├── features/<feature>/ # 機能単位の画面・状態・コンポーネント
│   │   │   └── shared/             # アプリ内の機能非依存部品・フック
│   │   └── test/                   # Web 単体テスト
│   ├── admin/                      # 運営管理画面 SPA（専用 Worker・Access 保護）
│   └── site/                       # 静的サービスサイト（DB / 機密値なし）
├── packages/
│   ├── schema/                     # 共有 Valibot スキーマ（細粒度 exports + sideEffects: false）
│   ├── ui/                         # デザインシステム共通 UI 部品
│   └── web-core/                   # HTTP クライアント・キャッシュ・共通基盤
├── test/                           # ワークスペース横断テストのみ集約
│   ├── architecture-deps.test.ts   # 層境界・循環依存ゼロ（Tarjan SCC）自動検査
│   ├── workspaces.test.ts          # ワークスペース間 SSOT 一致検査
│   ├── browser/                    # 実 Chrome 回帰テスト＋CLS レイアウト検証
│   └── mutation/                   # 標的ミューテーションテスト群
├── infra/                          # Pulumi (dev/stg/prd) + YAML SSOT Wrangler (+ 本番 WAF Terraform)
├── tools/                          # 横断検証・生成・配備ツール（jiku/ での .jiku 検証・プリレンダリング含む）
├── doc/                            # Jiku (.jiku) 構造化ドキュメント正本（ライフサイクル別）
│   ├── index.jiku                  # 全体目次・SSoT 配置表・spec:// ハブ
│   ├── guides/                     # development.jiku, ui-design.jiku, performance.jiku
│   ├── architecture/               # data-model.jiku, screen-list.jiku, diagrams/*.drawio.svg
│   ├── operations/                 # infrastructure.jiku, deployment-pipeline.jiku
│   └── planning/                   # roadmap.jiku
└── .github/
    ├── pull_request_template.md
    ├── rulesets/                   # リリースタグ保護 Ruleset
    ├── actions/                    # Composite Actions
    └── workflows/                  # ci | PR - Check, ci | App - Check, ci | Jiku Docs, deploy | ...`,
			en: `<repo>/
├── AGENTS.md                       # Thin pointer (5–15 lines delegating to doc/*.jiku)
├── README.md                       # Overview & shortest local quickstart (GitHub Markdown)
├── package.json                    # Bun Workspaces + catalog for shared deps
├── bun.lock
├── bunfig.toml                     # Preload Bun version guard & test defaults
├── biome.json                      # Formatter & linter (incl. noRestrictedElements)
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── .nvmrc                          # Node.js version SSoT
├── apps/
│   ├── api/                        # Hono Worker API + Drizzle schema / migrations + CLI
│   │   ├── src/
│   │   │   ├── worker.ts           # Production Worker entrypoint
│   │   │   ├── local.ts            # Local dev entrypoint
│   │   │   ├── scheduled.ts        # Cron / scheduled jobs
│   │   │   ├── http/
│   │   │   │   ├── middleware/     # Auth, authz, CORS, structured logging, error handling
│   │   │   │   └── routes/         # HTTP I/O boundary only (no business logic)
│   │   │   ├── <feature>/          # Domain services, repositories, domain types
│   │   │   └── db/                 # Drizzle schema & client
│   │   ├── migrations/             # Forward-only SQL migrations
│   │   ├── test/                   # API unit & integration tests
│   │   └── tools/                  # CLI & schema/spec sync generators
│   ├── web/                        # End-user SPA (React + Vite)
│   │   ├── src/
│   │   │   ├── app/                # Routing, providers, shell
│   │   │   ├── features/<feature>/ # Feature views, state, components
│   │   │   └── shared/             # Feature-agnostic app components & hooks
│   │   └── test/                   # Web unit tests
│   ├── admin/                      # Admin console SPA (dedicated Worker + Access)
│   └── site/                       # Static marketing site (no DB or secrets)
├── packages/
│   ├── schema/                     # Shared Valibot schemas (granular exports + sideEffects: false)
│   ├── ui/                         # Design system components
│   └── web-core/                   # HTTP client, query cache, shared web runtime
├── test/                           # Cross-workspace tests only
│   ├── architecture-deps.test.ts   # Layer boundaries & zero cycles (Tarjan SCC)
│   ├── workspaces.test.ts          # Cross-workspace SSoT consistency checks
│   ├── browser/                    # Real Chrome regression + CLS layout checks
│   └── mutation/                   # Targeted mutation test suite
├── infra/                          # Pulumi (dev/stg/prd) + YAML-SSoT Wrangler (+ optional prod WAF Terraform)
├── tools/                          # Cross-repo verification, generation & deploy scripts (incl. tools/jiku/)
├── doc/                            # Canonical structured Jiku (.jiku) docs by lifecycle
│   ├── index.jiku                  # Documentation index, SSoT registry & spec:// hub
│   ├── guides/                     # development.jiku, ui-design.jiku, performance.jiku
│   ├── architecture/               # data-model.jiku, screen-list.jiku, diagrams/*.drawio.svg
│   ├── operations/                 # infrastructure.jiku, deployment-pipeline.jiku
│   └── planning/                   # roadmap.jiku
└── .github/
    ├── pull_request_template.md
    ├── rulesets/                   # Release tag rulesets as code
    ├── actions/                    # Composite Actions
    └── workflows/                  # ci | PR - Check, ci | App - Check, ci | Jiku Docs, deploy | ...`,
		},
		dependencyDiagram: {
			ja: `apps/{web,admin}  ──▶ packages/{web-core,ui,schema}
apps/api          ──▶ packages/schema
apps/api/http     ──▶ apps/api/<feature> ──▶ apps/api/db
apps/web/app      ──▶ apps/web/features/<feature> ──▶ apps/web/shared`,
			en: `apps/{web,admin}  ──▶ packages/{web-core,ui,schema}
apps/api          ──▶ packages/schema
apps/api/http     ──▶ apps/api/<feature> ──▶ apps/api/db
apps/web/app      ──▶ apps/web/features/<feature> ──▶ apps/web/shared`,
		},
		layerRules: {
			ja: [
				"apps/api/<feature> から apps/api/http への逆依存を禁止する。",
				"features/ 同士の無秩序な相互参照や、独立リーフ機能（外部連携・共有等）へのコア依存を禁止する。",
				"packages/ は実際に 2 箇所以上の利用先が生まれてから切り出し、package.json#exports と sideEffects: false で公開面を閉じる。",
				"単体・結合テストは各 workspace の test/ に置き、ルート test/ は横断ガード・ブラウザ回帰・ミューテーション専用とする。",
				"Util / Utils のような汎用命名を禁止し、具体的な責務名でモジュールを切る。",
				"test/architecture-deps.test.ts で層境界と循環依存ゼロ（Tarjan SCC）を毎回機械検証する。",
			],
			en: [
				"Forbid reverse imports from apps/api/<feature> back into apps/api/http.",
				"Forbid ad-hoc cross-references between features/ and forbid core modules from depending on isolated leaf features (e.g., external integrations or sharing adapters).",
				"Extract shared code into packages/ only once at least two consumers need it; encapsulate public surfaces with granular package.json#exports and sideEffects: false.",
				"Place unit/integration tests inside each workspace's test/ directory; keep root test/ strictly for cross-workspace guards, browser regressions, and mutation tests.",
				"Ban vague Util/Utils naming; name every module by its concrete responsibility.",
				"Enforce layer boundaries and zero circular dependencies (Tarjan SCC) automatically via test/architecture-deps.test.ts.",
			],
		},
		docLayout: {
			ja: [
				"ルート AGENTS.md / README.md のみ Markdown とし、doc/ 配下の設計・規約・運用ドキュメントは Jiku (.jiku / @jiku-lang/jiku) を標準正本とする",
				"doc/index.jiku: 全体目次・SSoT 配置表・各仕様への spec:// ハブ",
				"doc/guides/{development,ui-design,performance}.jiku: 更新頻度の低い原則・規約（compare / checklist / table ブロック活用）",
				"doc/architecture/{data-model,screen-list}.jiku + diagrams/*.drawio.svg: 構成・ER・遷移図正本（簡易フローは Jiku diagram ブロック併用）",
				"doc/operations/{infrastructure,deployment-pipeline}.jiku: 基盤・CI/CD・リリース手順（runbook ブロック活用）",
				"doc/planning/roadmap.jiku: マイルストーン・拡張候補（日常 PR では横断 doc を更新しない）",
				"tools/jiku/ と CI で parseSpecJiku・collectSpecLintWarnings・spec:// 参照整合性（0 警告・0 リンク切れ）を機械検証する",
			],
			en: [
				"Keep root AGENTS.md and README.md in Markdown; author all structured docs under doc/ in Jiku (.jiku / @jiku-lang/jiku) as the canonical SSoT",
				"doc/index.jiku: Documentation index, SSoT registry & spec:// hub",
				"doc/guides/{development,ui-design,performance}.jiku: Low-churn principles & standards (compare / checklist / table blocks)",
				"doc/architecture/{data-model,screen-list}.jiku + diagrams/*.drawio.svg: Canonical ER/system/screen diagrams (plus Jiku diagram blocks for diffable flows)",
				"doc/operations/{infrastructure,deployment-pipeline}.jiku: Infrastructure, CI/CD & release runbooks (runbook blocks)",
				"doc/planning/roadmap.jiku: Roadmap & candidates (never edit cross-cutting docs on routine small PRs)",
				"Mechanically verify all .jiku docs in tools/jiku/ and CI via parseSpecJiku, collectSpecLintWarnings, and spec:// reference checks (0 syntax errors, 0 lint warnings, 0 broken links)",
			],
		},
		toolchain: [
			"Bun (pinned packageManager + --frozen-lockfile + bunfig.toml version preload)",
			"TypeScript (strict + noUncheckedIndexedAccess + noUnusedLocals + noUnusedParameters)",
			"Biome (--error-on-warnings + noRestrictedElements for UI kit)",
			"Jiku (@jiku-lang/jiku — structured .jiku docs, lint & spec:// ref checks via tools/jiku/)",
			"Hono + React + Vite + Valibot (strictObject) + Drizzle ORM",
			"Cloudflare Workers / D1 / R2 + Pulumi + YAML-SSoT Wrangler",
			"GitHub Actions (40-char SHA pinned + permissions: {} + Tag Ruleset)",
		],
		agentsMdTemplate: {
			ja: `# 開発時の入口

変更を始める前に、[開発ガイド](doc/guides/development.jiku) で対象の配置先と検証方法を確認する。文書全体の構成は [ドキュメント一覧](doc/index.jiku)、前提と計画は [ロードマップ](doc/planning/roadmap.jiku) を参照する。人とエージェントで同じ Jiku（\`.jiku\`）文書を正本として使う。

\`doc/guides/\`・\`doc/architecture/\`・\`doc/planning/\`・\`doc/index.jiku\` は原則・全体像のみを扱う。日常の小さな変更や PR 実績追記だけで更新しない。

仕様の正本（リポジトリ内 \`doc/specs/*.jiku\` または外部仕様プラットフォーム）を先に確認し、実装・テスト・Jiku 検証・動作証跡を同一 PR で揃える。`,
			en: `# Engineering Entrypoint

Before making changes, read [Development Guide](doc/guides/development.jiku) for layout and verification rules. See [Documentation Index](doc/index.jiku) for the doc map and [Roadmap](doc/planning/roadmap.jiku) for milestones. Humans and AI agents share the exact same Jiku (\`.jiku\`) docs as the single source of truth.

Keep \`doc/guides/\`, \`doc/architecture/\`, \`doc/planning/\`, and \`doc/index.jiku\` focused on principles and architecture; do not churn them on routine small PRs.

Check canonical specs first, and ship code, tests, Jiku validation, and verification evidence together in the same PR.`,
		},
		verificationChecklist: {
			ja: [
				"ブランチ / worktree を隔離し、main へ直接コミットしない",
				"Valibot strictObject で入口検証し、権限マトリクス 4 ケース（拒否時副作用ゼロ含む）をテスト",
				"biome ci / tsc --noEmit / 各 workspace test / architecture-deps.test.ts / Jiku docs 検証（構文・Lint・spec:// 参照 0 エラー）をすべて通す",
				"変更した重要判定・権限・境界条件に標的ミューテーションテストを実施（0 survived）",
				"Draft PR 作成後、独立 AI 差分レビュー（最大 3 回）→ 最終 SHA の CI Green → Ready for review → Squash Merge",
			],
			en: [
				"Work in an isolated branch or git worktree; never commit directly to main",
				"Validate boundaries with closed Valibot strictObject schemas and test the 4-case authorization matrix (including zero side effects on denial)",
				"Pass biome ci, tsc --noEmit across all tsconfigs, workspace tests, architecture-deps.test.ts, and Jiku doc checks (0 syntax, lint, or broken spec:// ref errors)",
				"Run targeted mutation tests on changed decision/auth/boundary logic (0 survived)",
				"Open Draft PR → independent AI diff review (max 3 rounds) → green CI on final SHA → Ready for review → Squash Merge",
			],
		},
	},
	{
		type: "nextjs-saas",
		uri: "kyosuke://blueprints/nextjs-saas",
		title: {
			ja: "Next.js SaaS（Feature-based 4 層・業務アプリ構成）",
			en: "Next.js SaaS (Feature-based 4-Layer Business App)",
		},
		summary: {
			ja: "Next.js App Router を 4 層（app → application → features → shared）で厳格分離し、Jiku (.jiku) 仕様書・ORM・Playwright・Terraform/Pulumi を組み合わせる構成。",
			en: "Next.js App Router strictly layered as app → application → features → shared with Jiku (.jiku) specs, ORM, Playwright E2E, and IaC.",
		},
		whenToUse: {
			ja: "Next.js App Router を使い、業務画面・フォーム・権限・バッチ・帳票出力が多い SaaS や基幹系 Web アプリを構築するとき。",
			en: "When building a Next.js App Router SaaS or business application with many screens, forms, roles, batch jobs, and reporting.",
		},
		directoryTree: {
			ja: `<repo>/
├── AGENTS.md                       # 4行〜10行の薄い入口（doc/rules/*.jiku へのリンクのみ）
├── README.md                       # 概要・ローカル起動手順（GitHub 表示用 Markdown）
├── package.json                    # Bun + --frozen-lockfile
├── bun.lock
├── .nvmrc
├── tsconfig.json                   # .config/app.tsconfig.json を継承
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
│   └── generated/                  # ORM 等の自動生成物（手編集禁止）
├── __tests__/                      # 共用テスト資産（fixtures / support）※単体テストは隣接 *.test.ts(x)
├── e2e/                            # Playwright E2E テスト
├── .config/                        # architecture.ts / architecture.test.ts / jiku-docs.test.ts / tsconfig
├── prisma/                         # schema / migrations / typedSql / seed
├── infra/                          # Terraform / Pulumi（OIDC・環境分離）
├── docker/                         # 役割別 Dockerfile（非 root distroless）
├── doc/                            # Jiku (.jiku) 構造化ドキュメント正本
│   ├── index.jiku                  # 全体目次・SSoT 配置表・spec:// ハブ
│   ├── rules/                      # develop.jiku, tests.jiku, document.jiku
│   ├── spec/
│   │   ├── application/            # 業務仕様・画面・権限（*.jiku / permission_matrix 活用）
│   │   └── repository/             # architecture.jiku, testing.jiku, ci.jiku, security.jiku
│   ├── develop/                    # setup.jiku, 移行計画
│   ├── decisions/                  # ADR 群（*.jiku / decision_record ブロック）
│   ├── operations/                 # release.jiku, monitoring.jiku, batch/（runbook 活用）
│   └── reference/                  # 採用ライブラリ利用方針（*.jiku）
└── .github/
    ├── PULL_REQUEST_TEMPLATE.md
    └── workflows/                  # CI | ..., Dev | ..., Prd | ...`,
			en: `<repo>/
├── AGENTS.md                       # Thin pointer (4–10 lines linking to doc/rules/*.jiku)
├── README.md                       # Overview & local quickstart (GitHub Markdown)
├── package.json                    # Bun + --frozen-lockfile
├── bun.lock
├── .nvmrc
├── tsconfig.json                   # Extends .config/app.tsconfig.json
├── src/
│   ├── app/                        # Next.js App Router (URL & HTTP entrypoints only)
│   │   ├── (authentication)/       # Public / unauthenticated route group
│   │   ├── (authenticated)/        # Auth-required route group
│   │   └── (api)/                  # Route Handler JSON APIs (large payloads, strict validation)
│   ├── application/                # Authz, initial data loading, cross-feature useCases, actions, api
│   ├── features/
│   │   └── <feature>/              # Feature slice (component / form / overlay / view / server)
│   ├── shared/                     # Feature-agnostic UI, numbers, dates, validation, logging, config
│   ├── batch/                      # Isolated batch job entrypoints
│   └── generated/                  # Generated ORM/client outputs (never hand-edit)
├── __tests__/                      # Shared fixtures/support (colocate *.test.ts(x) next to source)
├── e2e/                            # Playwright E2E tests
├── .config/                        # architecture.ts, architecture.test.ts, jiku-docs.test.ts, tsconfigs
├── prisma/                         # schema, migrations, typedSql, seed
├── infra/                          # Terraform / Pulumi (OIDC, per-env isolation)
├── docker/                         # Role-specific Dockerfiles (non-root distroless)
├── doc/                            # Canonical structured Jiku (.jiku) docs
│   ├── index.jiku                  # Documentation index, SSoT registry & spec:// hub
│   ├── rules/                      # develop.jiku, tests.jiku, document.jiku
│   ├── spec/
│   │   ├── application/            # Business specs, screens, permissions (*.jiku / permission_matrix)
│   │   └── repository/             # architecture.jiku, testing.jiku, ci.jiku, security.jiku
│   ├── develop/                    # setup.jiku, migration plans
│   ├── decisions/                  # ADRs (*.jiku / decision_record blocks)
│   ├── operations/                 # release.jiku, monitoring.jiku, batch/ (runbook blocks)
│   └── reference/                  # Adopted library usage guides (*.jiku)
└── .github/
    ├── PULL_REQUEST_TEMPLATE.md
    └── workflows/                  # CI | ..., Dev | ..., Prd | ...`,
		},
		dependencyDiagram: {
			ja: `src/app  ──▶  src/application  ──▶  src/features  ──▶  src/shared
(app/ は URL・HTTP 入口専用。features/ 間の server 直接参照・repository 直呼び出しは禁止)`,
			en: `src/app  ──▶  src/application  ──▶  src/features  ──▶  src/shared
(app/ handles URL/HTTP entrypoints only; ban direct cross-feature server/ or repository imports)`,
		},
		layerRules: {
			ja: [
				"src/app → src/application → src/features → src/shared の一方向依存を .config/architecture.test.ts で強制する。",
				"features/ と application/ での useParams / useSearchParams 使用を禁止し、app/ で解釈して props 渡しにする。",
				"複数機能にまたがる処理は application/useCases/ へ集約し、feature 間の server/ 直参照を禁止する。",
				"公開 Server Actions は strictTuple で入口検証し、大容量データは bodySizeLimit を上げず Route Handler API へ分離する。",
				"Util / Utils 命名・生 console 呼び出しを禁止する。",
			],
			en: [
				"Enforce one-way src/app → src/application → src/features → src/shared via .config/architecture.test.ts.",
				"Ban useParams/useSearchParams inside features/ and application/; parse URL state in app/ and pass props.",
				"Coordinate cross-feature flows in application/useCases/; ban direct cross-feature server/ or repository imports.",
				"Validate public Server Actions with strictTuple; route large payloads to Route Handler APIs rather than raising bodySizeLimit.",
				"Ban Util/Utils naming and raw console calls (use Logger).",
			],
		},
		docLayout: {
			ja: [
				"ルート AGENTS.md / README.md のみ Markdown とし、doc/ 配下は Jiku (.jiku / @jiku-lang/jiku) で構造化管理する",
				"doc/index.jiku: 全体目次・SSoT マトリクス・各 .jiku への spec:// ハブ",
				"doc/rules/{develop,tests,document}.jiku: 開発・テスト・ドキュメント規約正本",
				"doc/spec/{application,repository}/*.jiku: 業務仕様（permission_matrix / use_case）・リポジトリ技術仕様",
				"doc/decisions/*.jiku: ADR 群（decision_record ブロックで代替案・トレードオフを記録）",
				"doc/operations/*.jiku: リリース・監視・バッチ運用手順（runbook ブロック活用）",
				"doc/reference/*.jiku: 採用ライブラリの利用方針（.config/jiku-docs.test.ts で構文・Lint・spec:// 参照を自動検証）",
			],
			en: [
				"Keep root AGENTS.md and README.md in Markdown; author all structured docs under doc/ in Jiku (.jiku / @jiku-lang/jiku)",
				"doc/index.jiku: Documentation index, SSoT matrix & spec:// hub",
				"doc/rules/{develop,tests,document}.jiku: Canonical engineering, testing & doc policies",
				"doc/spec/{application,repository}/*.jiku: Business specs (permission_matrix / use_case) & repository technical specs",
				"doc/decisions/*.jiku: ADRs using decision_record blocks to record alternatives & trade-offs",
				"doc/operations/*.jiku: Release, monitoring, and batch runbooks (runbook blocks)",
				"doc/reference/*.jiku: Adopted library usage guides (verified in CI via .config/jiku-docs.test.ts for syntax, lint, and spec:// refs)",
			],
		},
		toolchain: [
			"Bun (pinned) + Node.js (.nvmrc) + Next.js App Router + React",
			"TypeScript (strict + noUnused*) + Biome or Bun built-in Oxlint/Format",
			"Jiku (@jiku-lang/jiku — structured .jiku specs, lint & spec:// ref checks)",
			"Valibot (strictObject / strictTuple) + Prisma or Drizzle + Better Auth",
			"Vitest (Unit + DB Integration) + Playwright (Real-DB E2E)",
			"Terraform or Pulumi + GitHub Actions OIDC + 40-char SHA pinned actions",
		],
		agentsMdTemplate: {
			ja: `# 開発時の参照先

作業を始める前に、以下の Jiku（\`.jiku\`）正本を読み、従ってください。

- [ドキュメント一覧](doc/index.jiku)
- [開発ルール](doc/rules/develop.jiku)
- [テストルール](doc/rules/tests.jiku)
- [ドキュメント管理ルール](doc/rules/document.jiku)
- [ソースアーキテクチャ](doc/spec/repository/architecture.jiku)

各ルールの正本はリンク先の \`.jiku\` ファイルです。このファイルには詳細を重複して記載しません。`,
			en: `# Engineering Entrypoint

Before starting work, read and follow these canonical Jiku (\`.jiku\`) guides:

- [Documentation Index](doc/index.jiku)
- [Development Rules](doc/rules/develop.jiku)
- [Testing Rules](doc/rules/tests.jiku)
- [Documentation Rules](doc/rules/document.jiku)
- [Source Architecture](doc/spec/repository/architecture.jiku)

Do not duplicate detailed rules here; treat the linked \`.jiku\` documents as the single source of truth.`,
		},
		verificationChecklist: {
			ja: [
				"実装変更と同一 PR で doc/spec/*.jiku の該当仕様書を更新し、Jiku 構文・Lint・spec:// 参照エラー 0 件を確認する",
				"lint / format / tsc / architecture.test.ts / jiku-docs.test.ts / Unit / DB Integration を実行する",
				"認証・認可が関わる変更は権限マトリクス 4 ケースと拒否時副作用ゼロを確認する",
				"バグ修正は修正前コードで失敗する再現テストを追加し PR に明記する",
				"PR 作成後に独立 AI 差分レビュー・CI 確認・修正ループを完了してから Ready にする",
			],
			en: [
				"Update affected doc/spec/*.jiku documents in the same PR as code changes and confirm 0 Jiku syntax/lint/spec:// ref errors",
				"Run lint, format, tsc, architecture.test.ts, jiku-docs.test.ts, unit, and DB integration tests",
				"Verify the 4-case authorization matrix and zero side effects on rejection for auth-sensitive operations",
				"For bug fixes, confirm the regression test fails pre-fix and record this in the PR",
				"Complete independent AI diff review and green CI before marking the PR Ready for review",
			],
		},
	},
	{
		type: "cloudflare-workers-service",
		uri: "kyosuke://blueprints/cloudflare-workers-service",
		title: {
			ja: "単体 Cloudflare Workers / MCP サービス構成",
			en: "Standalone Cloudflare Workers / MCP Service",
		},
		summary: {
			ja: "Hono + Bun + Cloudflare Workers で軽量 API・Web・リモート MCP サーバーを構築し、Jiku (.jiku) ドキュメントをビルド時プリレンダリングで配信するシンプルな 4 層構成（KKyosuke/service/* 型）。",
			en: "Lean 4-layer Hono + Bun + Cloudflare Workers layout for personal web apps, APIs, and remote MCP servers with build-time Jiku (.jiku) pre-rendering (KKyosuke/service/* pattern).",
		},
		whenToUse: {
			ja: "単一の Workers サービス・リモート MCP サーバー・軽量 Web サイトや Webhook API を過剰な抽象化なしで作るとき。",
			en: "When building a focused Cloudflare Worker, remote MCP server, lightweight SSR site, or webhook API without monorepo overhead.",
		},
		directoryTree: {
			ja: `<repo>/ (またはモノレポ内の <service>/)
├── AGENTS.md                       # 薄い入口（README.md と doc/index.jiku へのポインタ）
├── README.md                       # 概要・エンドポイント・ローカル開発・シークレット・デプロイ
├── doc/                            # Jiku (.jiku) 構造化ドキュメント正本（モノレポ時はルート docs/**/*.jiku）
│   ├── index.jiku                  # 全体目次・spec:// ハブ
│   ├── architecture.jiku           # ルート構成・レイヤー境界・環境変数
│   └── operations.jiku             # デプロイ・シークレット・監視ランブック
├── tools/jiku/                     # Jiku 構文・Lint・参照検証＋ビルド時プリレンダリング（Worker へ配信時）
├── index.ts                        # Hono ルーティング・CORS・認証ミドルウェア・Worker export
├── wrangler.toml                   # [[rules]] Text バンドル（.css / .txt / .sh 等）
├── biome.json                      # タブインデント・ダブルクォート・import 自動整列
├── package.json                    # build / test / check / check:ci / deploy:prod
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── .bun-version / .nvmrc
├── src/
│   ├── config/                     # 定数・環境変数解決（Workers バインディング優先 + process.env ガード）
│   ├── handlers/                   # HTTP リクエスト検証・レスポンス整形
│   ├── mcp/ or services/           # ユースケース・MCP tools/prompts/resources/server
│   ├── data/ or datasource/        # プリレンダリング済み Jiku JSON・DB / KV / 外部 API 境界
│   ├── generated/                  # tools/jiku による自動生成物（HTML/CSS/runtime/JSON・手編集禁止）
│   ├── lib/                        # 認証（定数時間比較）・HTML エスケープ等の純粋境界ロジック
│   └── views/                      # HTML テンプレート・CSS アセット（jiku-bridge.css 含む）
└── tests/                          # Unit / Architecture / Scenario / E2E テスト（bun test）`,
			en: `<repo>/ (or <service>/ inside a monorepo)
├── AGENTS.md                       # Thin pointer to README.md & doc/index.jiku
├── README.md                       # Overview, endpoints, local dev, secrets, deploy runbook
├── doc/                            # Canonical Jiku (.jiku) docs (or repo-root docs/**/*.jiku in monorepos)
│   ├── index.jiku                  # Documentation index & spec:// hub
│   ├── architecture.jiku           # Routes, layer boundaries & env bindings
│   └── operations.jiku             # Deploy, secrets & monitoring runbook
├── tools/jiku/                     # Jiku lint/ref verification + build-time pre-renderer (when serving docs)
├── index.ts                        # Hono router, CORS, auth middleware, Worker default export
├── wrangler.toml                   # [[rules]] Text bundling for .css / .txt / .sh
├── biome.json                      # Tabs, double quotes, sorted imports
├── package.json                    # build / test / check / check:ci / deploy:prod
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── .bun-version / .nvmrc
├── src/
│   ├── config/                     # Constants & env resolution (Workers bindings + guarded process.env)
│   ├── handlers/                   # HTTP validation & response formatting
│   ├── mcp/ or services/           # Use cases / MCP tools, prompts, resources, server
│   ├── data/ or datasource/        # Pre-rendered Jiku JSON, DB / KV / external API I/O
│   ├── generated/                  # Build-time tools/jiku outputs (HTML/CSS/runtime/JSON; never hand-edit)
│   ├── lib/                        # Pure boundary helpers (constant-time auth, HTML escaping, etc.)
│   └── views/                      # HTML templates & CSS assets (incl. jiku-bridge.css)
└── tests/                          # Unit, architecture, scenario & E2E tests (bun test)`,
		},
		dependencyDiagram: {
			ja: "index.ts ──▶ src/handlers/ ──▶ src/{mcp,views,services}/ ──▶ src/{data,datasource}/ ──▶ src/{lib,config}/ ──▶ shared/",
			en: "index.ts ──▶ src/handlers/ ──▶ src/{mcp,views,services}/ ──▶ src/{data,datasource}/ ──▶ src/{lib,config}/ ──▶ shared/",
		},
		layerRules: {
			ja: [
				"index.ts / handlers/ はリクエスト検証・認証・HTTP 整形に徹し、業務ロジックを直接書かない。",
				"process.env 参照時は typeof process !== 'undefined' でガードし、Cloudflare Workers バインディングを優先する。",
				"Jiku (.jiku) を Web / MCP へ配信する場合は @jiku-lang/jiku を Worker ランタイムに含めず、tools/jiku/ でビルド時プリレンダリングして src/generated/（および複数サービス共有時は shared/generated/）へ出力する。",
				"CSS / JS テキスト資産（.css / .txt / .sh）は with { type: 'text' } と wrangler.toml [[rules]] で Bun と Workers の両方から単一ソース読込する。",
				"トークン比較は定数時間比較を行い、秘密情報をコード・設定・ヘルスチェック・ログへ露出させない。",
			],
			en: [
				"Limit index.ts and handlers/ to request validation, auth, and HTTP wiring; keep business logic out.",
				"Guard process.env access with typeof process !== 'undefined' and prioritize Cloudflare Worker bindings.",
				"When serving Jiku (.jiku) docs from Workers, keep @jiku-lang/jiku out of runtime bundles; pre-render at build time via tools/jiku/ into src/generated/ (or shared/generated/ across services).",
				"Load text assets (.css, .txt, .sh) via `with { type: 'text' }` + wrangler.toml `[[rules]]` so Bun and Workers share one source.",
				"Use constant-time token comparison and never leak secrets into code, configs, health responses, or logs.",
			],
		},
		docLayout: {
			ja: [
				"サービス README.md（Markdown）: 概要・エンドポイント・ローカル開発・環境変数/シークレット・デプロイ手順",
				"doc/{index,architecture,operations}.jiku: 設計・レイヤー境界・運用ランブックの Jiku 正本",
				"複数サービス共有時（例: Web + MCP）はリポジトリルートの docs/**/*.jiku を唯一正本とし、tools/jiku/ のプリレンダリング＋ドリフト検査 CI で同期する",
			],
			en: [
				"Service README.md (Markdown): Overview, endpoints, local dev commands, env vars/secrets, deploy runbook",
				"doc/{index,architecture,operations}.jiku: Canonical Jiku architecture & operational runbooks",
				"When shared across services (e.g., Web + MCP), keep repo-root docs/**/*.jiku as SSoT and sync via tools/jiku/ build-time pre-rendering + drift CI",
			],
		},
		toolchain: [
			"Bun + Hono + Zod or Valibot (closed boundary validation)",
			"TypeScript (strict + noUnused*) + Biome (biome ci .)",
			"Jiku (@jiku-lang/jiku via tools/jiku/ build-time pre-render & drift check)",
			"Cloudflare Workers + Wrangler",
			"bun test (unit, architecture, scenario, E2E + mutation testing)",
		],
		agentsMdTemplate: {
			ja: `# 開発時の入口

作業前に以下を確認してください。

- サービス概要・検証コマンド: [README.md](README.md)
- 設計・運用正本（Jiku）: [doc/index.jiku](doc/index.jiku), [doc/architecture.jiku](doc/architecture.jiku)
- 開発規約・プレイブック: \`mcp-kyosuke\`（\`get_development_playbook\` / \`get_guideline\`）

## 必須検証
\`bun run build && bun test && bun run check:ci\`（および \`.jiku\` 更新時は \`tools/jiku\` の \`bun run verify\`）を通過させてから PR を作成する。`,
			en: `# Engineering Entrypoint

Before making changes, check:

- Service overview & commands: [README.md](README.md)
- Architecture & ops specs (Jiku): [doc/index.jiku](doc/index.jiku), [doc/architecture.jiku](doc/architecture.jiku)
- Engineering playbook & rules: \`mcp-kyosuke\` (\`get_development_playbook\` / \`get_guideline\`)

## Mandatory Verification
Pass \`bun run build && bun test && bun run check:ci\` (and \`bun run verify\` in \`tools/jiku\` when \`.jiku\` docs change) before opening a PR.`,
		},
		verificationChecklist: {
			ja: [
				"正常系に加えて 401 / 400 / 404 / 405・フォールバック動作を bun test でカバー",
				"bun run build (tsc --noEmit) / bun test / bun run check:ci (biome ci .) / wrangler deploy --dry-run が全通過",
				"Jiku (.jiku) 更新時は tools/jiku の bun run verify（構文・Lint・spec:// 参照・生成物ドリフト 0）を通過",
				"秘密情報がレスポンスやログに漏れないことをテストで検証",
				"Draft PR → 独立 AI 差分レビュー → CI Green → Ready → Squash Merge",
			],
			en: [
				"Cover happy paths plus 401 / 400 / 404 / 405 and fallback behavior in bun test",
				"Pass bun run build (tsc --noEmit), bun test, bun run check:ci (biome ci .), and wrangler deploy --dry-run",
				"When .jiku docs change, pass tools/jiku bun run verify (0 syntax, lint, broken spec:// ref, or artifact drift errors)",
				"Assert secrets never leak in responses or logs",
				"Draft PR → independent AI diff review → green CI → Ready → Squash Merge",
			],
		},
	},
	{
		type: "rust-cli",
		uri: "kyosuke://blueprints/rust-cli",
		title: {
			ja: "Rust CLI / TUI（単一クレート小型 tora 型 / Workspace 大規模 usagi 型）",
			en: "Rust CLI / TUI (Single-Crate tora Pattern / Workspace usagi Pattern)",
		},
		summary: {
			ja: "開発環境の自動隔離・純粋ドメイン＋合成ルート分離・AST アーキテクチャテスト・Jiku (.jiku) 仕様正本・100% カバレッジ＆ミューテーションテストを備えた Rust CLI/TUI 構成。",
			en: "Rust CLI/TUI architecture with automatic dev-state isolation, pure domain + composition root separation, AST boundary tests, Jiku (.jiku) specs, and mutation testing.",
		},
		whenToUse: {
			ja: "高速・軽量な開発者 CLI や並列エージェント TUI・運用ツールを Rust 2024 で構築するとき。",
			en: "When building fast, self-contained developer CLIs, ops tools, or parallel agent TUIs in Rust 2024.",
		},
		directoryTree: {
			ja: `# 大規模（複数実行面: Cargo Workspace + 合成ルート — 公開 OSS usagi 型）
# ※ 小型単一 CLI（公開 OSS tora 型）の場合は crates/ を作らず src/<domain>/*.rs + docs/*.jiku + scripts/check.sh に簡素化
<repo>/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # 完全同一の薄いポインタ（@.agents/workflow.md 等）
├── README.md                       # 概要・インストール・最短クイックスタート（GitHub Markdown）
├── Cargo.toml                      # Workspace + workspace lints (all + pedantic)
├── rust-toolchain.toml             # 日付固定ツールチェーン
├── lefthook.yml                    # pre-commit (guard-root / branch-name / fmt) + commit-msg
├── .cargo/
│   ├── config.toml                 # runner = ["./scripts/run-dev.sh"] 等で開発環境を隔離
│   └── mutants.toml                # cargo-mutants 除外設定（tests / Display / Debug）
├── src/
│   ├── main.rs                     # 合成ルート（Composition Root）
│   └── runtime/                    # 実 IO（PTY / signal / flock / 実 git）を閉じ込める
├── crates/
│   ├── core/                       # 共通 domain（IO 禁止） / usecase / infrastructure
│   ├── daemon/                     # 常駐サーバ面
│   ├── tui/                        # TUI 面（純粋 reducer + views/widgets/layouts）
│   └── cli/                        # CLI + MCP サーバ面
├── tests/
│   ├── architecture.rs             # syn AST によるクレート・層境界・heavy E2E ロック強制
│   └── support/                    # 隔離 fixture・プロセス回収ヘルパー
├── scripts/
│   ├── check.sh                    # ローカル・CI・リリース共通の単一検証スクリプト（Jiku 検証含む）
│   ├── run-dev.sh                  # HOME / 設定を .cache/dev/ へ強制隔離
│   ├── coverage.sh                 # カバレッジ 100% 検証 SSoT
│   ├── mutants.sh                  # cargo mutants --in-diff 実行ラッパー
│   ├── recommend-tests.sh          # 差分推奨テスト判定（未知パスは --workspace へ fail-safe）
│   └── tests/                      # スクリプト自身の自動テスト
└── document/                       # Jiku (.jiku) 仕様正本（現在ビルド準拠）
    ├── index.jiku                  # 全体目次・spec:// ハブ
    ├── 01-overview.jiku .. 06-conventions.jiku  # 現在ビルドで動く仕様のみ（未実装構想・進捗絵文字禁止）
    └── proposals/                  # 設計提案・採用理由（*.jiku / decision_record・Status / Baseline 明記）`,
			en: `# Large (Multi-surface Cargo Workspace + Composition Root — public OSS usagi pattern)
# Note: For small single-binary CLIs (public OSS tora pattern), skip crates/ and use src/<domain>/*.rs + docs/*.jiku + scripts/check.sh
<repo>/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Identical thin pointers (@.agents/workflow.md, etc.)
├── README.md                       # Overview, install & shortest quickstart (GitHub Markdown)
├── Cargo.toml                      # Workspace + workspace lints (all + pedantic)
├── rust-toolchain.toml             # Date-pinned toolchain
├── lefthook.yml                    # pre-commit (guard-root / branch-name / fmt) + commit-msg
├── .cargo/
│   ├── config.toml                 # runner = ["./scripts/run-dev.sh"] isolates dev state
│   └── mutants.toml                # cargo-mutants exclusions (tests / Display / Debug)
├── src/
│   ├── main.rs                     # Composition root
│   └── runtime/                    # Real I/O (PTY, signals, flock, real git)
├── crates/
│   ├── core/                       # Pure domain (zero I/O) / usecase / infrastructure
│   ├── daemon/                     # Background server surface
│   ├── tui/                        # TUI surface (pure reducer + views/widgets/layouts)
│   └── cli/                        # CLI + MCP server surface
├── tests/
│   ├── architecture.rs             # syn AST enforcement of crate/layer boundaries & E2E locks
│   └── support/                    # Isolated fixtures & exact process cleanup helpers
├── scripts/
│   ├── check.sh                    # Single verification script shared across local/CI/release (incl. Jiku check)
│   ├── run-dev.sh                  # Redirects HOME/config into .cache/dev/
│   ├── coverage.sh                 # 100% coverage enforcement SSoT
│   ├── mutants.sh                  # cargo mutants --in-diff wrapper
│   ├── recommend-tests.sh          # Diff-aware test selector (fails safe to --workspace)
│   └── tests/                      # Automated unit tests for shell/python scripts
└── document/                       # Canonical Jiku (.jiku) specs (current-build truth)
    ├── index.jiku                  # Documentation index & spec:// hub
    ├── 01-overview.jiku .. 06-conventions.jiku  # Current-build canonical specs only (no roadmap/WIP emoji)
    └── proposals/                  # Design proposals & decision history (*.jiku / decision_record + Status / Baseline SHA)`,
		},
		dependencyDiagram: {
			ja: `src/{main.rs,runtime/} (Composition Root)
   ├──▶ crates/cli    ──┐
   ├──▶ crates/tui    ──┼──▶ crates/core (presentation → usecase → domain ← infrastructure)
   └──▶ crates/daemon ──┘
(cli / tui / daemon 間の相互依存は rustc + tests/architecture.rs で二重禁止)`,
			en: `src/{main.rs,runtime/} (Composition Root)
   ├──▶ crates/cli    ──┐
   ├──▶ crates/tui    ──┼──▶ crates/core (presentation → usecase → domain ← infrastructure)
   └──▶ crates/daemon ──┘
(Cross-imports between cli / tui / daemon are forbidden by both rustc and tests/architecture.rs)`,
		},
		layerRules: {
			ja: [
				"実行面（daemon / tui / cli）ごとにクレートを分離し、相互依存を rustc と tests/architecture.rs（syn AST）で二重禁止する。",
				"core の domain 層には実 IO（PTY / git / FS / ネットワーク）を持ち込まず、実 IO はルート src/runtime/ へ閉じ込める。",
				"開発・テスト実行が本番 $HOME や実クラウド設定に触れないよう、.cargo/config.toml runner または local 既定ビルドで強制隔離する。",
				"ユーザー設定ファイルの更新は管理ブロックのみ同一ディレクトリ一時ファイル＋atomic rename で行う。",
				"#[allow(...)] には必ず理由コメントを付け、coverage 除外は allowlist（owner / expires / tests）＋ budget で台帳管理する。",
			],
			en: [
				"Separate execution surfaces (daemon / tui / cli) into distinct crates and forbid cross-imports via both rustc and tests/architecture.rs (syn AST).",
				"Keep core/domain completely free of real I/O (PTY, git, filesystem, network); isolate real I/O in root src/runtime/.",
				"Prevent dev/test runs from touching real $HOME or cloud configs via .cargo/config.toml runner or isolated local build mode.",
				"Patch user config files only inside managed marker blocks via same-directory temp file + atomic rename.",
				"Require reason comments on every #[allow(...)], and track any #[coverage(off)] exceptions in an expiring allowlist + budget.",
			],
		},
		docLayout: {
			ja: [
				"AGENTS.md / CLAUDE.md / GEMINI.md & README.md: Markdown（同一内容の薄いポインタ＋GitHub 入口）",
				".agents/workflow.md: worktree 隔離・Draft PR・サブエージェントレビュー最大 3 回の作業手順",
				"document/index.jiku & document/01..06-*.jiku（小型 CLI は docs/*.jiku）: Jiku (.jiku / @jiku-lang/jiku) による現在ビルド仕様正本（記載＝実装済み）",
				"document/proposals/*.jiku: decision_record ブロック等を用いた設計履歴と採用理由",
			],
			en: [
				"AGENTS.md / CLAUDE.md / GEMINI.md & README.md: Markdown (identical thin pointers + GitHub landing page)",
				".agents/workflow.md: Worktree isolation, Draft PR, and max-3-round subagent review loop",
				"document/index.jiku & document/01..06-*.jiku (or docs/*.jiku for small CLIs): Canonical current-build specs in Jiku (.jiku / @jiku-lang/jiku; documented = shipped)",
				"document/proposals/*.jiku: Design proposals & decision history (using decision_record blocks)",
			],
		},
		toolchain: [
			"Rust 2024 + date-pinned rust-toolchain.toml",
			"cargo fmt + cargo clippy --workspace --all-targets -- -D warnings (all + pedantic)",
			"cargo nextest + cargo-mutants (--in-diff) + LLVM coverage 100% + allowlist/budget",
			"Jiku (@jiku-lang/jiku — .jiku spec lint & spec:// ref checks) + lychee link check",
			"lefthook (guard-root / branch-name / fmt / commit-msg)",
			"GitHub Actions (40-char SHA pinned + policy lint + automated release PR flow)",
		],
		agentsMdTemplate: {
			ja: `# AGENTS.md

本リポジトリで作業する際は、次の手順書・Jiku（\`.jiku\`）規約正本に従うこと。要点はここで繰り返さない（重複によるドリフトを避けるため）。

@.agents/workflow.md
@document/index.jiku
@document/06-conventions.jiku`,
			en: `# AGENTS.md

Follow the canonical workflow and Jiku (\`.jiku\`) engineering conventions linked below. Do not duplicate rules here to prevent drift.

@.agents/workflow.md
@document/index.jiku
@document/06-conventions.jiku`,
		},
		verificationChecklist: {
			ja: [
				"root ワークスペースを直接編集せず隔離 worktree / ブランチで作業",
				"cargo fmt --check / cargo clippy --workspace --all-targets -- -D warnings / 推奨テスト（または全テスト）を通過",
				"tests/architecture.rs・スクリプトテスト（scripts/tests/）・Jiku 仕様検証（構文・Lint・spec:// 参照）・リンク検査（lychee）を通過",
				"変更ロジックに対し cargo mutants --in-diff で生存ミュータントを駆除",
				"Draft PR → 独立レビュー（最大 3 回）→ CI Green → Ready for review → Squash Merge",
			],
			en: [
				"Work in an isolated worktree or feature branch; never edit a managed coordinator root directly",
				"Pass cargo fmt --check, cargo clippy --workspace --all-targets -- -D warnings, and recommended/workspace tests",
				"Pass tests/architecture.rs, scripts/tests/, Jiku spec checks (syntax, lint, spec:// refs), and lychee link checks",
				"Run cargo mutants --in-diff on changed logic and eliminate surviving mutants",
				"Draft PR → independent review (max 3 rounds) → green CI → Ready for review → Squash Merge",
			],
		},
	},
	{
		type: "ts-library",
		uri: "kyosuke://blueprints/ts-library",
		title: {
			ja: "TypeScript ライブラリ / DSL（外部依存ゼロコア 4 層構成）",
			en: "TypeScript Library / DSL (Zero-Dep Core 4-Layer Blueprint)",
		},
		summary: {
			ja: "外部依存ゼロの純粋コア層＋プロトコル/パック層＋ツール/レンダラー層を厳格分離し、Jiku (.jiku) 設計・レビューガイド、適合テスト、細粒度 exports、自前ミューテーションで品質を保証する構成。",
			en: "Strict 4-layer library/DSL architecture with a zero-dependency core, protocol/pack layers, Jiku (.jiku) engineering docs, granular exports, conformance suites, and custom mutation testing.",
		},
		whenToUse: {
			ja: "複数プロダクトから参照する DSL・パーサー・共通 SDK・レンダリング基盤を最小依存かつ長期保守可能な仕様付きで作るとき。",
			en: "When authoring a reusable DSL, parser, schema engine, or shared SDK with formal specs and minimal runtime dependencies.",
		},
		directoryTree: {
			ja: `<repo>/
├── AGENTS.md                       # 薄い入口（docs/index.jiku・spec/ へのポインタ）
├── README.md / README.jp.md / README.en.md
├── package.json                    # 細粒度 exports + sideEffects: false + pinned bun
├── bun.lock
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── src/
│   ├── core/                       # Layer 1: 外部依存ゼロの字句/構文解析・AST・正規形整形・Diff
│   ├── specs/                      # Layer 2-3: プロトコル・相互独立パック・マニフェスト合成
│   ├── tools/                      # Layer 4: CLI（fmt / lint / convert / lsp）
│   └── renderer/                   # Layer 4: SSR / DOM レンダラー・図表レンダラー
├── spec/                           # 規範仕様書（*.jiku 標準。DSL 自身の初期文法仕様など中立テキストが必要な場合のみ *.md）
│   ├── grammar.jiku / layers.jiku / governance.jiku / rationale.jiku
│   ├── document.schema.json        # Valibot スキーマからの自動生成物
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
└── .github/workflows/check.yml     # typecheck → test → mutation → browser E2E 一気通貫 CI`,
			en: `<repo>/
├── AGENTS.md                       # Thin pointer to docs/index.jiku & spec/
├── README.md / README.jp.md / README.en.md
├── package.json                    # Granular exports + sideEffects: false + pinned bun
├── bun.lock
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── src/
│   ├── core/                       # Layer 1: zero-dep lexer/parser, AST, canonical formatter, diff
│   ├── specs/                      # Layer 2-3: protocol, isolated packs, manifest composition
│   ├── tools/                      # Layer 4: CLI (fmt / lint / convert / lsp)
│   └── renderer/                   # Layer 4: SSR / DOM & diagram renderers
├── spec/                           # Normative specs (*.jiku default; use language-neutral *.md only when bootstrapping a standalone grammar)
│   ├── grammar.jiku / layers.jiku / governance.jiku / rationale.jiku
│   ├── document.schema.json        # Auto-generated from Valibot schema definitions
│   └── conformance/                # Language-neutral conformance suites by layer (JSON)
├── docs/                           # Structured Jiku (.jiku) engineering & review guides
│   ├── index.jiku                  # Documentation index & spec:// hub
│   ├── architecture.jiku           # Layer architecture, DAG & public exports policy
│   └── layer-review-guide.jiku     # Practical PR layer review guide shared by humans & AI
├── test/
│   ├── code-health.test.ts         # Exhaustive file layer map, DAG, zero cycles, no unused exports
│   ├── boundaries.test.ts          # Enforces zero external deps in core/ via Bun.Transpiler
│   ├── layer-guards.test.ts        # Frozen L1 syntax, manifest parity, closed schemas
│   ├── spec-docs.test.ts           # Jiku syntax/lint/spec:// refs, normative purity & diagnostic parity
│   └── mutation.test.ts            # Alerts when refactoring orphans a mutation target
├── scripts/
│   ├── mutation.ts                 # Custom mutation runner (0 survived enforced)
│   └── browser-e2e.ts              # Zero-dep CDP real-browser rendering checks
└── .github/workflows/check.yml     # Single-pipeline typecheck → test → mutation → browser E2E`,
		},
		dependencyDiagram: {
			ja: "Layer 4 (src/tools, src/renderer) ──▶ Layer 3 (packs & composition) ──▶ Layer 2 (protocol) ──▶ Layer 1 (src/core: zero deps)",
			en: "Layer 4 (src/tools, src/renderer) ──▶ Layer 3 (packs & composition) ──▶ Layer 2 (protocol) ──▶ Layer 1 (src/core: zero deps)",
		},
		layerRules: {
			ja: [
				"Layer 1（src/core/）は外部依存ゼロを維持し、boundaries.test.ts で自動検査する。",
				"Layer 3 の独立パック間の横結合（pack-to-pack import）と循環依存を code-health.test.ts で禁止する。",
				"1 記法原則を守り、別名キーや暗黙の ?? フォールバック・後方互換エイリアスを持ち込まない。",
				"すべての固定オブジェクトを閉構造（strictObject）とし、package.json#exports で軽量サブパスを分離する。",
				"仕様改訂は「規範文案・適合テスト・参照実装・CHANGELOG」を 1 PR に同時採択する。",
			],
			en: [
				"Keep Layer 1 (src/core/) strictly zero-dependency, enforced automatically by boundaries.test.ts.",
				"Ban lateral imports between Layer 3 packs and any circular dependencies via code-health.test.ts.",
				"Follow the single-notation principle: reject alias keys, silent ?? fallbacks, and unnecessary compatibility shims.",
				"Use closed schemas (strictObject) and granular package.json#exports subpaths for tree-shaking.",
				"Adopt spec changes atomically in one PR containing normative text, conformance tests, reference implementation, and CHANGELOG.",
			],
		},
		docLayout: {
			ja: [
				"ルート AGENTS.md / README*.md のみ Markdown とし、docs/・spec/ の構造化文書は Jiku (.jiku / @jiku-lang/jiku) を標準とする（DSL 自身の自己ブートストラップ時のみ言語中立 Markdown を許容）",
				"docs/{index,architecture,layer-review-guide}.jiku: 層設計・DAG・人と AI 共通の PR レイヤー判定ガイド",
				"spec/{grammar,layers,governance,rationale}.jiku: RFC 2119 準拠の規範仕様・非目標・判断見直し条件（decision_record 活用）",
				"test/spec-docs.test.ts で Jiku 構文/Lint/spec:// 参照と診断コードの双方向網羅を自動検証する",
			],
			en: [
				"Keep root AGENTS.md and README*.md in Markdown; author structured docs under docs/ and spec/ in Jiku (.jiku / @jiku-lang/jiku) by default (language-neutral Markdown allowed only when bootstrapping a standalone grammar)",
				"docs/{index,architecture,layer-review-guide}.jiku: Layer architecture, DAG, and practical PR review guide shared by humans and AI",
				"spec/{grammar,layers,governance,rationale}.jiku: RFC 2119 normative specs, non-goals, and revisit criteria (using decision_record blocks)",
				"Verify Jiku syntax/lint/spec:// refs and diagnostic parity automatically via test/spec-docs.test.ts",
			],
		},
		toolchain: [
			"Bun (pinned + bun test) + TypeScript (strict + noUncheckedIndexedAccess + noUnused*)",
			"Jiku (@jiku-lang/jiku — devDependency for .jiku spec lint & spec:// ref checks, kept out of runtime core/)",
			"Minimal runtime deps (Valibot + @valibot/to-json-schema)",
			"Automated architecture/boundary/spec-sync tests + custom mutation runner",
			"Zero-dependency CDP browser E2E + single-job full CI",
		],
		agentsMdTemplate: {
			ja: `# 開発時の入口

変更・レビューの前に以下の Jiku（\`.jiku\`）正本を必ず確認してください。

- ドキュメント一覧・アーキテクチャ全体像: [docs/index.jiku](docs/index.jiku), [docs/architecture.jiku](docs/architecture.jiku)
- レイヤーレビュー実践ガイド: [docs/layer-review-guide.jiku](docs/layer-review-guide.jiku)
- 規範仕様・設計理由: [spec/layers.jiku](spec/layers.jiku), [spec/rationale.jiku](spec/rationale.jiku)

## 必須原則
- 仕様変更は規範・適合テスト・参照実装を 1 PR で同時採択する。
- typecheck / 全テスト（code-health, boundaries, layer-guards, spec-docs）/ mutation test を全通過させる。`,
			en: `# Engineering Entrypoint

Before editing or reviewing, read these canonical Jiku (\`.jiku\`) docs:

- Doc index & architecture overview: [docs/index.jiku](docs/index.jiku), [docs/architecture.jiku](docs/architecture.jiku)
- Layer review guide: [docs/layer-review-guide.jiku](docs/layer-review-guide.jiku)
- Normative specs & rationale: [spec/layers.jiku](spec/layers.jiku), [spec/rationale.jiku](spec/rationale.jiku)

## Mandatory Principles
- Ship normative text, conformance tests, and reference implementation together in one PR.
- Pass typecheck, all guard tests (code-health, boundaries, layer-guards, spec-docs), and mutation tests.`,
		},
		verificationChecklist: {
			ja: [
				"typecheck / bun test（全アーキテクチャ・Jiku 仕様同期・適合テスト含む）を通過",
				"ミューテーションテストで生存ミュータント 0 件を確認",
				"ホストアプリ側の統合互換に影響がないことを確認",
				"独立 AI 差分レビュー（層ルール照合）→ 修正・再検証 → Squash Merge",
			],
			en: [
				"Pass typecheck and bun test (including all architecture, Jiku spec-sync, and conformance tests)",
				"Confirm 0 surviving mutants in the mutation suite",
				"Verify integration compatibility with downstream host applications",
				"Complete independent AI diff review against layer rules → fix & re-verify → Squash Merge",
			],
		},
	},
] as const;

export function getProjectBlueprint(
	type: ProjectBlueprintType,
): ProjectBlueprint {
	const found = PROJECT_BLUEPRINTS.find((bp) => bp.type === type);
	if (!found) {
		throw new Error(`Unknown project blueprint: ${type}`);
	}
	return found;
}

export function renderProjectBlueprintMarkdown(
	type: ProjectBlueprintType,
	lang: SupportedLang = DEFAULT_LANG,
): string {
	const bp = getProjectBlueprint(type);
	const isEn = lang === "en";

	return [
		`# ${bp.title[lang]}`,
		"",
		bp.summary[lang],
		"",
		isEn ? "## When to Choose This Blueprint" : "## この構成を選ぶケース",
		bp.whenToUse[lang],
		"",
		isEn ? "## Standard Directory Structure" : "## 標準ディレクトリ構成",
		"```text",
		bp.directoryTree[lang],
		"```",
		"",
		isEn ? "## Layer Dependency Direction (DAG)" : "## レイヤー依存方向（DAG）",
		"```text",
		bp.dependencyDiagram[lang],
		"```",
		"",
		isEn ? "## Mandatory Boundary & Naming Rules" : "## 必須の境界・命名ルール",
		...bp.layerRules[lang].map((rule) => `- ${rule}`),
		"",
		isEn ? "## Standard `doc/` Organization" : "## `doc/` 標準構成",
		...bp.docLayout[lang].map((item) => `- ${item}`),
		"",
		isEn ? "## Recommended Toolchain" : "## 推奨ツールチェーン",
		...bp.toolchain.map((tool) => `- ${tool}`),
		"",
		isEn
			? "## Starter `AGENTS.md` Template (Thin Entrypoint)"
			: "## そのまま使える `AGENTS.md` 薄型入口テンプレート",
		"```markdown",
		bp.agentsMdTemplate[lang],
		"```",
		"",
		isEn
			? "## Mandatory Verification & PR Checklist"
			: "## 必須の検証・PR チェックリスト",
		...bp.verificationChecklist[lang].map((item) => `- [ ] ${item}`),
	].join("\n");
}

export function renderAllProjectBlueprintsMarkdown(
	lang: SupportedLang = DEFAULT_LANG,
): string {
	const isEn = lang === "en";
	const toc = PROJECT_BLUEPRINTS.map(
		(bp) => `- \`${bp.type}\`: ${bp.title[lang]} — ${bp.whenToUse[lang]}`,
	).join("\n");
	const sections = PROJECT_BLUEPRINTS.map((bp) =>
		renderProjectBlueprintMarkdown(bp.type, lang),
	).join("\n\n---\n\n");

	return [
		isEn
			? "# Project Directory Blueprints (All 5 Types)"
			: "# 標準プロジェクトブループリント一覧（全 5 種）",
		"",
		isEn
			? "> Generated from `service/shared/blueprints.ts` (SSoT)."
			: "> `service/shared/blueprints.ts`（単一正本）から自動生成されています。",
		"",
		isEn ? "## Quick Selection Guide" : "## プロジェクト種別の選び方",
		toc,
		"",
		"---",
		"",
		sections,
		"",
	].join("\n");
}
