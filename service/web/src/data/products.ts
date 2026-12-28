import type { LocalizedText } from "../../../shared/lang";
import {
	DEFAULT_MCP_DOMAIN,
	DEFAULT_MCP_URL,
	GITHUB_PROFILE_URL,
	GITHUB_REPO_URL,
} from "../../../shared/url";
import { ACCELHACK_URL, PERSONAL_BRAND_NAME } from "../config/constants";

export type ProductGroupId = "accelhack" | "personal";

export type ProductCategory = "product" | "devtools" | "games";

export type ProductSlug =
	| "adet-x"
	| "tenpla"
	| "ai-pal"
	| "usagi"
	| "tora"
	| "gutara-arcade";

export interface ProductGroupMeta {
	id: ProductGroupId;
	label: LocalizedText;
	shortLabel: LocalizedText;
	description: LocalizedText;
}

export interface ProductLink {
	label: LocalizedText;
	url: string;
	external?: boolean;
}

export interface ProductEntry {
	slug: ProductSlug;
	group: ProductGroupId;
	name: string;
	category: ProductCategory;
	categoryLabel: LocalizedText;
	status: LocalizedText;
	role: LocalizedText;
	tagline: LocalizedText;
	overview: LocalizedText;
	background: LocalizedText;
	highlights: readonly LocalizedText[];
	architectureTitle: string;
	architectureDiagram: string;
	stack: readonly string[];
	links: readonly ProductLink[];
}

export interface OtherRepositoryEntry {
	name: string;
	language: string;
	url: string;
	summary: LocalizedText;
}

export const PRODUCT_GROUPS: readonly ProductGroupMeta[] = [
	{
		id: "accelhack",
		label: {
			ja: "自社 AccelHack で行っているもの",
			en: "Built at AccelHack Inc.",
		},
		shortLabel: {
			ja: "自社 AccelHack",
			en: "AccelHack",
		},
		description: {
			ja: "株式会社AccelHack で企画・設計・開発している自社サービス・プロダクト。",
			en: "In-house services and AI products engineered at AccelHack Inc.",
		},
	},
	{
		id: "personal",
		label: {
			ja: `個人開発（${PERSONAL_BRAND_NAME}）`,
			en: `Personal Projects (${PERSONAL_BRAND_NAME})`,
		},
		shortLabel: {
			ja: "個人開発",
			en: "Personal",
		},
		description: {
			ja: `屋号 ${PERSONAL_BRAND_NAME} として個人で設計・開発・公開している Web サービス・Rust 製開発者ツール・インディーゲーム。`,
			en: `Web services, open-source Rust developer tools, and indie games built independently under ${PERSONAL_BRAND_NAME}.`,
		},
	},
] as const;

export const LEGACY_PRODUCT_SLUGS: Readonly<Record<string, ProductSlug>> = {
	"gutara-games": "gutara-arcade",
};

/**
 * サービス・制作物一覧（自社 AccelHack 3本・個人開発 3本）のデータ。
 * 各サービスの公式 URL・紹介文・構成図を編集する場合はこのファイルを更新してください。
 */
