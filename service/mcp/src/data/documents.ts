import enCommitDoc from "../../../../docs/en/code/commit.md" with {
	type: "text",
};
import enIssueDoc from "../../../../docs/en/code/issue.md" with {
	type: "text",
};
import enPullRequestDoc from "../../../../docs/en/code/pull-request.md" with {
	type: "text",
};
import enReviewDoc from "../../../../docs/en/code/review.md" with {
	type: "text",
};
import enCiCdDoc from "../../../../docs/en/playbook/ci-cd-and-security.md" with {
	type: "text",
};
import enDirectoryStructureDoc from "../../../../docs/en/playbook/directory-structure.md" with {
	type: "text",
};
import enQualityTestingDoc from "../../../../docs/en/playbook/quality-and-testing.md" with {
	type: "text",
};
import enWorkflowDoc from "../../../../docs/en/playbook/workflow.md" with {
	type: "text",
};
import enDocumentationDoc from "../../../../docs/en/rules/documentation.md" with {
	type: "text",
};
import enImplementationDoc from "../../../../docs/en/rules/implementation.md" with {
	type: "text",
};
import jaCommitDoc from "../../../../docs/ja/code/commit.md" with {
	type: "text",
};
import jaIssueDoc from "../../../../docs/ja/code/issue.md" with {
	type: "text",
};
import jaPullRequestDoc from "../../../../docs/ja/code/pull-request.md" with {
	type: "text",
};
import jaReviewDoc from "../../../../docs/ja/code/review.md" with {
	type: "text",
};
import jaCiCdDoc from "../../../../docs/ja/playbook/ci-cd-and-security.md" with {
	type: "text",
};
import jaDirectoryStructureDoc from "../../../../docs/ja/playbook/directory-structure.md" with {
	type: "text",
};
import jaQualityTestingDoc from "../../../../docs/ja/playbook/quality-and-testing.md" with {
	type: "text",
};
import jaWorkflowDoc from "../../../../docs/ja/playbook/workflow.md" with {
	type: "text",
};
import jaDocumentationDoc from "../../../../docs/ja/rules/documentation.md" with {
	type: "text",
};
import jaImplementationDoc from "../../../../docs/ja/rules/implementation.md" with {
	type: "text",
};
import firebaseSetupDoc from "../../../../installation/firebase.md" with {
	type: "text",
};
import neovimSetupDoc from "../../../../installation/neovim.md" with {
	type: "text",
};
import nvmSetupDoc from "../../../../installation/nvm.md" with { type: "text" };
import macSetupDoc from "../../../../setup/README.md" with { type: "text" };
import serverInstructionsDoc from "../persona/instructions.md" with {
	type: "text",
};
import personaDoc from "../persona/persona.md" with { type: "text" };
import installScriptTemplate from "../scripts/install.sh" with { type: "text" };
import sessionStartScriptTemplate from "../scripts/session-start.sh" with {
	type: "text",
};
import {
	getBlueprintUri,
	PROJECT_BLUEPRINTS,
	renderProjectBlueprintMarkdown,
} from "./blueprints";

export type SupportedLang = "ja" | "en";
export type GuidelineCategory = "playbook" | "rules" | "code";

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
	whenToUse: Record<SupportedLang, string>;
	title: Record<SupportedLang, string>;
	description: Record<SupportedLang, string>;
	sourcePath: Record<SupportedLang, string>;
}

export interface SetupGuideMetadata {
	topic: SetupTopic;
	title: string;
	description: string;
	sourcePath: string;
	uri: string;
}

export interface RuleSearchHit {
	kind: "guideline" | "blueprint" | "setup";
	topic: string;
	category: string;
	title: string;
	uri: string;
	whenToUse?: string;
	snippet: string;
}

