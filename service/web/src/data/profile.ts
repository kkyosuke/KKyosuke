import type { LocalizedText } from "../../../shared/lang";
import {
	DEFAULT_MCP_DOMAIN,
	DEFAULT_MCP_URL,
	DEFAULT_SITE_DOMAIN,
	GITHUB_PROFILE_URL,
	GITHUB_REPO_URL,
} from "../../../shared/url";
import {
	ACCELHACK_URL,
	CONTACT_EMAIL,
	CONTACT_EMAIL_HREF,
	PERSONAL_BRAND_NAME,
} from "../config/constants";

export interface ValueProposition {
	title: LocalizedText;
	description: LocalizedText;
}

export interface CoreStance {
	code: string;
	label: string;
	title: LocalizedText;
	description: LocalizedText;
}

export interface ActivityHighlight {
	name: LocalizedText;
	summary: LocalizedText;
	href: string;
}

export interface ActivityEntry {
	period: string;
	current?: boolean;
	organization: LocalizedText;
	organizationUrl?: string;
	subtitle: LocalizedText;
	summary: LocalizedText;
	highlights: readonly ActivityHighlight[];
}

export interface CareerEntry {
	period: string;
	current?: boolean;
	title: LocalizedText;
	role?: LocalizedText;
	url?: string;
}

export interface CapabilityLayer {
	id: string;
	eyebrow: string;
	title: LocalizedText;
	summary?: LocalizedText;
	tags?: readonly string[];
	footnote?: LocalizedText;
	footnoteHref?: string;
	isCraftLayer?: boolean;
}

export interface ContactChannel {
	id: string;
	label: LocalizedText;
	value: string;
	href: string;
	note: LocalizedText;
	external?: boolean;
	copyable?: boolean;
}

const CURRENT_AFFILIATION: LocalizedText = {
	ja: "株式会社AccelHack",
	en: "AccelHack Inc.",
};

const ACCELHACK_PERIOD = "2023 - PRESENT";

/**
 * kyosuke.dev のプロフィール・スタンス・取り組み・経歴・武器（Capabilities）・連絡先データ。
 * メールアドレスの正本は `src/config/constants.ts`（`CONTACT_EMAIL`）、SNS アカウントや紹介文の詳細は本ファイルを編集してください。
 */