export const PRODUCTS: readonly ProductEntry[] = [
	{
		slug: "adet-x",
		group: "accelhack",
		name: "ADeT X",
		category: "product",
		categoryLabel: { ja: "SaaS / AI Dev", en: "SaaS / AI Dev" },
		status: { ja: "稼働中 · AccelHack", en: "Live · AccelHack" },
		role: {
			ja: "プロダクト開発・設計",
			en: "Product Engineering & Architecture",
		},
		tagline: {
			ja: "機能・画面・API・DB の仕様を関連付けて管理し、AI で要件定義から設計・PR 生成までをつなぐ開発プラットフォーム。",
			en: "AI-driven specification & engineering platform connecting features, screens, APIs, DB schemas, and PR generation.",
		},
		overview: {
			ja: "株式会社AccelHack が開発する AI 駆動開発プラットフォームです。仕様項目同士の関連性を構造化して管理することで、仕様変更時の影響範囲・矛盾・抜け漏れを把握しやすくし、コードと仕様書の乖離を防ぎます。",
			en: "An AI-driven development platform built at AccelHack Inc. It models relationships across features, UI, APIs, and database schemas to surface change impact, prevent drift between specs and code, and accelerate delivery.",
		},
		background: {
			ja: "開発現場では「仕様書と実装が乖離する」「知識が属人化する」「改修時の影響調査や見積もりが難しい」という課題が繰り返されます。仕様を構造化データとして扱い、AI と GitHub ワークフローへ直接接続することでこの構造的課題を解決します。",
			en: "Software teams repeatedly struggle with spec-code drift, tribal knowledge, and slow impact analysis. Modeling specifications as structured, linked data bridges requirements directly to AI-assisted implementation and GitHub workflows.",
		},
		highlights: [
			{
				ja: "機能・画面・API・DB を横断した仕様の関連管理と影響範囲の可視化",
				en: "Cross-linked specification management across features, screens, APIs, and DB schemas",
			},
			{
				ja: "既存コード解析による仕様書初稿生成と、AI Chat による要件構造化",
				en: "Draft spec generation from existing repositories and AI-guided requirement structuring",
			},
			{
				ja: "仕様データからコード雛形・Pull Request 作成までを一貫支援（MCP 連携対応）",
				en: "End-to-end flow from structured specs to code scaffolding, PRs, and MCP integration",
			},
		],
		architectureTitle: "adet-x.arch.txt",
		architectureDiagram: `[ Requirements / AI Chat ]
            │
            ▼
[ Structured Spec Graph ]
 (Feature / UI / API / DB)
      ├──▶ [ Impact & Consistency Check ]
      └──▶ [ Code / PR & MCP Integration ]`,
		stack: [
			"TypeScript",
			"Generative AI",
			"GitHub Integration",
			"MCP",
			"Cloud",
		],
		links: [
			// TODO: 公式 LP URL が別にある場合は差し替えてください
			{
				label: { ja: "ADeT X", en: "ADeT X" },
				url: "https://adetx.cloud",
				external: true,
			},
			{
				label: { ja: "株式会社AccelHack", en: "AccelHack Inc." },
				url: ACCELHACK_URL,
				external: true,
			},
		],
	},
	{
		slug: "tenpla",
		group: "accelhack",
		name: "Tenpla",
		category: "product",
		categoryLabel: { ja: "Rapid Dev Service", en: "Rapid Dev Service" },
		status: { ja: "提供中 · AccelHack", en: "Live · AccelHack" },
		role: { ja: "設計・スピード開発", en: "Architecture & Rapid Delivery" },
		tagline: {
			ja: "ヒアリングから最短1週間でアプリをリリース。業務効率化や本開発前の MVP 検証を支える簡易システム開発サービス。",
			en: "Rapid application development service shipping working apps in as fast as one week for ops tools and MVP validation.",
		},
		overview: {
			ja: "株式会社AccelHack が提供する簡易システム開発サービスです。大規模な基幹システムでは拾いきれない現場業務の自動化や、本開発に入る前の使用感・事業仮説の検証をスピーディに形にします。",
			en: "A rapid system development service by AccelHack Inc. Built to quickly ship tailored operational apps and validate product hypotheses before committing to heavy full-scale engineering.",
		},
		background: {
			ja: "「まず動くものを使って確かめたい」「スプレッドシート運用が限界だが大規模開発は重い」というニーズに対し、標準化したテンプレート基盤と設計ノウハウを組み合わせて最短距離で価値を届けます。",
			en: "Many teams outgrow spreadsheets or need to test a workflow in real life without a multi-month build. Tenpla pairs standardized templates with focused scoping to get working software in users' hands fast.",
		},
		highlights: [
			{
				ja: "ヒアリングから最短1週間で動くアプリケーションをリリースするスピード感",
				en: "From discovery interview to live application in as little as one week",
			},
			{
				ja: "現場の隙間業務の改善や、本開発前のプロトタイプ・MVP 検証に最適",
				en: "Ideal for filling operational workflow gaps and validating MVPs prior to full builds",
			},
			{
				ja: "将来の本格拡張を見据えたクリーンな設計・データ構造の整理",
				en: "Clean data modeling and architecture ready for future scale-up",
			},
		],
		architectureTitle: "tenpla-cycle.txt",
		architectureDiagram: `Day 1-2: [ Hearing & Scope ]
               │
               ▼
Day 3-5: [ Template-Accelerated Build ]
               │
               ▼
Day 6-7: [ Review, Release & Feedback ]`,
		stack: ["Rapid Prototyping", "Web App", "Cloud", "DX"],
		links: [
			// TODO: Tenpla 専用ページ URL がある場合は差し替えてください
			{
				label: { ja: "株式会社AccelHack", en: "AccelHack Inc." },
				url: ACCELHACK_URL,
				external: true,
			},
			{
				label: { ja: "開発のご相談はこちら", en: "Discuss a rapid build" },
				url: "/work",
				external: false,
			},
		],
	},
	{
		slug: "ai-pal",
		group: "accelhack",
		name: "AI Pal",
		category: "product",
		categoryLabel: { ja: "AI Product", en: "AI Product" },
		status: { ja: "開発中 · AccelHack", en: "Active · AccelHack" },
		role: { ja: "企画・設計・開発", en: "Planning, Design & Engineering" },
		// TODO: AI Pal の正式なキャッチコピー・詳細説明・公開 URL が決まったら差し替えてください
		tagline: {
			ja: "日々の思考やワークフローに寄り添い、AI と自然に対話・協働するためのプロダクト。",
			en: "An AI companion product crafted to support everyday workflows, ideation, and collaboration.",
		},
		overview: {
			ja: "株式会社AccelHack が開発する AI プロダクトです。日常のタスクやアイデア整理を AI パートナーと自然に進めるための体験を目指し、使いやすさと継続的な改善設計を重視して開発を進めています。",
			en: "An AI companion product built at AccelHack Inc., designed to make everyday tasks and ideation feel natural alongside an AI partner with approachable UX and reliable workflows.",
		},
		background: {
			ja: "汎用チャットだけでは日々の文脈や好みを毎回説明し直す手間が残ります。身近な相棒のようにすぐ呼び出せて、使うほど自然にフィットする AI 体験を目指して取り組んでいます。",
			en: "Generic chat interfaces often require re-explaining context every session. AI Pal explores an approachable AI partner experience that fits naturally into daily work.",
		},
		highlights: [
			{
				ja: "文脈を活かした自然な対話体験とシンプルな導線設計",
				en: "Context-aware conversational workflows with clean, low-friction UX",
			},
			{
				ja: "モダンな LLM / エージェント基盤を前提とした拡張可能なアーキテクチャ",
				en: "Extensible architecture built for modern LLM and agent capabilities",
			},
			{
				ja: "継続的な検証・改善を前提とした軽量なリリースサイクル",
				en: "Rapid iteration cycle focused on real-world usability",
			},
		],
		architectureTitle: "ai-pal.flow.txt",
		architectureDiagram: `[ User Context ] ──▶ [ AI Pal Interface ]
                            │
                            ▼
                 [ Prompt & Memory Layer ]
                            │
                            ▼
                   [ LLM / Tool Runtime ]`,
		stack: ["TypeScript", "AI / LLM", "Web Application"],
		links: [
			// TODO: AI Pal の公開 URL が確定したら追加してください
			{
				label: { ja: "株式会社AccelHack", en: "AccelHack Inc." },
				url: ACCELHACK_URL,
				external: true,
			},
			{
				label: {
					ja: "この領域について相談する",
					en: "Inquire about this area",
				},
				url: "/work",
				external: false,
			},
		],
	},
	{
		slug: "usagi",
		group: "personal",
		name: "usagi",
		category: "devtools",
		categoryLabel: { ja: "DevTools / OSS", en: "DevTools / OSS" },
		status: { ja: "OSS · Rust 2024", en: "OSS · Rust 2024" },
		role: { ja: "作者・メイン開発", en: "Creator & Maintainer" },
		tagline: {
			ja: "AI エージェントの並列開発を、session・worktree・terminal ごと束ねる Rust 製 TUI / CLI。",
			en: "A Rust TUI / CLI orchestrating parallel AI agent workflows across isolated Git worktrees, sessions, and terminals.",
		},
		overview: {
			ja: "複数の AI コーディングエージェントやシェルを隔離された Git worktree 上で並行稼働させ、タスク開始からターミナル操作・PR 確認までをひとつの画面で管理するための Rust 製ツールです。",
			en: "usagi runs multiple AI coding agents and shells inside isolated Git worktrees, unifying session management, terminal control, build cache cleanup, and PR tracking in a single terminal UI.",
		},
		background: {
			ja: "Claude Code などの AI エージェントを並列に走らせると、ブランチ・worktree・ターミナルタブ・作業状態・PR が散らかりがちです。並列開発のオーバーヘッドを最小化するため、Rust で高速かつ軽量な専用 TUI / CLI を開発しました。",
			en: "Running multiple AI agents in parallel quickly fragments branches, worktrees, terminals, and PR states. usagi eliminates that overhead with a fast, self-contained Rust TUI / CLI.",
		},
		highlights: [
			{
				ja: "タスクごとに隔離された Git worktree と session / terminal を一元管理",
				en: "Unified management of isolated Git worktrees, sessions, and embedded terminals",
			},
			{
				ja: "セッション成果物の容量計測・自動回収（usagi session cache）でディスク肥大化を防止",
				en: "Automatic session artifact cache measurement and cleanup via `usagi session cache`",
			},
			{
				ja: "Rust 2024 + CI（テスト・カバレッジ）で継続的にメンテナンスしている OSS",
				en: "Open-source Rust 2024 codebase with automated test and coverage workflows",
			},
		],
		architectureTitle: "usagi-session.sh",
		architectureDiagram: `$ usagi                   # TUI for parallel sessions
$ usagi session cache     # Inspect artifact footprint

[ TUI Control Plane ]
  ├── session-01 (feat/auth)   ──▶ [ Claude + Shell ]
  ├── session-02 (fix/parser)  ──▶ [ Agent + Tests  ]
  └── session-03 (docs/api)    ──▶ [ Shell + PR     ]`,
		stack: ["Rust", "TUI / CLI", "Git Worktree", "AI Agent Workflow"],
		links: [
			{
				label: { ja: "GitHub (kkyosuke/usagi)", en: "GitHub (kkyosuke/usagi)" },
				url: "https://github.com/kkyosuke/usagi",
				external: true,
			},
		],
	},
	{
		slug: "tora",
		group: "personal",
		name: "tora",
		category: "devtools",
		categoryLabel: { ja: "DevTools / OSS", en: "DevTools / OSS" },
		status: { ja: "OSS · Rust 2024", en: "OSS · Rust 2024" },
		role: { ja: "作者・メイン開発", en: "Creator & Maintainer" },
		tagline: {
			ja: "いつものターミナルに、小さな便利を。AWS SSO・Session Manager・トンネル・シェル補完をまとめる Rust 製 CLI。",
			en: "Small ergonomic upgrades for daily terminal work — unifying AWS SSO, Session Manager, port tunneling, and shell completions in Rust.",
		},
		overview: {
			ja: "日々の開発・運用で繰り返す AWS 操作を短いコマンドへ集約する Rust 製 CLI です。SSO プロファイルの一括生成・対話ログイン・カレントシェルのプロファイル切替・EC2 SSM 接続・踏み台トンネルまでシームレスにつなぎます。",
			en: "tora condenses repetitive AWS operations into crisp terminal commands: syncing SSO profiles, interactive login, shell profile switching, EC2 Session Manager access, and bastion port-forwarding.",
		},
		background: {
			ja: "複数アカウント・複数環境を跨ぐ AWS 運用では、プロファイル確認・SSO 再ログイン・SSM / ポートフォワードの長いコマンド入力が地味なストレスになります。毎日使う操作を安全かつ最速にするために Rust で実装しました。",
			en: "Working across multiple AWS accounts means frequent SSO logins, profile switches, and verbose SSM / tunnel commands. tora makes those daily operations fast, safe, and memorable.",
		},
		highlights: [
			{
				ja: "tora aws profile sync / sso / tora-use で複数 AWS アカウントの認証と切替を自動化",
				en: "Streamlined multi-account auth via `tora aws profile sync`, `sso`, and `tora-use`",
			},
			{
				ja: "tora aws ssm / tunnel で履歴優先の EC2 接続・RDS ポートフォワードを即実行",
				en: "History-aware EC2 Session Manager (`ssm`) and bastion port forwarding (`tunnel`)",
			},
			{
				ja: "プロンプト向けの高速ステータス出力（tora aws prompt）・シェル補完・自己更新に対応",
				en: "Fast prompt indicator (`tora aws prompt`), shell completions, and self-update support",
			},
		],
		architectureTitle: "tora-aws.sh",
		architectureDiagram: `$ tora aws profile sync   # Sync AWS SSO profiles
$ tora-use dev            # Switch AWS_PROFILE + SSO
$ tora aws status -s      # Check account & SSO TTL
$ tora aws ssm            # EC2 Session Manager
$ tora aws tunnel dev     # Bastion port forward`,
		stack: ["Rust", "CLI", "AWS SSO", "SSM / Tunnel", "macOS / Linux"],
		links: [
			{
				label: { ja: "GitHub (kkyosuke/tora)", en: "GitHub (kkyosuke/tora)" },
				url: "https://github.com/kkyosuke/tora",
				external: true,
			},
		],
	},
	{
		slug: "gutara-arcade",
		group: "personal",
		name: "gutara arcade",
		category: "games",
		categoryLabel: { ja: "Games / Indie", en: "Games / Indie" },
		status: { ja: "個人プロジェクト · Indie", en: "Personal · Indie" },
		role: { ja: "企画・開発・運営", en: "Design, Development & Publishing" },
		// TODO: gutara arcade の正式な説明・作品リスト・公開 URL が決まったら差し替えてください
		tagline: {
			ja: "肩の力を抜いて楽しめる体験を届ける、個人インディーゲーム制作プロジェクト。",
			en: "A personal indie game project crafting playful, laid-back interactive experiences.",
		},
		overview: {
			ja: "gutara arcade は、業務ソフトウェアや開発者ツールとはまた違うアプローチで「触っていて心地よい・つい遊んでしまう」体験を探求する個人ゲーム制作レーベルです。",
			en: "gutara arcade is a personal indie game label exploring tactile feel, lighthearted loops, and playful mechanics outside traditional business software.",
		},
		background: {
			ja: "普段のエンジニアリングとは異なる表現領域として、企画から実装・手触りの調整までを一貫して楽しむ場として立ち上げました。ゲーム制作で得たインタラクション設計の感覚は Web UI づくりにも還元されています。",
			en: "Started as a creative outlet to enjoy end-to-end game crafting — from concept and mechanics to tactile polish — with interaction insights feeding back into web UI craftsmanship.",
		},
		highlights: [
			{
				ja: "小さく作って手触りを磨くインディー開発スタイル",
				en: "Small-scope indie iterations focused on game feel and responsiveness",
			},
			{
				ja: "企画・ロジック・UI 演出までを一貫してプロトタイピング",
				en: "End-to-end prototyping spanning gameplay logic, visuals, and interactive polish",
			},
			{
				ja: "今後の公開タイトル・プレイリンクを随時追加予定",
				en: "Playable titles and release links will be published here as they launch",
			},
		],
		architectureTitle: "gutara-loop.txt",
		architectureDiagram: `[ Idea / Sketch ] ──▶ [ Playable Prototype ]
       ▲                        │
       │                        ▼
[ Polish & Ship ] ◀── [ Playtest & Tune Feel ]`,
		stack: ["Game Dev", "Interactive UI", "Indie"],
		links: [
			// TODO: gutara arcade の公式サイトやストア URL が確定したら追加してください
			{
				label: { ja: "GitHub プロフィール", en: "GitHub Profile" },
				url: GITHUB_PROFILE_URL,
				external: true,
			},
		],
	},
] as const;

