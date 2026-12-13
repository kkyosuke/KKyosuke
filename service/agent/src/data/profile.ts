export type SupportedLang = "ja" | "en";

export interface LocalizedText {
	ja: string;
	en: string;
}

export interface CareerEntry {
	period: string;
	role: LocalizedText;
	organization: LocalizedText;
	summary: LocalizedText;
}

export interface SkillGroup {
	category: LocalizedText;
	items: readonly string[];
}

export interface ServiceItem {
	id: string;
	eyebrow: string;
	title: string;
	url: string;
	urlLabel: string;
	status: LocalizedText;
	description: LocalizedText;
	highlights: readonly LocalizedText[];
	stack: readonly string[];
}

export interface ProjectItem {
	name: string;
	language: string;
	repoUrl: string;
	summary: LocalizedText;
}

export interface McpPromptSummary {
	name: string;
	args: string;
	description: LocalizedText;
}

export interface McpToolSummary {
	name: string;
	args: string;
	description: LocalizedText;
}

export interface McpResourceSummary {
	uri: string;
	description: LocalizedText;
}

/**
 * ホームページのプロフィール・サービス・制作物データ。
 * 自己紹介や経歴・リンクを更新する場合はこのファイルを編集してください。
 */
export const PROFILE = {
	name: "kyosuke",
	handle: "@kkyosuke",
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
	heroHeadline: {
		ja: "AIと開発体験を、自分の手で設計するエンジニア。",
		en: "Software engineer crafting AI agents, CLIs, and developer workflows.",
	},
	heroLead: {
		ja: "TypeScript / Cloudflare Workers によるエージェントシステムや、Rust 製 CLI、そして接続するだけで自分専用のカスタマイズ LLM になる個人用 MCP サーバーを開発しています。",
		en: "Building automated GitHub & Slack AI agents on Cloudflare Workers, Rust CLIs, and a personal remote MCP server that turns any LLM into my customized engineering partner.",
	},
	aboutParagraphs: [
		{
			ja: "日々の開発フローにある摩擦を減らし、設計・レビュー・意思決定に集中できる環境をつくることに関心があります。小さな粒度のコミットや一次ソースに基づいた判断など、チームと自分の両方が気持ちよく開発を続けられる仕組みづくりを大切にしています。",
			en: "I focus on removing friction from everyday engineering workflows so teams and individuals can spend more time on architecture and clear decisions. I value atomic commits, primary-source reasoning, and constructive code reviews.",
		},
		{
			ja: "このサイト（ai.kyosuke.dev）は自身のポートフォリオ兼ハブとして運用しており、裏側では GitHub PR 自動レビューエージェント・Slack アシスタントが稼働しています。あわせて個人用 MCP（mcp.kyosuke.dev）を通じて、どの LLM クライアントからでも自分の開発規約とスタイルをそのまま呼び出せる構成にしています。",
			en: "This site (ai.kyosuke.dev) serves as my personal hub while running my GitHub PR review agent and Slack assistant under the hood. Alongside it, mcp.kyosuke.dev exposes my personal customization profile and guidelines to any MCP-compatible LLM client.",
		},
	] as readonly LocalizedText[],
	links: {
		github: "https://github.com/kkyosuke",
		repo: "https://github.com/kkyosuke/KKyosuke",
		home: "https://ai.kyosuke.dev",
		mcp: "https://mcp.kyosuke.dev",
		mcpEndpoint: "https://mcp.kyosuke.dev/mcp",
		docs: "https://kyosuke.dev",
	},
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
			summary: {
				ja: "Webアプリケーション設計・開発、AIエージェントおよび開発生産性向上の基盤づくりに従事。",
				en: "Designing and building web applications, AI agent workflows, and developer productivity tooling.",
			},
		},
		{
			period: "Ongoing",
			role: {
				ja: "Personal AI & OSS Builder",
				en: "Personal AI & OSS Builder",
			},
			organization: {
				ja: "kyosuke.dev / ai.kyosuke.dev / mcp.kyosuke.dev",
				en: "kyosuke.dev / ai.kyosuke.dev / mcp.kyosuke.dev",
			},
			summary: {
				ja: "PR 自動レビューエージェント、個人用リモート MCP サーバー、Rust 製エージェント CLI などを継続的に開発・運用。",
				en: "Building and operating personal developer infrastructure including PR review agents, a personal MCP server, and Rust CLIs.",
			},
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
				"Model Context Protocol (MCP)",
				"Vercel AI SDK",
				"Claude / Gemini",
				"GitHub App Automation",
				"Slack Bots",
			],
		},
		{
			category: { ja: "Web & Edge", en: "Web & Edge" },
			items: [
				"Cloudflare Workers",
				"Hono",
				"Bun",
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
	services: [
		{
			id: "agent",
			eyebrow: "01 · AI AGENT SERVICE",
			title: "ai.kyosuke.dev",
			url: "https://ai.kyosuke.dev",
			urlLabel: "ai.kyosuke.dev",
			status: {
				ja: "稼働中 · Cloudflare Workers",
				en: "Live · Cloudflare Workers",
			},
			description: {
				ja: "GitHub Webhook と Slack App を統合したエッジ稼働の AI エージェントシステム。PR の自動初回レビュー・再レビュー・スレッド返信と、Slack 上からの設定変更・ボット対話を担います。",
				en: "Edge-hosted AI agent integrating GitHub Webhooks and Slack. Automates initial PR reviews, incremental re-reviews, and review thread replies, paired with interactive Slack App Home controls.",
			},
			highlights: [
				{
					ja: "Cloudflare Queues による非同期 PR レビュー＆インライン指摘投稿",
					en: "Asynchronous PR reviews & inline comment posting via Cloudflare Queues",
				},
				{
					ja: "Slack App Home から利用モデル・自動レビュー ON/OFF・ログレベルを動的変更",
					en: "Dynamic model, auto-review, and log-level configuration via Slack App Home",
				},
				{
					ja: "本ホームページおよび開発規約ドキュメントリーダーを同一 Worker に統合",
					en: "Unified hosting of this personal homepage and in-site guideline reader",
				},
			],
			stack: [
				"Cloudflare Workers",
				"Hono",
				"D1 / KV / Queues",
				"Vercel AI SDK",
				"Octokit",
			],
		},
		{
			id: "mcp",
			eyebrow: "02 · PERSONAL REMOTE MCP",
			title: "mcp.kyosuke.dev",
			url: "https://mcp.kyosuke.dev",
			urlLabel: "mcp.kyosuke.dev/mcp",
			status: {
				ja: "Streamable HTTP · 個人用",
				en: "Streamable HTTP · Personal",
			},
			description: {
				ja: "接続するだけで任意の LLM を kyosuke 専用にカスタマイズするリモート MCP サーバー。接続時の自動 Instructions、開発規約ベースのプロンプト、自律参照用ツールおよびリソースを提供します。",
				en: "Personal remote MCP server that turns any connected LLM into kyosuke's customized assistant using automatic initialize instructions, guideline-backed Prompts, Tools, and Resources.",
			},
			highlights: [
				{
					ja: "ワンライナー（/install.sh）で Antigravity・Claude Code・Codex CLI の MCP と SessionStart Hook を一括設定",
					en: "One-liner (/install.sh) installs MCP + SessionStart Hook across Antigravity, Claude Code, and Codex CLI",
				},
				{
					ja: "コミット・PR・レビュー・Issue・ドキュメント作成用の 6 つの MCP Prompts とルール検索ツールを提供",
					en: "Six MCP Prompts covering persona, commits, PRs, reviews, issues, and documentation plus rule search",
				},
				{
					ja: "Bearer トークン認証（MCP_AUTH_TOKEN）＋ローカルキャッシュによるオフライン耐性を実装",
					en: "Constant-time Bearer token auth (MCP_AUTH_TOKEN) plus local offline cache fallback",
				},
			],
			stack: [
				"Cloudflare Workers",
				"Hono",
				"MCP SDK",
				"Streamable HTTP",
				"Agy / Claude / Codex",
			],
		},
	] as readonly ServiceItem[],
	projects: [
		{
			name: "usagi.ai",
			language: "Rust",
			repoUrl: "https://github.com/kkyosuke/usagi.ai",
			summary: {
				ja: "AI エージェントの実行・管理をシンプルに行うための Rust 製 CLI ツール。",
				en: "A simple Rust CLI for running and managing AI agents.",
			},
		},
		{
			name: "usagi",
			language: "Rust",
			repoUrl: "https://github.com/kkyosuke/usagi",
			summary: {
				ja: "Rust で開発している個人ユーティリティ・実験プロジェクト。",
				en: "Personal Rust developer utility and experimentation repository.",
			},
		},
		{
			name: "tora",
			language: "Rust",
			repoUrl: "https://github.com/kkyosuke/tora",
			summary: {
				ja: "Rust によるツール・システム開発プロジェクト。",
				en: "Rust tooling and systems programming project.",
			},
		},
		{
			name: "nvim",
			language: "Lua",
			repoUrl: "https://github.com/kkyosuke/nvim",
			summary: {
				ja: "lazy.nvim をベースに構成した個人用 Neovim 設定ファイル群。",
				en: "Personal Neovim configuration managed with lazy.nvim.",
			},
		},
		{
			name: "KKyosuke",
			language: "TypeScript",
			repoUrl: "https://github.com/kkyosuke/KKyosuke",
			summary: {
				ja: "開発規約（kyosuke.dev）・AI Agent（service/agent）・個人用 MCP（service/mcp）・環境構築メモをまとめたモノレポ。",
				en: "Monorepo uniting dev guidelines (kyosuke.dev), AI Agent (service/agent), Personal MCP (service/mcp), and setup memos.",
			},
		},
	] as readonly ProjectItem[],
	mcpCatalog: {
		prompts: [
			{
				name: "kyosuke-mode",
				args: "focus?, lang?",
				description: {
					ja: "個人用カスタマイズプロファイル（技術スタック・対話スタイル・開発原則）をセッション全体に適用します。",
					en: "Applies kyosuke's full customization profile (stack, communication style, engineering principles) to the session.",
				},
			},
			{
				name: "commit-message",
				args: "changes, ticketId?, lang?",
				description: {
					ja: "コミット規約（docs/{lang}/code/commit.md）に従った最小粒度・Why 重視のコミットメッセージを生成します。",
					en: "Generates atomic commit messages following docs/{lang}/code/commit.md.",
				},
			},
			{
				name: "create-pr",
				args: "summary, changes?, ticketId?, lang?",
				description: {
					ja: "PR 作成方針（一次ソース・影響範囲・テストエビデンス・セルフレビュー観点）に沿った PR 下書きを作成します。",
					en: "Drafts PR title and body following the PR Creation Policy (purpose, impact, primary sources, test evidence).",
				},
			},
			{
				name: "code-review",
				args: "diff, context?, includeNits?, lang?",
				description: {
					ja: "コードレビュー観点（8項目チェック＋must/want/nits/Q プレフィックス）に基づき建設的なレビューを行います。",
					en: "Conducts constructive code reviews using the 8-point checklist and must/want/nits/Q prefixes.",
				},
			},
			{
				name: "create-issue",
				args: "topic, type?, details?, lang?",
				description: {
					ja: "Issue 作成方針（1 Issue = 1 目的・明確な完了条件 DoD・バグ/機能テンプレート）で Issue を起票します。",
					en: "Drafts structured bug or feature Issues with clear Definition of Done.",
				},
			},
			{
				name: "write-doc",
				args: "topic, docType?, context?, lang?",
				description: {
					ja: "ドキュメントの書き方（README / 設計書 / ADR テンプレート・結論ファースト・一次ソース）に沿って文書を作成します。",
					en: "Drafts READMEs, design docs, or ADRs following kyosuke's Documentation Guidelines.",
				},
			},
		] as readonly McpPromptSummary[],
		tools: [
			{
				name: "get_persona",
				args: "(none)",
				description: {
					ja: "kyosuke の個人 LLM カスタマイズプロファイル本文を返します。",
					en: "Returns kyosuke's personal LLM customization profile.",
				},
			},
			{
				name: "list_guidelines",
				args: "(none)",
				description: {
					ja: "提供中の開発規約・実装ルール・ドキュメント方針・環境構築メモの一覧と URI を返します。",
					en: "Lists all development guidelines, implementation/doc rules, and setup memos with URIs.",
				},
			},
			{
				name: "get_guideline",
				args: "topic, lang?",
				description: {
					ja: "指定トピック（commit / issue / pull-request / review / implementation / documentation）を ja/en で取得します。",
					en: "Fetches a guideline or rule (commit, issue, pull-request, review, implementation, documentation) in ja or en.",
				},
			},
			{
				name: "search_rules",
				args: "query?, category?, lang?",
				description: {
					ja: "実装ルール・ドキュメント方針・開発規約・環境構築メモをキーワードおよびカテゴリで横断検索します。",
					en: "Searches across implementation rules, documentation guides, dev conventions, and setup notes.",
				},
			},
			{
				name: "get_hook_setup",
				args: "target?, scope?",
				description: {
					ja: "Antigravity / Claude Code / Codex CLI 向けのワンライナー導入コマンドと管理対象ファイル一覧を返します。",
					en: "Returns the one-liner installer command and managed config paths for Agy, Claude Code, and Codex CLI.",
				},
			},
			{
				name: "get_setup_guide",
				args: "topic",
				description: {
					ja: "Mac / Neovim / nvm / Firebase のローカル環境構築メモを取得します。",
					en: "Fetches local setup notes for mac, neovim, nvm, or firebase.",
				},
			},
		] as readonly McpToolSummary[],
		resources: [
			{
				uri: "kyosuke://persona",
				description: {
					ja: "個人 LLM カスタマイズプロファイル（service/mcp/src/persona/persona.md）",
					en: "Personal LLM customization profile (service/mcp/src/persona/persona.md)",
				},
			},
			{
				uri: "kyosuke://guidelines/{ja|en}/{commit|issue|pull-request|review|implementation|documentation}",
				description: {
					ja: "日英バイリンガルの開発規約・実装ルール・ドキュメント方針（計 12 リソース）",
					en: "Bilingual dev guidelines, implementation rules, and doc policies (12 resources total)",
				},
			},
			{
				uri: "kyosuke://setup/{mac|neovim|nvm|firebase}",
				description: {
					ja: "開発環境セットアップ・インストール手順メモ（計 4 リソース）",
					en: "Development environment setup and installation memos (4 resources total)",
				},
			},
		] as readonly McpResourceSummary[],
	},
} as const;