function normalizeTextAsset(asset: unknown): string {
	if (typeof asset === "string") {
		return asset;
	}
	if (
		asset &&
		typeof asset === "object" &&
		"default" in asset &&
		typeof (asset as { default?: unknown }).default === "string"
	) {
		return (asset as { default: string }).default;
	}
	return String(asset);
}

export const PERSONA_CONTENT = normalizeTextAsset(personaDoc);
export const SERVER_INSTRUCTIONS = normalizeTextAsset(serverInstructionsDoc);
const RAW_INSTALL_SCRIPT = normalizeTextAsset(installScriptTemplate);
const RAW_SESSION_START_SCRIPT = normalizeTextAsset(sessionStartScriptTemplate);

const GUIDELINE_CONTENTS: Record<
	SupportedLang,
	Record<GuidelineTopic, string>
> = {
	ja: {
		workflow: normalizeTextAsset(jaWorkflowDoc),
		"directory-structure": normalizeTextAsset(jaDirectoryStructureDoc),
		"quality-and-testing": normalizeTextAsset(jaQualityTestingDoc),
		"ci-cd-and-security": normalizeTextAsset(jaCiCdDoc),
		implementation: normalizeTextAsset(jaImplementationDoc),
		documentation: normalizeTextAsset(jaDocumentationDoc),
		commit: normalizeTextAsset(jaCommitDoc),
		issue: normalizeTextAsset(jaIssueDoc),
		"pull-request": normalizeTextAsset(jaPullRequestDoc),
		review: normalizeTextAsset(jaReviewDoc),
	},
	en: {
		workflow: normalizeTextAsset(enWorkflowDoc),
		"directory-structure": normalizeTextAsset(enDirectoryStructureDoc),
		"quality-and-testing": normalizeTextAsset(enQualityTestingDoc),
		"ci-cd-and-security": normalizeTextAsset(enCiCdDoc),
		implementation: normalizeTextAsset(enImplementationDoc),
		documentation: normalizeTextAsset(enDocumentationDoc),
		commit: normalizeTextAsset(enCommitDoc),
		issue: normalizeTextAsset(enIssueDoc),
		"pull-request": normalizeTextAsset(enPullRequestDoc),
		review: normalizeTextAsset(enReviewDoc),
	},
};

