import type { LocalizedText } from "./profile";

export interface WorkOffering {
	id: string;
	num: string;
	title: LocalizedText;
	summary: LocalizedText;
	recommendedFor: readonly LocalizedText[];
	deliverables: readonly LocalizedText[];
	tags: readonly string[];
}

export interface EngagementStep {
	step: string;
	title: LocalizedText;
	description: LocalizedText;
}

/**
 * お仕事依頼・相談ページ（/work）およびトップページのお仕事セクション用データ。
 * 対応メニューや進め方の文言を更新する場合はこのファイルを編集してください。
 */
export const WORK_DATA = {
	headline: {
		ja: "お仕事、いつでも受け付けます。",
		en: "Always open for engineering work, advisory, and AI workshops.",
	},
	lead: {
		ja: "システム・AI プロダクト開発から、開発組織の IT 顧問、Claude Code などの実践的な AI 勉強会まで、スポット・継続問わずお気軽にご相談ください。",
		en: "Available for hands-on product development, ongoing IT & technical advisory, and practical AI workshops such as Claude Code — both spot engagements and ongoing partnerships.",
	},
	offerings: [
		{
			id: "development",
			num: "01 // DEVELOPMENT",
			title: {
				ja: "開発",
				en: "Software & AI Development",
			},
			summary: {
				ja: "Web アプリケーション・業務システム・MVP 開発から、AI エージェントや MCP 連携を組み込んだ機能開発まで、設計と実装を一貫して担当します。",
				en: "End-to-end design and implementation across web apps, rapid MVPs, AI agent integrations, MCP servers, and developer tooling.",
			},
			recommendedFor: [
				{
					ja: "新規プロダクトや MVP を小さく速く形にして検証したい",
					en: "Teams wanting to build and validate a new product or MVP quickly",
				},
				{
					ja: "LLM・AI エージェント・MCP を既存サービスや社内業務へ組み込みたい",
					en: "Integrating LLMs, AI agents, or MCP into existing products or internal workflows",
				},
				{
					ja: "設計品質と保守性を保ちつつ開発スピードを上げたい",
					en: "Accelerating delivery without sacrificing architecture or maintainability",
				},
			],
			deliverables: [
				{
					ja: "要件整理・アーキテクチャ設計・技術選定",
					en: "Scoping, architecture design, and technology selection",
				},
				{
					ja: "TypeScript / Rust / Cloudflare / AWS を中心とした実装・テスト",
					en: "Full-stack & systems implementation in TypeScript, Rust, Cloudflare, and AWS",
				},
				{
					ja: "CI/CD・開発規約整備を含めた引き継ぎやすい開発体制づくり",
					en: "Maintainable handoff with CI/CD, tests, and clear documentation",
				},
			],
			tags: ["TypeScript", "Rust", "AI / MCP", "Web / Cloud", "MVP"],
		},
		{
			id: "advisory",
			num: "02 // IT ADVISORY",
			title: {
				ja: "IT 顧問",
				en: "IT & Technical Advisory",
			},
			summary: {
				ja: "技術選定・設計レビュー・開発プロセスの改善・AI 駆動開発の導入まで、チームや経営の壁打ち相手として継続的に伴走します。",
				en: "Ongoing technical partner for architecture reviews, technology decisions, engineering process improvement, and AI-assisted development adoption.",
			},
			recommendedFor: [
				{
					ja: "アーキテクチャ設計や技術選定を第三者の視点で相談したい",
					en: "Wanting an experienced second opinion on architecture and tech stack choices",
				},
				{
					ja: "コードレビュー文化・PR 運用・ドキュメント体制を整えたい",
					en: "Improving code review culture, PR workflows, and engineering documentation",
				},
				{
					ja: "外注・開発ベンダーとのやり取りや見積もり妥当性を技術面から支援してほしい",
					en: "Technical guidance when working with external vendors or planning roadmaps",
				},
			],
			deliverables: [
				{
					ja: "定例ミーティング（隔週 / 月次など）＋ チャットでの随時技術相談",
					en: "Regular sync sessions plus async chat support for day-to-day technical decisions",
				},
				{
					ja: "設計レビュー・コードレビュー・開発ガイドライン整備",
					en: "Architecture reviews, PR/code review mentoring, and engineering guidelines",
				},
				{
					ja: "開発組織への AI ツール・ワークフロー定着支援",
					en: "Guiding practical adoption of AI coding tools across your engineering team",
				},
			],
			tags: ["Architecture", "Tech Advisory", "Code Review", "DX / Process"],
		},
		{
			id: "ai-workshop",
			num: "03 // AI WORKSHOPS",
			title: {
				ja: "Claude Code などの AI 勉強会",
				en: "Claude Code & AI Workshops",
			},
			summary: {
				ja: "Claude Code や MCP・AI エージェントを日々の開発現場で活かすための実践的な勉強会・ハンズオンを、チーム構成に合わせて開催します。",
				en: "Hands-on workshops and team training for adopting Claude Code, MCP, and AI coding agents effectively in real engineering workflows.",
			},
			recommendedFor: [
				{
					ja: "Claude Code を導入したが、チーム全体での活用レベルを底上げしたい",
					en: "Teams that adopted Claude Code and want everyone using it effectively",
				},
				{
					ja: "CLAUDE.md・Skills・MCP・開発規約をどう組み合わせるか実践例を知りたい",
					en: "Learning how to combine CLAUDE.md, MCP, and team conventions in practice",
				},
				{
					ja: "単発の座学ではなく、実務リポジトリに近い題材でライブ実演してほしい",
					en: "Preferring live demos and hands-on sessions over abstract slide decks",
				},
			],
			deliverables: [
				{
					ja: "Claude Code 基礎〜応用（並列 worktree 開発・レビュー自動化・MCP 連携）",
					en: "Claude Code from fundamentals to advanced workflows (worktrees, reviews, MCP)",
				},
				{
					ja: "現場の言語・フレームワーク・課題に合わせたカスタムハンズオン",
					en: "Tailored hands-on curriculum aligned with your stack and team goals",
				},
				{
					ja: "勉強会後の Q&A・社内ガイドライン叩き台の提供",
					en: "Interactive Q&A and actionable starter guidelines for your team",
				},
			],
			tags: ["Claude Code", "MCP", "AI Agents", "Hands-on", "Team Training"],
		},
	] as readonly WorkOffering[],
	steps: [
		{
			step: "01",
			title: { ja: "まずは気軽に相談", en: "Initial Chat" },
			description: {
				ja: "「こんなこと相談できる？」くらいの粒度で大丈夫です。現状の課題ややりたいことを簡単にお聞かせください。",
				en: "Even a rough idea or question is welcome. Share what you are trying to build or improve.",
			},
		},
		{
			step: "02",
			title: { ja: "スコープ・進め方のご提案", en: "Scope & Proposal" },
			description: {
				ja: "開発・顧問・勉強会のどれが最適か整理し、期間・稼働イメージ・進め方をご提案します。",
				en: "We align on the best format (dev, advisory, or workshop), timeline, and concrete goals.",
			},
		},
		{
			step: "03",
			title: { ja: "小さく始めて着実に前進", en: "Start Small & Iterate" },
			description: {
				ja: "透明性の高いコミュニケーションと小さなアウトプットの積み上げで、確実に成果へつなげます。",
				en: "Deliver iteratively with transparent communication and measurable progress from week one.",
			},
		},
	] as readonly EngagementStep[],
} as const;
