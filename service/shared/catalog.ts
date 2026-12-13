import type { LocalizedText, SupportedLang } from "./lang";

export const GUIDELINE_CATEGORIES = ["playbook", "rules", "code"] as const;
export type GuidelineCategory = (typeof GUIDELINE_CATEGORIES)[number];

export const PLAYBOOK_TOPICS = [
	"workflow",
	"directory-structure",
	"quality-and-testing",
	"ci-cd-and-security",
] as const;
export type PlaybookTopic = (typeof PLAYBOOK_TOPICS)[number];

export const GUIDELINE_TOPICS = [
	...PLAYBOOK_TOPICS,
	"implementation",
	"documentation",
	"commit",
	"issue",
	"pull-request",
	"review",
] as const;
export type GuidelineTopic = (typeof GUIDELINE_TOPICS)[number];

export const SETUP_TOPICS = ["mac", "neovim", "nvm", "firebase"] as const;
export type SetupTopic = (typeof SETUP_TOPICS)[number];

export interface GuidelineMetadata {
	topic: GuidelineTopic;
	category: GuidelineCategory;
	tags: readonly string[];
	whenToUse: LocalizedText;
	title: LocalizedText;
	description: LocalizedText;
	specKey: Record<SupportedLang, string>;
	sourcePath: Record<SupportedLang, string>;
}

export interface SetupGuideMetadata {
	topic: SetupTopic;
	title: string;
	description: LocalizedText;
	specKey: string;
	sourcePath: string;
	uri: string;
}

export function isGuidelineCategory(
	value: string | undefined,
): value is GuidelineCategory {
	return (
		value !== undefined &&
		(GUIDELINE_CATEGORIES as readonly string[]).includes(value)
	);
}

export function getPlaybookUri(lang: SupportedLang = "ja"): string {
	return `kyosuke://playbook/${lang}`;
}

export function getGuidelineUri(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
): string {
	return `kyosuke://guidelines/${lang}/${topic}`;
}

export function getSetupUri(topic: SetupTopic): string {
	return `kyosuke://setup/${topic}`;
}

