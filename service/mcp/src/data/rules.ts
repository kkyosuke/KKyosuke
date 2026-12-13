import {
	GUIDELINE_CATALOG,
	GUIDELINE_CATEGORIES,
	type GuidelineCategory,
	getGuidelineUri,
	isGuidelineCategory,
	SETUP_CATALOG,
} from "../../../shared/catalog";
import {
	getGuidelineContent,
	getSetupGuideContent,
} from "../../../shared/documents";
import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { PERSONA_CONTENT } from "./assets";
import {
	getBlueprintUri,
	PROJECT_BLUEPRINTS,
	renderProjectBlueprintMarkdown,
} from "./blueprints";

export const SEARCH_RULE_CATEGORIES = [
	"all",
	...GUIDELINE_CATEGORIES,
	"blueprint",
	"setup",
] as const;
export type SearchRuleCategory = (typeof SEARCH_RULE_CATEGORIES)[number];

export interface RuleSearchHit {
	kind: "guideline" | "blueprint" | "setup";
	topic: string;
	category: string;
	title: string;
	uri: string;
	whenToUse?: string;
	snippet: string;
}

const SNIPPET_FALLBACK_LENGTH = 180;
const SNIPPET_CONTEXT_BEFORE = 60;
const SNIPPET_CONTEXT_AFTER = 120;

export function extractMatchingSnippet(content: string, query: string): string {
	const normalizedContent = content.toLowerCase();
	const normalizedQuery = query.toLowerCase();
	const matchIndex = normalizedContent.indexOf(normalizedQuery);
	if (matchIndex < 0) {
		return content
			.slice(0, SNIPPET_FALLBACK_LENGTH)
			.replace(/\s+/g, " ")
			.trim();
	}

	const start = Math.max(0, matchIndex - SNIPPET_CONTEXT_BEFORE);
	const end = Math.min(
		content.length,
		matchIndex + query.length + SNIPPET_CONTEXT_AFTER,
	);
	const prefix = start > 0 ? "..." : "";
	const suffix = end < content.length ? "..." : "";
	const excerpt = content.slice(start, end).replace(/\s+/g, " ").trim();
	return `${prefix}${excerpt}${suffix}`;
}

function searchGuidelines(
	normalizedQuery: string,
	lang: SupportedLang,
	category: "all" | GuidelineCategory,
): RuleSearchHit[] {
	const hits: RuleSearchHit[] = [];

	for (const guideline of GUIDELINE_CATALOG) {
		if (category !== "all" && guideline.category !== category) {
			continue;
		}
		const content = getGuidelineContent(guideline.topic, lang);
		const haystack = [
			guideline.topic,
			guideline.specKey[lang],
			guideline.category,
			guideline.tags.join(" "),
			guideline.title[lang],
			guideline.description[lang],
			guideline.whenToUse[lang],
			content,
		]
			.join("\n")
			.toLowerCase();

		if (!normalizedQuery || haystack.includes(normalizedQuery)) {
			hits.push({
				kind: "guideline",
				topic: guideline.topic,
				category: guideline.category,
				title: guideline.title[lang],
				uri: getGuidelineUri(guideline.topic, lang),
				whenToUse: guideline.whenToUse[lang],
				snippet: normalizedQuery
					? extractMatchingSnippet(content, normalizedQuery)
					: guideline.description[lang],
			});
		}
	}

	return hits;
}

function searchBlueprints(
	normalizedQuery: string,
	lang: SupportedLang,
): RuleSearchHit[] {
	const hits: RuleSearchHit[] = [];

	for (const blueprint of PROJECT_BLUEPRINTS) {
		const content = renderProjectBlueprintMarkdown(blueprint.type, lang);
		const haystack = [
			"blueprint",
			blueprint.type,
			blueprint.title[lang],
			blueprint.summary[lang],
			blueprint.whenToUse[lang],
			blueprint.toolchain.join(" "),
			content,
		]
			.join("\n")
			.toLowerCase();

		if (!normalizedQuery || haystack.includes(normalizedQuery)) {
			hits.push({
				kind: "blueprint",
				topic: blueprint.type,
				category: "blueprint",
				title: blueprint.title[lang],
				uri: getBlueprintUri(blueprint.type, lang),
				whenToUse: blueprint.whenToUse[lang],
				snippet: normalizedQuery
					? extractMatchingSnippet(content, normalizedQuery)
					: blueprint.summary[lang],
			});
		}
	}

	return hits;
}

