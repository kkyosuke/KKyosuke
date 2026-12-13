export type BlueprintLang = "ja" | "en";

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
	title: Record<BlueprintLang, string>;
	summary: Record<BlueprintLang, string>;
	whenToUse: Record<BlueprintLang, string>;
	directoryTree: Record<BlueprintLang, string>;
	dependencyDiagram: Record<BlueprintLang, string>;
	layerRules: Record<BlueprintLang, readonly string[]>;
	docLayout: Record<BlueprintLang, readonly string[]>;
	toolchain: readonly string[];
	agentsMdTemplate: Record<BlueprintLang, string>;
	verificationChecklist: Record<BlueprintLang, readonly string[]>;
}

export function getBlueprintUri(
	type: ProjectBlueprintType,
	lang?: BlueprintLang,
): string {
	return lang
		? `kyosuke://blueprints/${lang}/${type}`
		: `kyosuke://blueprints/${type}`;
}

export const PROJECT_BLUEPRINTS: readonly ProjectBlueprint[] = [
	{
		type: "fullstack-monorepo",
		uri: "kyosuke://blueprints/fullstack-monorepo",
		title: {
			ja: "TypeScript Full-stack Monorepo（標準推奨・Hono + React/Vite + Cloudflare）",
			en: "TypeScript Full-stack Monorepo (Default: Hono + React/Vite + Cloudflare)",
		},
		summary: {
			ja: "Hono API Worker・React/Vite SPA・管理画面・静的サイト・共有パッケージを Bun Workspaces で統合する標準 Monorepo 構成。",
			en: "Default Bun Workspaces monorepo combining Hono API Worker, React/Vite SPAs, static site, and shared packages.",
		},
		whenToUse: {
			ja: "Web SaaS や自社プロダクトを Cloudflare Workers / D1 / R2 上で高速・軽量に構築するとき（迷ったらまずこの構成を選ぶ）。",
			en: "Default choice for modern web products and SaaS built on Cloudflare Workers, D1, and R2.",
		},
		directoryTree: {
			ja: `<repo>/
├── AGENTS.md                       # 薄い入口（5〜15行・doc/ へのポインタのみ）
├── README.md                       # 概要・ローカル起動手順
├── package.json                    # Bun Workspaces + catalog で共通依存を一元管理
├── bun.lock
├── bunfig.toml                     # preload による Bun バージョン検査等
├── biome.json                      # フォーマット・Lint（noRestrictedElements 含む）
├── tsconfig.json                   # strict + noUncheckedIndexedAccess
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
├── tools/                          # 横断検証・生成・配備ツール
├── doc/                            # 原則・全体像・構成・運用（ライフサイクル別）
│   ├── README.md
│   ├── guides/                     # development.md, ui-design.md, performance.md
│   ├── architecture/               # data-model.md, screen-list.md, diagrams/*.drawio.svg
│   ├── operations/                 # infrastructure.md, deployment-pipeline.md
│   └── planning/                   # roadmap.md
└── .github/
    ├── pull_request_template.md
    ├── rulesets/                   # リリースタグ保護 Ruleset
    ├── actions/                    # Composite Actions
    └── workflows/                  # ci | PR - Check, ci | App - Check, deploy | ...`,
			en: `<repo>/
├── AGENTS.md                       # Thin pointer (5–15 lines delegating to doc/)
├── README.md                       # Overview & shortest local quickstart
├── package.json                    # Bun Workspaces + catalog for shared deps
├── bun.lock
├── bunfig.toml                     # Preload Bun version guard & test defaults
├── biome.json                      # Formatter & linter (incl. noRestrictedElements)
├── tsconfig.json                   # strict + noUncheckedIndexedAccess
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
├── tools/                          # Cross-repo verification, generation & deploy scripts
├── doc/                            # Principles, architecture & ops by lifecycle
│   ├── README.md
│   ├── guides/                     # development.md, ui-design.md, performance.md
│   ├── architecture/               # data-model.md, screen-list.md, diagrams/*.drawio.svg
│   ├── operations/                 # infrastructure.md, deployment-pipeline.md
│   └── planning/                   # roadmap.md
└── .github/
    ├── pull_request_template.md
    ├── rulesets/                   # Release tag rulesets as code
    ├── actions/                    # Composite Actions
    └── workflows/                  # ci | PR - Check, ci | App - Check, deploy | ...`,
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
				"doc/README.md: 全体目次と SSoT 配置表",
				"doc/guides/{development,ui-design,performance}.md: 更新頻度の低い原則・規約",
				"doc/architecture/{data-model,screen-list}.md + diagrams/*.drawio.svg: 構成・ER・遷移図正本",
				"doc/operations/{infrastructure,deployment-pipeline}.md: 基盤・CI/CD・リリース手順",
				"doc/planning/roadmap.md: マイルストーン・拡張候補（日常 PR では横断 doc を更新しない）",
			],
			en: [
				"doc/README.md: Documentation index & SSoT registry",
				"doc/guides/{development,ui-design,performance}.md: Low-churn principles & standards",
				"doc/architecture/{data-model,screen-list}.md + diagrams/*.drawio.svg: Canonical ER/system/screen diagrams",
				"doc/operations/{infrastructure,deployment-pipeline}.md: Infrastructure, CI/CD & release runbooks",
				"doc/planning/roadmap.md: Roadmap & candidates (never edit cross-cutting docs on routine small PRs)",
			],
		},
		toolchain: [
			"Bun (pinned packageManager + --frozen-lockfile + bunfig.toml version preload)",
			"TypeScript (strict + noUncheckedIndexedAccess)",
			"Biome (--error-on-warnings + noRestrictedElements for UI kit)",
			"Hono + React + Vite + Valibot (strictObject) + Drizzle ORM",
			"Cloudflare Workers / D1 / R2 + Pulumi + YAML-SSoT Wrangler",
			"GitHub Actions (40-char SHA pinned + permissions: {} + Tag Ruleset)",
		],
		agentsMdTemplate: {
			ja: `# 開発時の入口

変更を始める前に、[開発ガイド](doc/guides/development.md) で対象の配置先と検証方法を確認する。文書全体の構成は [ドキュメント一覧](doc/README.md)、前提と計画は [ロードマップ](doc/planning/roadmap.md) を参照する。人とエージェントで同じ文書を使う。

\`doc/guides/\`・\`doc/architecture/\`・\`doc/planning/\`・\`doc/README.md\` は原則・全体像のみを扱う。日常の小さな変更や PR 実績追記だけで更新しない。

仕様の正本（リポジトリ内 \`doc/specs/\` または外部仕様プラットフォーム）を先に確認し、実装・テスト・検証証跡を同一 PR で揃える。`,
			en: `# Engineering Entrypoint

Before making changes, read [Development Guide](doc/guides/development.md) for layout and verification rules. See [Documentation Index](doc/README.md) for the doc map and [Roadmap](doc/planning/roadmap.md) for milestones. Humans and AI agents share the exact same docs.

Keep \`doc/guides/\`, \`doc/architecture/\`, \`doc/planning/\`, and \`doc/README.md\` focused on principles and architecture; do not churn them on routine small PRs.

Check canonical specs first, and ship code, tests, and verification evidence together in the same PR.`,
		},
		verificationChecklist: {
			ja: [
				"ブランチ / worktree を隔離し、main へ直接コミットしない",
				"Valibot strictObject で入口検証し、権限マトリクス 4 ケース（拒否時副作用ゼロ含む）をテスト",
				"biome ci / tsc --noEmit / 各 workspace test / architecture-deps.test.ts をすべて通す",
				"変更した重要判定・権限・境界条件に標的ミューテーションテストを実施（0 survived）",
				"Draft PR 作成後、独立 AI 差分レビュー（最大 3 回）→ 最終 SHA の CI Green → Ready for review → Squash Merge",
			],
			en: [
				"Work in an isolated branch or git worktree; never commit directly to main",
				"Validate boundaries with closed Valibot strictObject schemas and test the 4-case authorization matrix (including zero side effects on denial)",
				"Pass biome ci, tsc --noEmit across all tsconfigs, workspace tests, and architecture-deps.test.ts",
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
			ja: "Next.js App Router を 4 層（app → application → features → shared）で厳格分離し、ORM・Playwright・Terraform/Pulumi を組み合わせる構成。",
			en: "Next.js App Router strictly layered as app → application → features → shared with ORM, Playwright E2E, and IaC.",
		},
		whenToUse: {
			ja: "Next.js App Router を使い、業務画面・フォーム・権限・バッチ・帳票出力が多い SaaS や基幹系 Web アプリを構築するとき。",
			en: "When building a Next.js App Router SaaS or business application with many screens, forms, roles, batch jobs, and reporting.",
		},
		directoryTree: {
			ja: `<repo>/
├── AGENTS.md                       # 4行〜10行の薄い入口（doc/rules/* へのリンクのみ）
├── README.md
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
├── .config/                        # architecture.ts / architecture.test.ts / tsconfig / 静的検査
├── prisma/                         # schema / migrations / typedSql / seed
├── infra/                          # Terraform / Pulumi（OIDC・環境分離）
├── docker/                         # 役割別 Dockerfile（非 root distroless）
├── doc/
│   ├── README.md
│   ├── rules/                      # develop.md, tests.md, document.md
│   ├── spec/
│   │   ├── application/            # 業務仕様・画面・権限
│   │   └── repository/             # アーキテクチャ・テスト基盤・CI・セキュリティ
│   ├── develop/                    # setup.md, 移行計画
│   ├── decisions/                  # ADR 群
│   ├── operations/                 # release.md, monitoring.md, batch/
│   └── reference/                  # 採用ライブラリ利用方針
└── .github/
    ├── PULL_REQUEST_TEMPLATE.md
    └── workflows/                  # CI | ..., Dev | ..., Prd | ...`,
			en: `<repo>/
├── AGENTS.md                       # Thin pointer (4–10 lines linking to doc/rules/*)
├── README.md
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
├── .config/                        # architecture.ts, architecture.test.ts, tsconfigs, static checks
├── prisma/                         # schema, migrations, typedSql, seed
├── infra/                          # Terraform / Pulumi (OIDC, per-env isolation)
├── docker/                         # Role-specific Dockerfiles (non-root distroless)
├── doc/
│   ├── README.md
│   ├── rules/                      # develop.md, tests.md, document.md
│   ├── spec/
│   │   ├── application/            # Business specs, screens, permissions
│   │   └── repository/             # Architecture, testing infra, CI, security
│   ├── develop/                    # setup.md, migration plans
│   ├── decisions/                  # ADRs
│   ├── operations/                 # release.md, monitoring.md, batch/
│   └── reference/                  # Adopted library usage guides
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
				"doc/rules/{develop,tests,document}.md: 開発・テスト・ドキュメント規約正本（SSoT 表付き）",
				"doc/spec/{application,repository}/: 業務仕様とリポジトリ技術仕様",
				"doc/decisions/: ADR 群（代替案・トレードオフ記録）",
				"doc/operations/: リリース・監視・バッチ運用手順",
				"doc/reference/: 採用ライブラリの利用方針",
			],
			en: [
				"doc/rules/{develop,tests,document}.md: Canonical engineering, testing & doc policies (with SSoT matrix)",
				"doc/spec/{application,repository}/: Business specs & repository technical specs",
				"doc/decisions/: ADRs documenting trade-offs and alternatives",
				"doc/operations/: Release, monitoring, and batch runbooks",
				"doc/reference/: Usage guides for adopted libraries",
			],
		},
		toolchain: [
			"Bun (pinned) + Node.js (.nvmrc) + Next.js App Router + React",
			"TypeScript + Biome or Bun built-in Oxlint/Format",
			"Valibot (strictObject / strictTuple) + Prisma or Drizzle + Better Auth",
			"Vitest (Unit + DB Integration) + Playwright (Real-DB E2E)",
			"Terraform or Pulumi + GitHub Actions OIDC + 40-char SHA pinned actions",
		],
		agentsMdTemplate: {
			ja: `# 開発時の参照先

作業を始める前に、以下のルールを読み、従ってください。

- [開発ルール](doc/rules/develop.md)
- [テストルール](doc/rules/tests.md)
- [ドキュメント管理ルール](doc/rules/document.md)
- [ソースアーキテクチャ](doc/spec/repository/architecture.md)

各ルールの正本はリンク先です。このファイルには詳細を重複して記載しません。`,
			en: `# Engineering Entrypoint

Before starting work, read and follow these canonical guides:

- [Development Rules](doc/rules/develop.md)
- [Testing Rules](doc/rules/tests.md)
- [Documentation Rules](doc/rules/document.md)
- [Source Architecture](doc/spec/repository/architecture.md)

Do not duplicate detailed rules here; treat the linked documents as the single source of truth.`,
		},
		verificationChecklist: {
			ja: [
				"実装変更と同一 PR で doc/spec/ の該当仕様書を更新する",
				"lint / format / tsc / architecture.test.ts / Unit / DB Integration を実行する",
				"認証・認可が関わる変更は権限マトリクス 4 ケースと拒否時副作用ゼロを確認する",
				"バグ修正は修正前コードで失敗する再現テストを追加し PR に明記する",
				"PR 作成後に独立 AI 差分レビュー・CI 確認・修正ループを完了してから Ready にする",
			],
			en: [
				"Update affected doc/spec/ documents in the same PR as code changes",
				"Run lint, format, tsc, architecture.test.ts, unit, and DB integration tests",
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
			ja: "Hono + Bun + Cloudflare Workers で軽量 API・Web・リモート MCP サーバーを構築するシンプルな 4 層構成（KKyosuke/service/* 型）。",
			en: "Lean 4-layer Hono + Bun + Cloudflare Workers layout for personal web apps, APIs, and remote MCP servers (KKyosuke/service/* pattern).",
		},
		whenToUse: {
			ja: "単一の Workers サービス・リモート MCP サーバー・軽量 Web サイトや Webhook API を過剰な抽象化なしで作るとき。",
			en: "When building a focused Cloudflare Worker, remote MCP server, lightweight SSR site, or webhook API without monorepo overhead.",
		},
		directoryTree: {
			ja: `<service>/
├── index.ts                        # Hono ルーティング・CORS・認証ミドルウェア・Worker export
├── wrangler.toml                   # [[rules]] Text バンドル（.md / .css / .sh 等）
├── biome.json                      # タブインデント・ダブルクォート・import 自動整列
├── package.json                    # build / test / check / check:ci / deploy:prod
├── tsconfig.json                   # strict: true
├── .bun-version / .nvmrc
├── README.md                       # 概要・エンドポイント・ローカル開発・シークレット・デプロイ
├── src/
│   ├── config/                     # 定数・環境変数解決（Workers バインディング優先 + process.env ガード）
│   ├── handlers/                   # HTTP リクエスト検証・レスポンス整形
│   ├── mcp/ or services/           # ユースケース・MCP tools/prompts/resources/server
│   ├── data/ or datasource/        # 静的ドキュメント読込・DB / KV / 外部 API 境界
│   ├── lib/                        # 認証（定数時間比較）・Markdown 変換等の純粋境界ロジック
│   └── views/                      # HTML テンプレート・CSS アセット
└── tests/                          # Unit / Integration / E2E テスト（bun test）`,
			en: `<service>/
├── index.ts                        # Hono router, CORS, auth middleware, Worker default export
├── wrangler.toml                   # [[rules]] Text bundling for .md / .css / .sh
├── biome.json                      # Tabs, double quotes, sorted imports
├── package.json                    # build / test / check / check:ci / deploy:prod
├── tsconfig.json                   # strict: true
├── .bun-version / .nvmrc
├── README.md                       # Overview, endpoints, local dev, secrets, deploy runbook
├── src/
│   ├── config/                     # Constants & env resolution (Workers bindings + guarded process.env)
│   ├── handlers/                   # HTTP validation & response formatting
│   ├── mcp/ or services/           # Use cases / MCP tools, prompts, resources, server
│   ├── data/ or datasource/        # Static docs, DB / KV / external API I/O
│   ├── lib/                        # Pure boundary helpers (constant-time auth, markdown, etc.)
│   └── views/                      # HTML templates & CSS assets
└── tests/                          # Unit, integration & E2E tests (bun test)`,
		},
		dependencyDiagram: {
			ja: "index.ts ──▶ src/handlers/ ──▶ src/{mcp,services}/ ──▶ src/{data,lib}/ ──▶ src/config/",
			en: "index.ts ──▶ src/handlers/ ──▶ src/{mcp,services}/ ──▶ src/{data,lib}/ ──▶ src/config/",
		},
		layerRules: {
			ja: [
				"index.ts / handlers/ はリクエスト検証・認証・HTTP 整形に徹し、業務ロジックを直接書かない。",
				"process.env 参照時は typeof process !== 'undefined' でガードし、Cloudflare Workers バインディングを優先する。",
				"Markdown / CSS / Shell などのテキスト資産は with { type: 'text' } と wrangler.toml [[rules]] で Bun と Workers の両方から単一ソース読込する。",
				"トークン比較は定数時間比較を行い、秘密情報をコード・設定・ヘルスチェック・ログへ露出させない。",
			],
			en: [
				"Limit index.ts and handlers/ to request validation, auth, and HTTP wiring; keep business logic out.",
				"Guard process.env access with typeof process !== 'undefined' and prioritize Cloudflare Worker bindings.",
				"Load text assets (.md, .css, .sh) via `with { type: 'text' }` + wrangler.toml `[[rules]]` so Bun and Workers share one source.",
				"Use constant-time token comparison and never leak secrets into code, configs, health responses, or logs.",
			],
		},
		docLayout: {
			ja: [
				"サービス README.md: 概要・エンドポイント・ローカル開発・環境変数/シークレット・デプロイ手順",
				"モノレポ内サービスの場合はリポジトリルートの docs/ を単一正本として直接 import する",
			],
			en: [
				"Service README.md: Overview, endpoints, local dev commands, env vars/secrets, deploy runbook",
				"When hosted inside a monorepo, import repository-root docs/ directly as the single source of truth",
			],
		},
		toolchain: [
			"Bun + Hono + Zod or Valibot (closed boundary validation)",
			"TypeScript (strict) + Biome (biome ci .)",
			"Cloudflare Workers + Wrangler",
			"bun test (happy path, 401/400/404/405, fallback/offline checks)",
		],
		agentsMdTemplate: {
			ja: `# 開発時の入口

作業前に以下を確認してください。

- サービス概要・検証コマンド: [README.md](README.md)
- 開発規約・プレイブック: kyosuke Personal MCP (\`get_development_playbook\` / \`get_guideline\`)

## 必須検証
\`bun run build && bun test && bun run check:ci\` を通過させてから PR を作成する。`,
			en: `# Engineering Entrypoint

Before making changes, check:

- Service overview & commands: [README.md](README.md)
- Engineering playbook & rules: kyosuke Personal MCP (\`get_development_playbook\` / \`get_guideline\`)

## Mandatory Verification
Pass \`bun run build && bun test && bun run check:ci\` before opening a PR.`,
		},
		verificationChecklist: {
			ja: [
				"正常系に加えて 401 / 400 / 404 / 405・フォールバック動作を bun test でカバー",
				"bun run build (tsc --noEmit) / bun test / bun run check:ci (biome ci .) が全通過",
				"秘密情報がレスポンスやログに漏れないことをテストで検証",
				"Draft PR → 独立 AI 差分レビュー → CI Green → Ready → Squash Merge",
			],
			en: [
				"Cover happy paths plus 401 / 400 / 404 / 405 and fallback behavior in bun test",
				"Pass bun run build (tsc --noEmit), bun test, and bun run check:ci (biome ci .)",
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
			ja: "開発環境の自動隔離・純粋ドメイン＋合成ルート分離・AST アーキテクチャテスト・100% カバレッジ＆ミューテーションテストを備えた Rust CLI/TUI 構成。",
			en: "Rust CLI/TUI architecture with automatic dev-state isolation, pure domain + composition root separation, AST boundary tests, and mutation testing.",
		},
		whenToUse: {
			ja: "高速・軽量な開発者 CLI や並列エージェント TUI・運用ツールを Rust 2024 で構築するとき。",
			en: "When building fast, self-contained developer CLIs, ops tools, or parallel agent TUIs in Rust 2024.",
		},
		directoryTree: {
			ja: `# 大規模（複数実行面: Cargo Workspace + 合成ルート — 公開 OSS usagi 型）
# ※ 小型単一 CLI（公開 OSS tora 型）の場合は crates/ を作らず src/<domain>/*.rs + scripts/check.sh に簡素化
<repo>/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # 完全同一の薄いポインタ（@.agents/workflow.md 等）
├── README.md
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
│   ├── check.sh                    # ローカル・CI・リリース共通の単一検証スクリプト
│   ├── run-dev.sh                  # HOME / 設定を .cache/dev/ へ強制隔離
│   ├── coverage.sh                 # カバレッジ 100% 検証 SSoT
│   ├── mutants.sh                  # cargo mutants --in-diff 実行ラッパー
│   ├── recommend-tests.sh          # 差分推奨テスト判定（未知パスは --workspace へ fail-safe）
│   └── tests/                      # スクリプト自身の自動テスト
└── document/
    ├── README.md
    ├── 01-overview.md .. NN-*.md   # 現在ビルドで動く仕様のみ（未実装構想・進捗絵文字禁止）
    └── proposals/                  # 設計提案・採用理由（Status / Baseline SHA 明記）`,
			en: `# Large (Multi-surface Cargo Workspace + Composition Root — public OSS usagi pattern)
# Note: For small single-binary CLIs (public OSS tora pattern), skip crates/ and split src/<domain>/*.rs + scripts/check.sh
<repo>/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Identical thin pointers (@.agents/workflow.md, etc.)
├── README.md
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
│   ├── check.sh                    # Single verification script shared across local/CI/release
│   ├── run-dev.sh                  # Redirects HOME/config into .cache/dev/
│   ├── coverage.sh                 # 100% coverage enforcement SSoT
│   ├── mutants.sh                  # cargo mutants --in-diff wrapper
│   ├── recommend-tests.sh          # Diff-aware test selector (fails safe to --workspace)
│   └── tests/                      # Automated unit tests for shell/python scripts
└── document/
    ├── README.md
    ├── 01-overview.md .. NN-*.md   # Current-build canonical specs only (no roadmap/WIP emoji)
    └── proposals/                  # Design proposals & decision history (Status / Baseline SHA)`,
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
				"AGENTS.md / CLAUDE.md / GEMINI.md: 同一内容の薄いポインタ",
				".agents/workflow.md: worktree 隔離・Draft PR・サブエージェントレビュー最大 3 回の作業手順",
				"document/01..NN-*.md: 現在ビルドの仕様正本（記載＝実装済み）",
				"document/proposals/: 設計履歴と採用理由",
			],
			en: [
				"AGENTS.md / CLAUDE.md / GEMINI.md: Identical thin pointers",
				".agents/workflow.md: Worktree isolation, Draft PR, and max-3-round subagent review loop",
				"document/01..NN-*.md: Canonical current-build specs (documented = shipped)",
				"document/proposals/: Design proposals & decision history",
			],
		},
		toolchain: [
			"Rust 2024 + date-pinned rust-toolchain.toml",
			"cargo fmt + cargo clippy --workspace --all-targets -- -D warnings (all + pedantic)",
			"cargo nextest + cargo-mutants (--in-diff) + LLVM coverage 100% + allowlist/budget",
			"lefthook (guard-root / branch-name / fmt / commit-msg) + lychee link check",
			"GitHub Actions (40-char SHA pinned + policy lint + automated release PR flow)",
		],
		agentsMdTemplate: {
			ja: `# AGENTS.md

本リポジトリで作業する際は、次の手順書・規約に従うこと。これらが作業フロー（worktree 運用・ドキュメント更新・PR の進め方）とコーディング/コミット/PR 規約の正本であり、要点はここで繰り返さない（重複によるドリフトを避けるため）。

@.agents/workflow.md
@document/06-conventions.md`,
			en: `# AGENTS.md

Follow the canonical workflow and engineering conventions linked below. Do not duplicate rules here to prevent drift.

@.agents/workflow.md
@document/06-conventions.md`,
		},
		verificationChecklist: {
			ja: [
				"root ワークスペースを直接編集せず隔離 worktree / ブランチで作業",
				"cargo fmt --check / cargo clippy --workspace --all-targets -- -D warnings / 推奨テスト（または全テスト）を通過",
				"tests/architecture.rs とスクリプトテスト（scripts/tests/）・リンク検査（lychee）を通過",
				"変更ロジックに対し cargo mutants --in-diff で生存ミュータントを駆除",
				"Draft PR → 独立レビュー（最大 3 回）→ CI Green → Ready for review → Squash Merge",
			],
			en: [
				"Work in an isolated worktree or feature branch; never edit a managed coordinator root directly",
				"Pass cargo fmt --check, cargo clippy --workspace --all-targets -- -D warnings, and recommended/workspace tests",
				"Pass tests/architecture.rs, scripts/tests/, and lychee link checks",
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
			ja: "外部依存ゼロの純粋コア層＋プロトコル/パック層＋ツール/レンダラー層を厳格分離し、適合テスト・細粒度 exports・自前ミューテーションで品質を保証する構成。",
			en: "Strict 4-layer library/DSL architecture with a zero-dependency core, protocol/pack layers, granular exports, conformance suites, and custom mutation testing.",
		},
		whenToUse: {
			ja: "複数プロダクトから参照する DSL・パーサー・共通 SDK・レンダリング基盤を最小依存かつ長期保守可能な仕様付きで作るとき。",
			en: "When authoring a reusable DSL, parser, schema engine, or shared SDK with formal specs and minimal runtime dependencies.",
		},
		directoryTree: {
			ja: `<repo>/
├── README.md / README.jp.md / README.en.md
├── ARCHITECTURE.jp.md / ARCHITECTURE.en.md
├── package.json                    # 細粒度 exports + sideEffects: false + pinned bun
├── bun.lock
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── src/
│   ├── core/                       # Layer 1: 外部依存ゼロの字句/構文解析・AST・正規形整形・Diff
│   ├── specs/                      # Layer 2-3: プロトコル・相互独立パック・マニフェスト合成
│   ├── tools/                      # Layer 4: CLI（fmt / lint / convert / lsp）
│   └── renderer/                   # Layer 4: SSR / DOM レンダラー・図表レンダラー
├── spec/                           # 言語中立な規範仕様書（*.jp.md 正本 + *.en.md + 自動生成入口）
│   ├── grammar.jp.md / layers.jp.md / governance.jp.md / rationale.jp.md
│   ├── document.schema.json        # Valibot スキーマからの自動生成物
│   └── conformance/                # 層別の言語非依存適合テスト（JSON）
├── docs/
│   └── layer-review-guide.jp.md    # 人と AI 共通の PR レイヤー判定ガイド
├── test/
│   ├── code-health.test.ts         # 全ファイル層分類・DAG・循環ゼロ・未使用 export 禁止
│   ├── boundaries.test.ts          # core/ 等の外部依存ゼロを Bun.Transpiler で検証
│   ├── layer-guards.test.ts        # 構文凍結・マニフェスト一致・閉構造検査
│   ├── spec-docs.test.ts           # 規範文書の実装語禁止・リンク・診断コード双方向網羅
│   └── mutation.test.ts            # ミュータント対象コード喪失検知
├── scripts/
│   ├── mutation.ts                 # 自前ミューテーションランナー（0 survived 強制）
│   └── browser-e2e.ts              # 依存ゼロ CDP ブラウザ実描画検証
└── .github/workflows/check.yml     # typecheck → test → mutation → browser E2E 一気通貫 CI`,
			en: `<repo>/
├── README.md / README.jp.md / README.en.md
├── ARCHITECTURE.jp.md / ARCHITECTURE.en.md
├── package.json                    # Granular exports + sideEffects: false + pinned bun
├── bun.lock
├── tsconfig.json                   # strict + noUncheckedIndexedAccess + noUnused*
├── src/
│   ├── core/                       # Layer 1: zero-dep lexer/parser, AST, canonical formatter, diff
│   ├── specs/                      # Layer 2-3: protocol, isolated packs, manifest composition
│   ├── tools/                      # Layer 4: CLI (fmt / lint / convert / lsp)
│   └── renderer/                   # Layer 4: SSR / DOM & diagram renderers
├── spec/                           # Language-neutral normative specs (canonical + translation + generated index)
│   ├── grammar.jp.md / layers.jp.md / governance.jp.md / rationale.jp.md
│   ├── document.schema.json        # Auto-generated from Valibot schema definitions
│   └── conformance/                # Language-neutral conformance suites by layer (JSON)
├── docs/
│   └── layer-review-guide.en.md    # Practical PR layer review guide shared by humans & AI
├── test/
│   ├── code-health.test.ts         # Exhaustive file layer map, DAG, zero cycles, no unused exports
│   ├── boundaries.test.ts          # Enforces zero external deps in core/ via Bun.Transpiler
│   ├── layer-guards.test.ts        # Frozen L1 syntax, manifest parity, closed schemas
│   ├── spec-docs.test.ts           # Normative purity, link integrity, diagnostic code parity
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
				"spec/*.jp.md（正本）+ *.en.md（参考訳）+ 自動生成入口: RFC 2119 準拠の規範/参考分離",
				"spec/rationale.jp.md: 非目標（しないこと）と判断見直し条件を明記",
				"docs/layer-review-guide.jp.md: 人と AI が迷わず PR の層整合性を判定するための実践ガイド",
			],
			en: [
				"spec/*.jp.md (canonical) + *.en.md + generated entrypoints: RFC 2119 normative vs. informative separation",
				"spec/rationale.jp.md: Explicit non-goals and conditions to revisit decisions",
				"docs/layer-review-guide.en.md: Practical PR layer review guide shared by humans and AI",
			],
		},
		toolchain: [
			"Bun (pinned + bun test) + TypeScript (strict + noUncheckedIndexedAccess + noUnused*)",
			"Minimal runtime deps (Valibot + @valibot/to-json-schema)",
			"Automated architecture/boundary/spec-sync tests + custom mutation runner",
			"Zero-dependency CDP browser E2E + single-job full CI",
		],
		agentsMdTemplate: {
			ja: `# 開発時の入口

変更・レビューの前に以下を必ず確認してください。

- アーキテクチャ全体像: [ARCHITECTURE.jp.md](ARCHITECTURE.jp.md)
- レイヤーレビュー実践ガイド: [docs/layer-review-guide.jp.md](docs/layer-review-guide.jp.md)
- 規範仕様・設計理由: [spec/layers.jp.md](spec/layers.jp.md), [spec/rationale.jp.md](spec/rationale.jp.md)

## 必須原則
- 仕様変更は規範・適合テスト・参照実装を 1 PR で同時採択する。
- typecheck / 全テスト（code-health, boundaries, layer-guards, spec-docs）/ mutation test を全通過させる。`,
			en: `# Engineering Entrypoint

Before editing or reviewing, read:

- Architecture overview: [ARCHITECTURE.en.md](ARCHITECTURE.en.md)
- Layer review guide: [docs/layer-review-guide.en.md](docs/layer-review-guide.en.md)
- Normative specs & rationale: [spec/layers.en.md](spec/layers.en.md), [spec/rationale.en.md](spec/rationale.en.md)

## Mandatory Principles
- Ship normative text, conformance tests, and reference implementation together in one PR.
- Pass typecheck, all guard tests (code-health, boundaries, layer-guards, spec-docs), and mutation tests.`,
		},
		verificationChecklist: {
			ja: [
				"typecheck / bun test（全アーキテクチャ・仕様同期・適合テスト含む）を通過",
				"ミューテーションテストで生存ミュータント 0 件を確認",
				"ホストアプリ側の統合互換に影響がないことを確認",
				"独立 AI 差分レビュー（層ルール照合）→ 修正・再検証 → Squash Merge",
			],
			en: [
				"Pass typecheck and bun test (including all architecture, spec-sync, and conformance tests)",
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
	lang: BlueprintLang = "ja",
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
