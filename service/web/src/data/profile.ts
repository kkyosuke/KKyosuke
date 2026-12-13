export type SupportedLang = "ja" | "en";

export interface LocalizedText {
	ja: string;
	en: string;
}

export interface CareerEntry {
	period: string;
	role: LocalizedText;
	organization: LocalizedText;
	organizationUrl?: string;
	summary: LocalizedText;
	highlights: readonly LocalizedText[];
	stack: readonly string[];
}

export interface SkillGroup {
	category: LocalizedText;
	items: readonly string[];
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

export interface EngineeringPrinciple {
	code: string;
	title: LocalizedText;
	description: LocalizedText;
}

/**
 * kyosuke.dev のプロフィール・経歴・スキル・連絡先データ。
 * SNS アカウントやメールアドレス、経歴の詳細を更新する場合はこのファイルを編集してください。
 */
export const PROFILE = {
	name: "kyosuke",
	handle: "@kkyosuke",
	domain: "kyosuke.dev",
	location: {
		ja: "東京 / Japan",
		en: "Tokyo, Japan",
	},
	affiliation: {
		ja: "株式会社AccelHack",
		en: "AccelHack Inc.",
	},
	role: {
		ja: "Software Engineer",
		en: "Software Engineer",
	},
	availability: {
		code: "open_for_work",
		badge: {
			ja: "お仕事いつでも受け付けます",
			en: "Open for Work",
		},
		short: {
			ja: "開発・IT顧問・AI勉強会 随時受付中",
			en: "Available for Dev, IT Advisory & AI Workshops",
		},
	},
	heroHeadline: {
		ja: "AIと開発体験を、プロダクトから組織まで設計するエンジニア。",
		en: "Software engineer building AI products, Rust CLIs, and modern engineering workflows.",
	},
	heroLead: {
		ja: "AI 駆動開発プラットフォームや Rust 製開発者ツール、インディーゲームを手がけています。システム開発・IT 顧問・Claude Code などの AI 勉強会のご相談もいつでも受け付けています。",
		en: "Building AI-driven dev platforms, Rust developer tools, and indie games. Always open for software development, IT advisory, and hands-on AI workshops such as Claude Code.",
	},
	aboutParagraphs: [
		{
			ja: "日々の開発フローにある摩擦を取り除き、プロダクトづくりや本質的な意思決定に集中できる仕組みを設計することに関心があります。小さな粒度のコミットや一次ソースに基づいた判断、建設的なレビュー文化を大切にしています。",
			en: "I focus on removing friction from everyday software development so teams and individuals can spend more time on product quality and architecture. I value atomic commits, primary-source reasoning, and constructive code reviews.",
		},
		{
			ja: "自社・クライアント向けの AI プロダクトや業務システム開発に加え、AI エージェント並列開発ツール（usagi）や AWS 運用 CLI（tora）、個人ゲーム制作（gutara arcade）まで幅広く開発しています。現場での実践知をもとに、開発支援・IT 顧問・Claude Code などの AI 勉強会も随時お受けしています。",
			en: "Alongside building AI products and web applications, I craft Rust developer tools (usagi, tora) and indie games (gutara arcade). Drawing from hands-on production experience, I also take on development engagements, IT advisory, and AI engineering workshops.",
		},
	] as readonly LocalizedText[],
	principles: [
		{
			code: "01",
			title: {
				ja: "小さく作り、速く検証する",
				en: "Ship small, validate fast",
			},
			description: {
				ja: "コミット・PR・MVP のすべてを意味のある最小単位に保ち、手戻りコストとレビュー負荷を下げます。",
				en: "Keep commits, PRs, and MVPs atomic to minimize review load and accelerate real-world feedback.",
			},
		},
		{
			code: "02",
			title: {
				ja: "一次ソースと設計意図を残す",
				en: "Ground decisions in primary sources",
			},
			description: {
				ja: "公式仕様や計測結果に基づいて技術選定を行い、「なぜそうしたか」をコードとドキュメントに残します。",
				en: "Base technical choices on official specs and evidence, documenting the rationale for future readers.",
			},
		},
		{
			code: "03",
			title: {
				ja: "AI と人が気持ちよく協働する仕組み",
				en: "Human + AI workflows that scale",
			},
			description: {
				ja: "Claude Code や MCP、開発規約を接続し、ツール導入だけで終わらない再現性のある開発体験を設計します。",
				en: "Connect Claude Code, MCP, and clear team conventions so AI adoption translates into repeatable delivery.",
			},
		},
	] as readonly EngineeringPrinciple[],
	links: {
		home: "https://kyosuke.dev",
		docs: "https://kyosuke.dev/docs",
		mcp: "https://mcp.kyosuke.dev",
		mcpEndpoint: "https://mcp.kyosuke.dev/mcp",
		github: "https://github.com/kkyosuke",
		repo: "https://github.com/kkyosuke/KKyosuke",
		accelhack: "https://www.accelhack.com",
		// TODO: 必要に応じて X / Zenn などの公開 URL に差し替えてください
		x: "",
	},
	// TODO: メールアドレス・X・お問い合わせフォーム URL を確定したらここを更新してください
	contactChannels: [
		{
			id: "github",
			label: { ja: "GitHub", en: "GitHub" },
			value: "github.com/kkyosuke",
			href: "https://github.com/kkyosuke",
			note: {
				ja: "公開リポジトリ・OSS・コードベースはこちら",
				en: "Open-source repositories and public code",
			},
			external: true,
		},
		{
			id: "email",
			label: { ja: "Email（差し替え予定）", en: "Email (Update placeholder)" },
			value: "contact@kyosuke.dev",
			href: "mailto:contact@kyosuke.dev",
			note: {
				ja: "開発・IT顧問・AI勉強会のご相談（profile.ts で実アドレスに変更可能）",
				en: "Inquiries for dev, IT advisory, or AI workshops (editable in profile.ts)",
			},
			copyable: true,
		},
		{
			id: "mcp",
			label: { ja: "Personal MCP", en: "Personal MCP" },
			value: "mcp.kyosuke.dev",
			href: "https://mcp.kyosuke.dev",
			note: {
				ja: "kyosuke の開発規約・ペルソナを配信する個人用リモート MCP",
				en: "Personal remote MCP serving kyosuke's conventions and profile",
			},
			external: true,
		},
	] as readonly ContactChannel[],
	career: [
		{
			period: "Current",
			role: {
				ja: "Software Engineer",
				en: "Software Engineer",
			},
			organization: {
				ja: "株式会社AccelHack",
				en: "AccelHack Inc.",
			},
			organizationUrl: "https://www.accelhack.com",
			summary: {
				ja: "AI 駆動開発プラットフォーム「ADeT X」、簡易システム開発サービス「Tenpla」、AI プロダクト「AI Pal」などの自社プロダクト開発に加え、要件設計・アーキテクチャ設計・開発生産性向上に従事。",
				en: "Developing in-house products including ADeT X, Tenpla, and AI Pal, alongside architecture design, client delivery, and developer productivity initiatives.",
			},
			highlights: [
				{
					ja: "仕様書とコード・PR を接続する AI 駆動開発プラットフォーム「ADeT X」の開発",
					en: "Core engineering on ADeT X, an AI-driven spec-to-code platform",
				},
				{
					ja: "最短1週間で業務アプリを届ける簡易システム開発サービス「Tenpla」の設計・開発",
					en: "Rapid MVP & business application delivery via Tenpla",
				},
				{
					ja: "日々の思考やワークフローに寄り添う AI プロダクト「AI Pal」の企画・設計・開発",
					en: "Planning, design, and engineering for the AI companion product AI Pal",
				},
				{
					ja: "Claude Code・MCP を活用した開発プロセス整備と社内・社外向け AI 活用支援",
					en: "Designing Claude Code & MCP workflows and supporting AI adoption across teams",
				},
			],
			stack: ["TypeScript", "AI Agents", "AWS / Cloudflare", "Next.js / Hono"],
		},
		{
			period: "Ongoing",
			role: {
				ja: "Independent Builder / OSS & Advisory",
				en: "Independent Builder / OSS & Advisory",
			},
			organization: {
				ja: "kyosuke.dev · Personal Projects",
				en: "kyosuke.dev · Personal Projects",
			},
			summary: {
				ja: "Rust 製開発者ツール（usagi / tora）、インディーゲーム（gutara arcade）、個人用リモート MCP の開発・運用と、スポットの開発支援・IT顧問・AI勉強会を実施。",
				en: "Building Rust developer tools (usagi, tora), indie games (gutara arcade), and personal MCP infrastructure while taking on advisory and AI workshops.",
			},
			highlights: [
				{
					ja: "AI エージェント並列開発 TUI/CLI「usagi」・AWS 運用 CLI「tora」を Rust で継続開発",
					en: "Authoring and maintaining Rust CLIs usagi and tora on GitHub",
				},
				{
					ja: "開発規約と個人用リモート MCP（mcp.kyosuke.dev）を単一ソースで統合運用",
					en: "Operating kyosuke.dev guidelines and mcp.kyosuke.dev from a single repository",
				},
				{
					ja: "開発受託・IT顧問・Claude Code 実践勉強会のご相談を随時受付",
					en: "Available for engineering engagements, IT advisory, and Claude Code workshops",
				},
			],
			stack: ["Rust", "TypeScript", "Cloudflare Workers", "MCP", "Neovim"],
		},
	] as readonly CareerEntry[],
	skills: [
		{
			category: { ja: "Languages", en: "Languages" },
			items: ["TypeScript", "Rust", "Go", "Lua", "Python", "SQL"],
		},
		{
			category: { ja: "AI & Agents", en: "AI & Agents" },
			items: [
				"Claude Code",
				"Model Context Protocol (MCP)",
				"Vercel AI SDK",
				"Claude / Gemini",
				"AI Workflow Design",
			],
		},
		{
			category: { ja: "Web & Cloud", en: "Web & Cloud" },
			items: [
				"Cloudflare Workers",
				"AWS",
				"Hono",
				"Bun / Node.js",
				"D1 / KV / Queues",
				"Drizzle ORM",
			],
		},
		{
			category: { ja: "Editor & Workflow", en: "Editor & Workflow" },
			items: [
				"Neovim (lazy.nvim)",
				"Lazygit",
				"Biome",
				"Docker / Colima",
				"GitHub Actions",
			],
		},
	] as readonly SkillGroup[],
} as const;