export const GUIDELINE_CATALOG: readonly GuidelineMetadata[] = [
	{
		topic: "workflow",
		category: "playbook",
		tags: [
			"playbook",
			"workflow",
			"ai",
			"worktree",
			"draft-pr",
			"stacked-pr",
			"agents-md",
			"ssot",
		],
		whenToUse: {
			ja: "タスク着手・設計・実装・Draft PR・独立 AI レビュー・Stacked PR 分割の進め方を確認するとき",
			en: "When planning or executing any engineering task from worktree setup through Draft PR, independent AI review, and Squash Merge",
		},
		title: {
			ja: "開発の進め方・AI 協働ワークフロー",
			en: "Development Workflow & AI Collaboration",
		},
		description: {
			ja: "SSoT・機械強制・7ステップ開発サイクル・独立 AI 差分レビュー（1〜3回）・Stacked PRs・AGENTS.md 標準テンプレート。",
			en: "SSoT, mechanical enforcement, 7-step dev cycle, independent AI diff review loop (1–3 rounds), Stacked PRs, and AGENTS.md template.",
		},
		specKey: {
			ja: "PB-WORKFLOW-JA",
			en: "PB-WORKFLOW-EN",
		},
		sourcePath: {
			ja: "docs/ja/playbook/workflow.jiku",
			en: "docs/en/playbook/workflow.jiku",
		},
	},
	{
		topic: "directory-structure",
		category: "playbook",
		tags: [
			"playbook",
			"directory",
			"architecture",
			"monorepo",
			"layers",
			"dag",
			"nextjs",
			"hono",
			"rust",
			"doc",
			"jiku",
		],
		whenToUse: {
			ja: "新規プロジェクト立ち上げ・ディレクトリ構成設計・機能追加時の配置先や層境界を決めるとき",
			en: "When bootstrapping a repository, designing directory layout, or deciding module placement and layer boundaries",
		},
		title: {
			ja: "標準ディレクトリ構成・レイヤー設計",
			en: "Standard Directory Structure & Layer Architecture",
		},
		description: {
			ja: "Monorepo・Next.js SaaS・Workers/MCP・Rust CLI/Workspace の標準ディレクトリ構成、依存方向 DAG、Jiku（.jiku）標準の doc/ 設計と図表正本ルール。",
			en: "Canonical directory layouts for Monorepos, Next.js SaaS, Workers/MCP, and Rust CLIs/Workspaces, DAG boundaries, and Jiku (.jiku) doc/ structure.",
		},
		specKey: {
			ja: "PB-STRUCTURE-JA",
			en: "PB-STRUCTURE-EN",
		},
		sourcePath: {
			ja: "docs/ja/playbook/directory-structure.jiku",
			en: "docs/en/playbook/directory-structure.jiku",
		},
	},
	{
		topic: "quality-and-testing",
		category: "playbook",
		tags: [
			"playbook",
			"testing",
			"mutation",
			"architecture-test",
			"authz",
			"cls",
			"coverage",
			"valibot",
			"biome",
		],
		whenToUse: {
			ja: "テスト設計・権限マトリクス・アーキテクチャ自動テスト・標的ミューテーション・UI CLS/性能検証を行うとき",
			en: "When designing tests, authorization matrices, architecture guard tests, targeted mutation tests, or UI/CLS checks",
		},
		title: {
			ja: "品質保証・テスト・機械強制ルール",
			en: "Quality Assurance, Testing & Mechanical Enforcement",
		},
		description: {
			ja: "依存境界・循環ゼロ自動テスト、権限マトリクス 4 ケース、標的ミューテーション、CLS/a11y 検証、カバレッジ負債台帳管理。",
			en: "Architecture & cycle guards, 4-case authz matrix, targeted mutation testing, CLS/a11y verification, and coverage debt ledgers.",
		},
		specKey: {
			ja: "PB-QUALITY-JA",
			en: "PB-QUALITY-EN",
		},
		sourcePath: {
			ja: "docs/ja/playbook/quality-and-testing.jiku",
			en: "docs/en/playbook/quality-and-testing.jiku",
		},
	},
	{
		topic: "ci-cd-and-security",
		category: "playbook",
		tags: [
			"playbook",
			"ci",
			"cd",
			"security",
			"github-actions",
			"sha-pinning",
			"release",
			"migration",
			"iac",
			"isolation",
		],
		whenToUse: {
			ja: "GitHub Actions・CI/CD・リリースゲート・DB マイグレーション・IaC・開発環境隔離・セキュリティ設計を行うとき",
			en: "When configuring GitHub Actions, CI/CD, release gates, forward-only DB migrations, IaC, or dev/prod isolation",
		},
		title: {
			ja: "CI/CD・インフラ・セキュリティ運用",
			en: "CI/CD, Infrastructure & Security Operations",
		},
		description: {
			ja: "開発環境の本番隔離、40桁 SHA 固定 Actions、Build/Deploy 権限分離、2重リリースゲート、forward-only 移行、二重防御。",
			en: "Fail-safe local isolation, 40-char SHA-pinned Actions, Build/Deploy separation, double release gates, forward-only migrations.",
		},
		specKey: {
			ja: "PB-CICD-JA",
			en: "PB-CICD-EN",
		},
		sourcePath: {
			ja: "docs/ja/playbook/ci-cd-and-security.jiku",
			en: "docs/en/playbook/ci-cd-and-security.jiku",
		},
	},
	{
		topic: "implementation",
		category: "rules",
		tags: [
			"architecture",
			"implementation",
			"typescript",
			"workers",
			"testing",
			"mutation",
			"ssot",
			"biome",
		],
		whenToUse: {
			ja: "コード実装・命名規則・TypeScript/Workers 標準・エラーハンドリングやリファクタリング時",
			en: "When writing code, enforcing naming conventions, strict TypeScript/Workers defaults, or refactoring modules",
		},
		title: {
			ja: "実装方式・実装ルール",
			en: "Implementation Patterns & Rules",
		},
		description: {
			ja: "責務分離・SSoT・単方向レイヤー設計・デッドコード排除・命名規則（Util禁止）・TypeScript/Workers標準・多層テスト方針。",
			en: "SRP, SSoT, unidirectional layering, zero dead code, naming (ban Util/Utils), strict TypeScript/Workers defaults, and multi-layer testing.",
		},
		specKey: {
			ja: "RULE-IMPL-JA",
			en: "RULE-IMPL-EN",
		},
		sourcePath: {
			ja: "docs/ja/rules/implementation.jiku",
			en: "docs/en/rules/implementation.jiku",
		},
	},
	{
		topic: "documentation",
		category: "rules",
		tags: [
			"docs",
			"readme",
			"adr",
			"design-doc",
			"jiku",
			"markdown",
			"drawio",
			"diagram",
			"table",
			"concise",
		],
		whenToUse: {
			ja: "README・設計書・ADR・手順書などのドキュメント作成・更新時",
			en: "When writing or updating READMEs, design docs, ADRs, or runbooks",
		},
		title: {
			ja: "ドキュメントの書き方",
			en: "Documentation Guidelines",
		},
		description: {
			ja: "図・表優先と現行文書からの経緯分離（ADR/PR 隔離）、結論ファースト・一次ソース明記・Markdown/Jiku（.jiku）使い分けテンプレートと簡潔化ルール。",
			en: "Visual-first (diagrams/tables) conciseness, strict history separation (to ADRs/PRs), conclusion-first citations, and Markdown vs Jiku (.jiku) templates.",
		},
		specKey: {
			ja: "RULE-DOC-JA",
			en: "RULE-DOC-EN",
		},
		sourcePath: {
			ja: "docs/ja/rules/documentation.jiku",
			en: "docs/en/rules/documentation.jiku",
		},
	},
	{
		topic: "commit",
		category: "code",
		tags: ["git", "commit", "granularity", "prefix"],
		whenToUse: {
			ja: "git commit のメッセージ作成やコミット粒度の判断時",
			en: "When drafting git commit messages or splitting commits",
		},
		title: {
			ja: "コミット規約",
			en: "Commit Conventions",
		},
		description: {
			ja: "Gitのコミットメッセージ形式（type/summary/body）と最小粒度のガイドライン。",
			en: "Guidelines for Git commit message formatting (type/summary/body) and atomic commit granularity.",
		},
		specKey: {
			ja: "CODE-COMMIT-JA",
			en: "CODE-COMMIT-EN",
		},
		sourcePath: {
			ja: "docs/ja/code/commit.jiku",
			en: "docs/en/code/commit.jiku",
		},
	},
	{
		topic: "issue",
		category: "code",
		tags: ["github", "issue", "dod", "template"],
		whenToUse: {
			ja: "GitHub Issue の起票やバグ報告・タスク整理時",
			en: "When creating GitHub Issues, bug reports, or scoped tasks",
		},
		title: {
			ja: "Issue作成方針",
			en: "Issue Creation Policy",
		},
		description: {
			ja: "Issueの粒度・完了条件（DoD）・バグ報告および機能追加テンプレート。",
			en: "Guidelines for single-goal Issues, explicit Definition of Done, and bug/feature templates.",
		},
		specKey: {
			ja: "CODE-ISSUE-JA",
			en: "CODE-ISSUE-EN",
		},
		sourcePath: {
			ja: "docs/ja/code/issue.jiku",
			en: "docs/en/code/issue.jiku",
		},
	},
	{
		topic: "pull-request",
		category: "code",
		tags: ["github", "pr", "pull-request", "evidence", "primary-source"],
		whenToUse: {
			ja: "Pull Request の構成・説明文・一次ソース・エビデンス記載時",
			en: "When structuring Pull Requests, primary-source links, and test evidence",
		},
		title: {
			ja: "Pull Request作成方針",
			en: "Pull Request Creation Policy",
		},
		description: {
			ja: "PRの粒度・タイトル/本文構成・一次ソース提示・テストエビデンス・セルフレビュー方針。",
			en: "Guidelines for PR sizing, title/body structure, primary-source links, test evidence, and self-review.",
		},
		specKey: {
			ja: "CODE-PR-JA",
			en: "CODE-PR-EN",
		},
		sourcePath: {
			ja: "docs/ja/code/pull-request.jiku",
			en: "docs/en/code/pull-request.jiku",
		},
	},
	{
		topic: "review",
		category: "code",
		tags: [
			"review",
			"checklist",
			"must",
			"want",
			"nits",
			"quality",
			"ssot",
			"mutation",
			"docs",
		],
		whenToUse: {
			ja: "コードレビューやセルフレビュー・独立 AI 差分レビューの実施時",
			en: "When conducting code reviews, self-reviews, or independent AI diff reviews",
		},
		title: {
			ja: "コードレビュー観点",
			en: "Code Review Perspectives",
		},
		description: {
			ja: "レビューコメントプレフィックス（must/want/nits/Q）、9項目のコード品質チェックリスト、ドキュメント差分の簡潔性・経緯分離チェック。",
			en: "Review comment prefixes (must/want/nits/Q), 9-point code review checklist, and documentation diff conciseness/history-separation checks.",
		},
		specKey: {
			ja: "CODE-REVIEW-JA",
			en: "CODE-REVIEW-EN",
		},
		sourcePath: {
			ja: "docs/ja/code/review.jiku",
			en: "docs/en/code/review.jiku",
		},
	},
] as const;