export const OTHER_REPOSITORIES: readonly OtherRepositoryEntry[] = [
	{
		name: DEFAULT_MCP_DOMAIN,
		language: "MCP / Workers",
		url: DEFAULT_MCP_URL,
		summary: {
			ja: "開発プレイブック・標準ディレクトリ構成・開発規約・ワークフロープロンプトを任意の AI クライアントへ配信するリモート MCP サーバー（Streamable HTTP）。",
			en: "Remote MCP server (Streamable HTTP) delivering development playbooks, directory blueprints, guidelines, and workflow prompts to any AI client.",
		},
	},
	{
		name: "KKyosuke",
		language: "TypeScript",
		url: GITHUB_REPO_URL,
		summary: {
			ja: "本サイト（kyosuke.dev）・開発規約・開発支援 MCP（service/mcp）・環境構築メモを統合管理するモノレポ。",
			en: "Monorepo uniting this site (kyosuke.dev), dev guidelines, engineering MCP (service/mcp), and setup memos.",
		},
	},
] as const;

export function findProductBySlug(slug: string): ProductEntry | undefined {
	return PRODUCTS.find((product) => product.slug === slug);
}

export function getProductsByGroup(
	groupId: ProductGroupId,
): readonly ProductEntry[] {
	return PRODUCTS.filter((product) => product.group === groupId);
}
