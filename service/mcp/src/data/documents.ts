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

export type SupportedLang = "ja" | "en";
export type GuidelineCategory = "code" | "rules";
export type GuidelineTopic =
	| "commit"
	| "issue"
	| "pull-request"
	| "review"
	| "implementation"
	| "documentation";
export type SetupTopic = "mac" | "neovim" | "nvm" | "firebase";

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
	kind: "guideline" | "setup";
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
		commit: normalizeTextAsset(jaCommitDoc),
		issue: normalizeTextAsset(jaIssueDoc),
		"pull-request": normalizeTextAsset(jaPullRequestDoc),
		review: normalizeTextAsset(jaReviewDoc),
		implementation: normalizeTextAsset(jaImplementationDoc),
		documentation: normalizeTextAsset(jaDocumentationDoc),
	},
	en: {
		commit: normalizeTextAsset(enCommitDoc),
		issue: normalizeTextAsset(enIssueDoc),
		"pull-request": normalizeTextAsset(enPullRequestDoc),
		review: normalizeTextAsset(enReviewDoc),
		implementation: normalizeTextAsset(enImplementationDoc),
		documentation: normalizeTextAsset(enDocumentationDoc),
	},
};

export const GUIDELINE_LIST: readonly GuidelineMetadata[] = [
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
			ja: "コードレビューやセルフレビューの実施時",
			en: "When conducting code reviews or self-reviews",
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
			ja: "機能設計・ディレクトリ構成・コード実装・リファクタリング時",
			en: "When designing architecture, writing code, or refactoring modules",
		},
		title: {
			ja: "実装方式・実装ルール",
			en: "Implementation Patterns & Rules",
		},
		description: {
			ja: "責務分離・レイヤー設計・命名規則・TypeScript/Workers標準・バリデーションとテスト方針。",
			en: "Layering, naming, strict TypeScript/Workers defaults, validation, and testing standards.",
		},
		sourcePath: {
			ja: "docs/ja/rules/implementation.md",
			en: "docs/en/rules/implementation.md",
		},
	},
	{
		topic: "documentation",
		category: "rules",
		tags: ["docs", "readme", "adr", "design-doc", "markdown"],
		whenToUse: {
			ja: "README・設計書・ADR・手順書などのドキュメント作成・更新時",
			en: "When writing or updating READMEs, design docs, ADRs, or runbooks",
		},
		title: {
			ja: "ドキュメントの書き方",
			en: "Documentation Guidelines",
		},
		description: {
			ja: "結論ファースト・一次ソース明記・README/設計書/ADRテンプレートとMarkdown記法ルール。",
			en: "Conclusion-first principles, primary-source citations, and README/design-doc/ADR templates.",
		},
		sourcePath: {
			ja: "docs/ja/rules/documentation.md",
			en: "docs/en/rules/documentation.md",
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
		category?: GuidelineCategory | "setup" | "all";
	},
): RuleSearchHit[] {
	const lang = options?.lang ?? "ja";
	const category = options?.category ?? "all";
	const normalized = query.trim().toLowerCase();
	const hits: RuleSearchHit[] = [];

	if (category === "all" || category === "code" || category === "rules") {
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
			`- \`${g.topic}\` (${g.title[lang]}): ${g.whenToUse[lang]} → MCP tool \`get_guideline(topic: "${g.topic}", lang: "${lang}")\``,
	).join("\n");

	return [
		PERSONA_CONTENT.trim(),
		"",
		"## MCP 自動参照ルール（SessionStart Hook 注入）",
		"作業フェーズに応じて `kyosuke` MCP サーバーのツール（`get_guideline` / `search_rules` / `get_setup_guide`）を必ず参照してください:",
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