export const SETUP_CATALOG: readonly SetupGuideMetadata[] = [
	{
		topic: "mac",
		title: "Mac Environment Setup",
		description: {
			ja: "Homebrew パッケージ（Lazygit, Neovim, Colima, Docker）・Go・Rust・nvm 構築メモ。",
			en: "Homebrew packages (Lazygit, Neovim, Colima, Docker, Hack Nerd Font), Go, Rust, and nvm setup memo.",
		},
		specKey: "SETUP-MAC",
		sourcePath: "setup/mac.jiku",
		uri: getSetupUri("mac"),
	},
	{
		topic: "neovim",
		title: "Neovim",
		description: {
			ja: "Lazy パッケージマネージャーと LuaRocks の導入メモ。",
			en: "Neovim setup notes using Lazy package manager and LuaRocks.",
		},
		specKey: "SETUP-NEOVIM",
		sourcePath: "installation/neovim.jiku",
		uri: getSetupUri("neovim"),
	},
	{
		topic: "nvm",
		title: "nvm",
		description: {
			ja: "Node バージョン管理・エイリアス・.nvmrc 自動切り替えコマンド集。",
			en: "Node Version Manager installation, aliases, .nvmrc pinning, and zsh auto-switching.",
		},
		specKey: "SETUP-NVM",
		sourcePath: "installation/nvm.jiku",
		uri: getSetupUri("nvm"),
	},
	{
		topic: "firebase",
		title: "Firebase CLI",
		description: {
			ja: "スタンドアロン版 firebase-tools のインストールと初期化手順。",
			en: "Standalone firebase-tools installation, login, and project initialization.",
		},
		specKey: "SETUP-FIREBASE",
		sourcePath: "installation/firebase.jiku",
		uri: getSetupUri("firebase"),
	},
] as const;

export function getGuidelinesByCategory(
	category: GuidelineCategory,
): readonly GuidelineMetadata[] {
	return GUIDELINE_CATALOG.filter((item) => item.category === category);
}

export function findGuidelineMetadata(
	topic: string,
): GuidelineMetadata | undefined {
	return GUIDELINE_CATALOG.find((item) => item.topic === topic);
}

export function findSetupMetadata(
	topic: string,
): SetupGuideMetadata | undefined {
	return SETUP_CATALOG.find((item) => item.topic === topic);
}