export const GUIDELINE_LIST: readonly GuidelineMetadata[] = [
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
		sourcePath: {
			ja: "docs/ja/playbook/workflow.md",
			en: "docs/en/playbook/workflow.md",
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
			ja: "Monorepo・Next.js SaaS・Workers/MCP・Rust CLI/Workspace の標準ディレクトリ構成、依存方向 DAG、doc/ 設計と図表正本ルール。",
			en: "Canonical directory layouts for Monorepos, Next.js SaaS, Workers/MCP, and Rust CLIs/Workspaces, DAG boundaries, and doc/ structure.",
		},
		sourcePath: {
			ja: "docs/ja/playbook/directory-structure.md",
			en: "docs/en/playbook/directory-structure.md",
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
		sourcePath: {
			ja: "docs/ja/playbook/quality-and-testing.md",
			en: "docs/en/playbook/quality-and-testing.md",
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
		sourcePath: {
			ja: "docs/ja/playbook/ci-cd-and-security.md",
			en: "docs/en/playbook/ci-cd-and-security.md",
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
			ja: "責務分離・レイヤー設計・命名規則（Util禁止）・TypeScript/Workers標準・閉じたバリデーションとテスト方針。",
			en: "Layering, naming (ban Util/Utils), strict TypeScript/Workers defaults, closed validation, and testing standards.",
		},
		sourcePath: {
			ja: "docs/ja/rules/implementation.md",
			en: "docs/en/rules/implementation.md",
		},
	},
	{
		topic: "documentation",
		category: "rules",
		tags: ["docs", "readme", "adr", "design-doc", "markdown", "drawio"],
		whenToUse: {
			ja: "README・設計書・ADR・手順書などのドキュメント作成・更新時",
			en: "When writing or updating READMEs, design docs, ADRs, or runbooks",
		},
		title: {
			ja: "ドキュメントの書き方",
			en: "Documentation Guidelines",
		},
		description: {
			ja: "結論ファースト・一次ソース明記・.drawio.svg 図表正本・README/設計書/ADRテンプレートとMarkdown記法ルール。",
			en: "Conclusion-first principles, primary-source citations, .drawio.svg diagrams, and README/design-doc/ADR templates.",
		},
		sourcePath: {
			ja: "docs/ja/rules/documentation.md",
			en: "docs/en/rules/documentation.md",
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
			en: "Guidelines for Git commit message formatting (type/summary/body) and commit granularity.",
		},
		sourcePath: {
			ja: "docs/ja/code/commit.md",
			en: "docs/en/code/commit.md",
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
			en: "Guidelines for Issue granularity, Definition of Done, and bug/feature templates.",
		},
		sourcePath: {
			ja: "docs/ja/code/issue.md",
			en: "docs/en/code/issue.md",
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
			en: "Guidelines for PR granularity, title/body structure, primary sources, test evidence, and self-review.",
		},
		sourcePath: {
			ja: "docs/ja/code/pull-request.md",
			en: "docs/en/code/pull-request.md",
		},
	},
	{
		topic: "review",
		category: "code",
		tags: ["review", "checklist", "must", "want", "nits", "quality"],
		whenToUse: {
			ja: "コードレビューやセルフレビュー・独立 AI 差分レビューの実施時",
			en: "When conducting code reviews, self-reviews, or independent AI diff reviews",
		},
		title: {
			ja: "コードレビュー観点",
			en: "Code Review Perspectives",
		},
		description: {
			ja: "レビューコメントプレフィックス（must/want/nits/Q）と8項目のコードチェック観点。",
			en: "Review comment prefixes (must/want/nits/Q) and the 8-point code review checklist.",
		},
		sourcePath: {
			ja: "docs/ja/code/review.md",
			en: "docs/en/code/review.md",
		},
	},
] as const;

const SETUP_CONTENTS: Record<SetupTopic, string> = {
	mac: normalizeTextAsset(macSetupDoc),
	neovim: normalizeTextAsset(neovimSetupDoc),
	nvm: normalizeTextAsset(nvmSetupDoc),
	firebase: normalizeTextAsset(firebaseSetupDoc),
};

export const SETUP_GUIDE_LIST: readonly SetupGuideMetadata[] = [
	{
		topic: "mac",
		title: "Mac Environment Setup",
		description:
			"Homebrew packages (Lazygit, Neovim, Colima, Docker, Hack Nerd Font), Go, Rust, and nvm setup memo.",
		sourcePath: "setup/README.md",
		uri: "kyosuke://setup/mac",
	},
	{
		topic: "neovim",
		title: "Neovim Installation",
		description: "Neovim setup notes using Lazy package manager and LuaRocks.",
		sourcePath: "installation/neovim.md",
		uri: "kyosuke://setup/neovim",
	},
	{
		topic: "nvm",
		title: "nvm Installation & Commands",
		description:
			"Node Version Manager installation, aliases, .nvmrc pinning, and zsh auto-switching.",
		sourcePath: "installation/nvm.md",
		uri: "kyosuke://setup/nvm",
	},
	{
		topic: "firebase",
		title: "Firebase CLI Setup",
		description:
			"Standalone firebase-tools installation, login, and project initialization.",
		sourcePath: "installation/firebase.md",
		uri: "kyosuke://setup/firebase",
	},
] as const;

export function getGuidelineContent(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
): string {
	return GUIDELINE_CONTENTS[lang][topic];
}

export function getGuidelineUri(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
): string {
	return `kyosuke://guidelines/${lang}/${topic}`;
}

export function getPlaybookContent(
	section: PlaybookTopic | "all" = "all",
	lang: SupportedLang = "ja",
): string {
	if (section !== "all") {
		return getGuidelineContent(section, lang);
	}
	return PLAYBOOK_TOPICS.map((topic) => getGuidelineContent(topic, lang)).join(
		"\n\n---\n\n",
	);
}

export function getSetupGuideContent(topic: SetupTopic): string {
	return SETUP_CONTENTS[topic];
}

function extractMatchingSnippet(content: string, query: string): string {
	const lowerContent = content.toLowerCase();
	const lowerQuery = query.toLowerCase();
	const idx = lowerContent.indexOf(lowerQuery);
	if (idx < 0) {
		return content.slice(0, 180).replace(/\s+/g, " ").trim();
	}
	const start = Math.max(0, idx - 60);
	const end = Math.min(content.length, idx + query.length + 120);
	const prefix = start > 0 ? "..." : "";
	const suffix = end < content.length ? "..." : "";
	return `${prefix}${content.slice(start, end).replace(/\s+/g, " ").trim()}${suffix}`;
}

export function searchRules(
	query: string,
	options?: {
		lang?: SupportedLang;
		category?: GuidelineCategory | "blueprint" | "setup" | "all";
	},
): RuleSearchHit[] {
	const lang = options?.lang ?? "ja";
	const category = options?.category ?? "all";
	const normalized = query.trim().toLowerCase();
	const hits: RuleSearchHit[] = [];

	if (
		category === "all" ||
		category === "playbook" ||
		category === "code" ||
		category === "rules"
	) {
		for (const item of GUIDELINE_LIST) {
			if (category !== "all" && item.category !== category) {
				continue;
			}
			const content = getGuidelineContent(item.topic, lang);
			const haystack = [
				item.topic,
				item.category,
				item.tags.join(" "),
				item.title[lang],
				item.description[lang],
				item.whenToUse[lang],
				content,
			]
				.join("\n")
				.toLowerCase();

			if (!normalized || haystack.includes(normalized)) {
				hits.push({
					kind: "guideline",
					topic: item.topic,
					category: item.category,
					title: item.title[lang],
					uri: getGuidelineUri(item.topic, lang),
					whenToUse: item.whenToUse[lang],
					snippet: normalized
						? extractMatchingSnippet(content, normalized)
						: item.description[lang],
				});
			}
		}
	}

	if (category === "all" || category === "blueprint") {
		for (const bp of PROJECT_BLUEPRINTS) {
			const content = renderProjectBlueprintMarkdown(bp.type, lang);
			const haystack = [
				"blueprint",
				bp.type,
				bp.title[lang],
				bp.summary[lang],
				bp.whenToUse[lang],
				bp.toolchain.join(" "),
				content,
			]
				.join("\n")
				.toLowerCase();

			if (!normalized || haystack.includes(normalized)) {
				hits.push({
					kind: "blueprint",
					topic: bp.type,
					category: "blueprint",
					title: bp.title[lang],
					uri: getBlueprintUri(bp.type, lang),
					whenToUse: bp.whenToUse[lang],
					snippet: normalized
						? extractMatchingSnippet(content, normalized)
						: bp.summary[lang],
				});
			}
		}
	}

	if (category === "all" || category === "setup") {
		for (const item of SETUP_GUIDE_LIST) {
			const content = getSetupGuideContent(item.topic);
			const haystack = [item.topic, item.title, item.description, content]
				.join("\n")
				.toLowerCase();

			if (!normalized || haystack.includes(normalized)) {
				hits.push({
					kind: "setup",
					topic: item.topic,
					category: "setup",
					title: item.title,
					uri: item.uri,
					snippet: normalized
						? extractMatchingSnippet(content, normalized)
						: item.description,
				});
			}
		}
	}

	return hits;
}

/**
 * Compact, high-signal session context bundle injected via SessionStart hooks
 * (Antigravity, Claude Code, Codex CLI).
 */
export function buildSessionBundle(lang: SupportedLang = "ja"): string {
	const rulesRows = GUIDELINE_LIST.map(
		(g) =>
			`- \`${g.topic}\` [${g.category}] (${g.title[lang]}): ${g.whenToUse[lang]} → \`get_guideline(topic: "${g.topic}", lang: "${lang}")\``,
	).join("\n");

	const blueprintRows = PROJECT_BLUEPRINTS.map(
		(bp) =>
			`- \`${bp.type}\`: ${bp.whenToUse[lang]} → \`get_project_blueprint(projectType: "${bp.type}", lang: "${lang}")\``,
	).join("\n");

	if (lang === "en") {
		return [
			PERSONA_CONTENT.trim(),
			"",
			"## kyosuke Standard Workflow & Directory Blueprints (SessionStart Injection)",
			"- Always apply kyosuke's 7-step cycle: Worktree/branch isolation → Requirements/DoD/Auth matrix → Layer DAG design → Minimal slice + sync tests/specs → Fast local gates (fmt/lint/tsc/unit/architecture/targeted mutation) → Draft PR with evidence → Independent AI diff review (1–3 rounds) → Green CI → Ready → Squash Merge.",
			"- Never edit `main` directly, never name modules `Util`/`Utils`, keep `AGENTS.md` as a thin pointer to `doc/`, use closed schemas (`strictObject`/`strictTuple`), and enforce architecture boundaries & zero cycles via automated tests.",
			"- Before creating a new repository or structuring directories, call `get_project_blueprint`:",
			blueprintRows,
			'- For full workflow, testing, or CI/CD standards, call `get_development_playbook(section: "all" | "workflow" | "directory-structure" | "quality-and-testing" | "ci-cd-and-security", lang: "en")` or `get_guideline`:',
			rulesRows,
		].join("\n");
	}

	return [
		PERSONA_CONTENT.trim(),
		"",
		"## kyosuke 標準の開発進め方・ディレクトリ構成（SessionStart Hook 自動注入）",
		"- 標準 7 ステップを常に適用する: 作業隔離（branch/worktree）→ 要件・受け入れ条件・権限マトリクス整理 → 層境界 DAG 設計 → 最小単位実装＋テスト/仕様同時更新 → ローカル検証（fmt/lint/tsc/unit/アーキテクチャテスト/標的ミューテーション）→ 証跡付き Draft PR → 独立 AI 差分レビュー（最大 3 回）→ 最終 SHA の CI Green → Ready → Squash Merge。",
		"- `AGENTS.md` は薄い入口に徹して正本を `doc/` へ集約し、`Util`/`Utils` 命名禁止・閉じた入力検証（`strictObject`/`strictTuple`）・依存境界/循環ゼロ自動テスト・Actions 40桁 SHA 固定・開発環境の本番隔離を徹底する。",
		"- 新規リポジトリ立ち上げやディレクトリ構成設計時は、必ず最初に `get_project_blueprint` を呼び出して標準構成を取得する:",
		blueprintRows,
		"- 作業フェーズに応じて `get_development_playbook` / `get_guideline` / `search_rules` を必ず参照する:",
		rulesRows,
	].join("\n");
}

export function renderSessionStartScript(mcpUrl: string): string {
	const normalizedUrl = mcpUrl.replace(/\/+$/, "");
	return RAW_SESSION_START_SCRIPT.replaceAll("__MCP_URL__", normalizedUrl);
}

export function renderInstallScript(mcpUrl: string): string {
	const normalizedUrl = mcpUrl.replace(/\/+$/, "");
	const embeddedSessionScript =
		renderSessionStartScript(normalizedUrl).trimEnd();
	return RAW_INSTALL_SCRIPT.replaceAll("__MCP_URL__", normalizedUrl).replace(
		"__SESSION_START_SCRIPT__",
		embeddedSessionScript,
	);
}