export const PROFILE = {
	name: "kyosuke",
	tradeName: PERSONAL_BRAND_NAME,
	handle: "@kkyosuke",
	domain: DEFAULT_SITE_DOMAIN,
	mcpDomain: DEFAULT_MCP_DOMAIN,
	location: {
		ja: "東京 / Japan",
		en: "Tokyo, Japan",
	},
	affiliation: CURRENT_AFFILIATION,
	role: {
		ja: "夢の実現と自由を届ける伴走パートナー",
		en: "Product Builder & Delivery Partner",
	},
	availability: {
		code: "open_for_work",
		badge: {
			ja: "お仕事いつでも受け付けます",
			en: "Open for Work",
		},
		short: {
			ja: "伴走型開発・IT 顧問・AI 勉強会 随時受付中",
			en: "Available for Delivery Partnership, IT Advisory & AI Workshops",
		},
	},
	heroHeadline: {
		ja: "システムと AI の力で、ヒトを楽に、もっと自由に。",
		en: "Freeing people through systems and AI, so more dreams become real.",
	},
	heroHeadlineLines: {
		ja: ["システムと AI の力で、", "ヒトを楽に、もっと自由に。"],
		en: [
			"Freeing people through systems and AI,",
			"so more dreams become real.",
		],
	},
	heroLead: {
		ja: "「コードを書くエンジニア」ではなく、夢の実現と自由を届ける人間でありたい。面倒な手作業や技術的な壁をシステムと AI に任せて、誰もが「本当にやりたいこと」に時間と情熱を使えるように——構想・最適解の検討からデリバリーまで伴走します。",
		en: "Not just an engineer who writes code — a partner dedicated to turning ambitions into reality and giving people back their freedom. I use systems and AI to remove everyday friction, staying side-by-side from questioning what is optimal all the way to delivery.",
	},
	philosophyHeading: {
		ja: "「つくること」は手段。届けたいのは、その先にある自由。",
		en: "Technology is the means. Freedom is the outcome.",
	},
	aboutParagraphs: [
		{
			ja: "世の中には「やりたいことがあるのに、日々の雑務や手作業に追われて動けない」「頭の中に理想があるのに、形にする手段がなくて諦めてしまう」という壁がたくさんあります。システムや AI の本当の価値は、技術の高度さそのものではなく、人の負担を軽くし、時間と選択肢の余白を生み、挑戦を現実へ近づけることにあると考えています。",
			en: "Too many good ideas stall because people are buried in manual work or blocked by technical barriers. The true value of software and AI isn't technical elegance for its own sake — it's lifting the burden off people, creating room to breathe, and making meaningful ambitions achievable.",
		},
		{
			ja: "だからこそ、私は自分を「言われた仕様を実装するエンジニア」とは定義していません。事業や個人の「こうありたい」という目的を起点に、本当にそれが最適な打ち手なのかを一緒に考え抜き、構想・仕組みづくり・実装・現場へのデリバリーまで一貫して伴走する——それが私の立ち位置です。",
			en: "That's why I don't define myself as an engineer waiting for tickets. Starting from your real goals and constraints, I examine what is genuinely optimal — then stay side-by-side from framing and architecture all the way to real-world delivery and adoption.",
		},
	] as readonly LocalizedText[],
	valuesProvided: [
		{
			title: { ja: "楽にする仕組み", en: "Effortless workflows" },
			description: {
				ja: "面倒・属人化・手戻りをシステムと AI で取り除く",
				en: "Removing drudgery and bottlenecks with systems & AI",
			},
		},
		{
			title: { ja: "夢を形にする実行力", en: "Momentum from idea to reality" },
			description: {
				ja: "構想を止めず、動く現実へ最短距離で届ける",
				en: "Shipping tangible outcomes quickly without stalling",
			},
		},
		{
			title: { ja: "自由の拡大", en: "More freedom" },
			description: {
				ja: "人が本来やりたかった挑戦や遊びに使える余白をつくる",
				en: "Giving back time, options, and space to pursue what matters",
			},
		},
	] as readonly ValueProposition[],
	engagementStyle: {
		ja: "目的起点の最適解検討から、設計・実装・デリバリー・定着まで一貫する伴走型パートナー。",
		en: "Side-by-side partner from questioning the premise to shipping and team adoption.",
	},
	stances: [
		{
			code: "01",
			label: "OPTIMALITY",
			title: {
				ja: "何をベースに、本当にそれが最適かを考え抜く",
				en: "Question what is truly optimal from first principles",
			},
			description: {
				ja: "「システムを作る」「AI を導入する」をゴールにしません。目指す未来・現場の実態・時間やコストの制約をベースに、既存ツールの活用や業務の見直し、「作らない判断」も含めて最も効く打ち手を一緒に見極めます。",
				en: "Building software or adding AI is never the default answer. Grounded in your goals, real-world constraints, and team context, we weigh every option — including simplifying workflows or not building at all.",
			},
		},
		{
			code: "02",
			label: "DELIVERY",
			title: {
				ja: "作って終わりではなく、届く・使われるまで設計する",
				en: "Design all the way through delivery and adoption",
			},
			description: {
				ja: "綺麗な提案書や動くだけの試作品では、まだ誰も楽になっていません。小さく速く届けて現場で確かめ、運用のしやすさや引き継ぎ・定着まで含めた「実際に価値が生まれるデリバリー」まで責任を持ってつなぎます。",
				en: "A slide deck or an unused prototype frees no one. I design for real-world rollout — shipping small, validating with real users, and ensuring operations, handoff, and lasting impact work smoothly.",
			},
		},
		{
			code: "03",
			label: "COMPANION",
			title: {
				ja: "発注と受注ではなく、同じ目線で伴走する",
				en: "Walk side-by-side so freedom stays with you",
			},
			description: {
				ja: "仕様書を投げ合う関係ではなく、同じ景色を見ながら対話し、状況に合わせてしなやかに軌道修正します。仕組みと AI が「自分たちの武器」として根づき、私から離れたあとも自走できる自由が残る関わり方を目指しています。",
				en: "Rather than a transactional vendor handoff, I work alongside you — iterating candidly as reality unfolds, and leaving behind tools, habits, and clarity so your team stays independent and free.",
			},
		},
	] as readonly CoreStance[],
	activities: [
		{
			period: ACCELHACK_PERIOD,
			current: true,
			organization: CURRENT_AFFILIATION,
			organizationUrl: ACCELHACK_URL,
			subtitle: {
				ja: "自社プロダクト企画・設計・開発 / 企業向け伴走支援",
				en: "In-house Products & Client Delivery Partnership",
			},
			summary: {
				ja: "「アイデアはあるのに形にできない」「仕様と現場のズレに消耗する」といった壁をシステムと AI の力で溶かし、つくる人・挑戦する人が本来の価値創造に集中できるプロダクトと支援を届けています。",
				en: "Building products and partnerships that dissolve the friction between ambition and execution — so teams can spend less energy on misalignment and more on creating real value.",
			},
			highlights: [
				{
					name: { ja: "ADeT X", en: "ADeT X" },
					summary: {
						ja: "仕様と実装のズレ・確認作業の消耗から開発チームを解放し、本来のプロダクトづくりに集中できる基盤。",
						en: "Frees teams from spec-code drift and endless alignment overhead so they can focus on product craft.",
					},
					href: "/products/adet-x",
				},
				{
					name: { ja: "Tenpla", en: "Tenpla" },
					summary: {
						ja: "「まず試したい」を最短 1 週間で現実に。構想検証や現場の業務改善を軽やかに前へ進める仕組み。",
						en: 'Turns "I want to try this" into working software in as fast as one week — lowering the barrier to act.',
					},
					href: "/products/tenpla",
				},
				{
					name: { ja: "AI Pal", en: "AI Pal" },
					summary: {
						ja: "日々の思考やタスクに AI が自然に寄り添い、人の頭と時間に余白をつくる相棒プロダクト。",
						en: "An approachable AI partner that quietly supports everyday thinking and frees mental bandwidth.",
					},
					href: "/products/ai-pal",
				},
			],
		},
		{
			period: "ONGOING",
			current: false,
			organization: {
				ja: `${PERSONAL_BRAND_NAME}（個人プロジェクト・伴走支援）`,
				en: `${PERSONAL_BRAND_NAME} (Personal Creations & Advisory)`,
			},
			subtitle: {
				ja: `個人屋号 · ${DEFAULT_SITE_DOMAIN}`,
				en: `Independent Trade Name · ${DEFAULT_SITE_DOMAIN}`,
			},
			summary: {
				ja: "日々の作業にある小さなストレスを解消する道具づくりから、純粋に楽しむためのインディーゲーム制作、そして企業・個人の「やりたい」を形にする伴走支援（開発・IT 顧問・実践 AI 勉強会）まで取り組んでいます。",
				en: "From tools that erase repetitive daily friction, to playful indie games celebrating joy itself, to hands-on advisory and AI workshops helping teams turn ideas into reality.",
			},
			highlights: [
				{
					name: { ja: "usagi / tora", en: "usagi / tora" },
					summary: {
						ja: "AI エージェント並列作業やクラウド運用の面倒な手間を削り、創造に没頭できる時間を守るツール群。",
						en: "Fast tools that eliminate repetitive AI workflow and cloud ops friction so builders stay in flow.",
					},
					href: "/products/usagi",
				},
				{
					name: { ja: "gutara arcade", en: "gutara arcade" },
					summary: {
						ja: "効率化の先にある「肩の力を抜いて楽しむ時間」そのものを届ける、個人インディーゲーム制作。",
						en: "Indie games crafted for lighthearted joy — honoring playfulness as part of true freedom.",
					},
					href: "/products/gutara-arcade",
				},
				{
					name: { ja: "伴走型ワーク", en: "Advisory & AI Workshops" },
					summary: {
						ja: "構想整理・最適解の検討・デリバリー・AI 活用定着（Claude Code 等）まで、現場に合わせて伴走。",
						en: "Partnering with teams on framing, optimal solutions, delivery, and hands-on AI adoption.",
					},
					href: "/work",
				},
			],
		},
	] as readonly ActivityEntry[],
	career: [
		{
			period: ACCELHACK_PERIOD,
			current: true,
			title: CURRENT_AFFILIATION,
			role: {
				ja: "CTO",
				en: "CTO",
			},
			url: ACCELHACK_URL,
		},
		{
			period: "2021 - 2023",
			title: {
				ja: "Lacicu",
				en: "Lacicu",
			},
			role: {
				ja: "CTO",
				en: "CTO",
			},
		},
		{
			period: "2019 - 2021",
			title: {
				ja: "Yahoo! Japan",
				en: "Yahoo! Japan",
			},
		},
		{
			period: "2019",
			title: {
				ja: "東京大学大学院を卒業",
				en: "Graduated from the Graduate School of The University of Tokyo",
			},
		},
	] as readonly CareerEntry[],
	capabilityLayers: [
		{
			id: "upper",
			eyebrow: "LAYER 01 · UPPER",
			title: {
				ja: "構想・最適解の検討・伴走",
				en: "Framing, Strategy & Partnership",
			},
			summary: {
				ja: "目的・課題の構造化 / 「作る・作らない」を含めた最適解の判断 / 業務・体験フロー設計 / AI 活用の組織定着・ハンズオン伴走",
				en: "Problem framing & goal alignment · Build-vs-simplify decisions · Workflow & experience design · Practical AI adoption across teams",
			},
		},
		{
			id: "architecture",
			eyebrow: "LAYER 02 · ARCHITECTURE",
			title: {
				ja: "プロダクト・AI 仕組み設計",
				en: "Product & AI System Design",
			},
			summary: {
				ja: "最短距離での MVP・プロトタイプ検証 / AI エージェント・MCP・自動化ワークフロー設計 / 運用と拡張性まで見据えたアーキテクチャ",
				en: "Rapid MVP validation · AI agents, MCP & automation workflows · Maintainable architecture designed for real-world operations",
			},
		},
		{
			id: "craft",
			eyebrow: "LAYER 03 · CRAFT",
			title: {
				ja: "実装・デリバリー基盤",
				en: "Hands-on Delivery Craft",
			},
			tags: [
				"TypeScript",
				"Rust",
				"Go",
				"Python",
				"Claude Code / MCP",
				"Cloudflare Workers",
				"AWS",
				"Next.js / Hono",
			],
			footnote: {
				ja: "開発時の品質・レビュー基準は公開ガイドライン（/docs）にまとめています。",
				en: "Detailed coding and review standards are published openly in /docs.",
			},
			footnoteHref: "/docs",
			isCraftLayer: true,
		},
	] as readonly CapabilityLayer[],
	contactEmail: CONTACT_EMAIL,
	links: {
		mcp: DEFAULT_MCP_URL,
		github: GITHUB_PROFILE_URL,
		repo: GITHUB_REPO_URL,
		accelhack: ACCELHACK_URL,
		email: CONTACT_EMAIL_HREF,
	},
	// TODO: X などの SNS リンクを追加する場合はここを更新してください
	contactChannels: [
		{
			id: "github",
			label: { ja: "GitHub", en: "GitHub" },
			value: "github.com/kkyosuke",
			href: GITHUB_PROFILE_URL,
			note: {
				ja: "公開プロダクト・OSS・規約はこちら",
				en: "Public products, OSS, and guidelines",
			},
			external: true,
		},
		{
			id: "email",
			label: { ja: "Email", en: "Email" },
			value: CONTACT_EMAIL,
			href: CONTACT_EMAIL_HREF,
			note: {
				ja: "構想整理・伴走開発・IT 顧問・AI 勉強会のご相談はこちら",
				en: "For project framing, delivery partnership, IT advisory, or AI workshops",
			},
			copyable: true,
		},
		{
			id: "mcp",
			label: { ja: "Remote Dev MCP", en: "Remote Dev MCP" },
			value: DEFAULT_MCP_DOMAIN,
			href: DEFAULT_MCP_URL,
			note: {
				ja: "開発プレイブック・標準ディレクトリ構成・開発規約を配信するリモート MCP",
				en: "Remote MCP serving development playbooks, directory blueprints, and engineering guidelines",
			},
			external: true,
		},
	] as readonly ContactChannel[],
} as const;