function searchSetupGuides(
	normalizedQuery: string,
	lang: SupportedLang,
): RuleSearchHit[] {
	const hits: RuleSearchHit[] = [];

	for (const setupGuide of SETUP_CATALOG) {
		const content = getSetupGuideContent(setupGuide.topic);
		const haystack = [
			setupGuide.topic,
			setupGuide.specKey,
			setupGuide.title,
			setupGuide.description.ja,
			setupGuide.description.en,
			content,
		]
			.join("\n")
			.toLowerCase();

		if (!normalizedQuery || haystack.includes(normalizedQuery)) {
			hits.push({
				kind: "setup",
				topic: setupGuide.topic,
				category: "setup",
				title: setupGuide.title,
				uri: setupGuide.uri,
				snippet: normalizedQuery
					? extractMatchingSnippet(content, normalizedQuery)
					: setupGuide.description[lang],
			});
		}
	}

	return hits;
}

export function searchRules(
	query: string,
	options?: {
		lang?: SupportedLang;
		category?: SearchRuleCategory;
	},
): RuleSearchHit[] {
	const lang = options?.lang ?? DEFAULT_LANG;
	const category = options?.category ?? "all";
	const normalizedQuery = query.trim().toLowerCase();
	const hits: RuleSearchHit[] = [];

	if (category === "all" || isGuidelineCategory(category)) {
		hits.push(...searchGuidelines(normalizedQuery, lang, category));
	}

	if (category === "all" || category === "blueprint") {
		hits.push(...searchBlueprints(normalizedQuery, lang));
	}

	if (category === "all" || category === "setup") {
		hits.push(...searchSetupGuides(normalizedQuery, lang));
	}

	return hits;
}

/**
 * Compact, high-signal session context bundle injected via SessionStart hooks
 * (Antigravity, Claude Code, Codex CLI).
 */
export function buildSessionBundle(lang: SupportedLang = DEFAULT_LANG): string {
	const rulesRows = GUIDELINE_CATALOG.map(
		(guideline) =>
			`- \`${guideline.topic}\` [${guideline.category}] (${guideline.title[lang]}): ${guideline.whenToUse[lang]} → \`get_guideline(topic: "${guideline.topic}", lang: "${lang}")\``,
	).join("\n");

	const blueprintRows = PROJECT_BLUEPRINTS.map(
		(blueprint) =>
			`- \`${blueprint.type}\`: ${blueprint.whenToUse[lang]} → \`get_project_blueprint(projectType: "${blueprint.type}", lang: "${lang}")\``,
	).join("\n");

	if (lang === "en") {
		return [
			PERSONA_CONTENT.trim(),
			"",
			"## kyosuke Standard Workflow & Directory Blueprints (SessionStart Injection)",
			"- Always apply kyosuke's 7-step cycle: Worktree/branch isolation → Requirements/DoD/Auth matrix → Layer DAG design → Minimal slice + sync tests/specs → Fast local gates (fmt/lint/tsc/unit/architecture/targeted mutation) → Draft PR with evidence → Independent AI diff review (1–3 rounds) → Green CI → Ready → Squash Merge.",
			"- Never edit `main` directly, never name modules `Util`/`Utils`, keep root `AGENTS.md`/`README.md` in Markdown as thin entrypoints and author structured `doc/` docs in Jiku (`.jiku` / `@jiku-lang/jiku`), use closed schemas (`strictObject`/`strictTuple`), and enforce architecture boundaries & zero cycles via automated tests.",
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
		"- ルートの `AGENTS.md` / `README.md` は Markdown の薄い入口に徹し、`doc/` 配下の正本は Jiku（`.jiku` / `@jiku-lang/jiku`）で構造化する。`Util`/`Utils` 命名禁止・閉じた入力検証（`strictObject`/`strictTuple`）・依存境界/循環ゼロ自動テスト・Actions 40桁 SHA 固定・開発環境の本番隔離を徹底する。",
		"- 新規リポジトリ立ち上げやディレクトリ構成設計時は、必ず最初に `get_project_blueprint` を呼び出して標準構成を取得する:",
		blueprintRows,
		"- 作業フェーズに応じて `get_development_playbook` / `get_guideline` / `search_rules` を必ず参照する:",
		rulesRows,
	].join("\n");
}
