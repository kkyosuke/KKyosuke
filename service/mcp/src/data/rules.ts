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
			"# Engineering Workflow & Standards (SessionStart Injection)",
			"",
			"## Communication & Review Style",
			"- Match the user's language (default Japanese), stay concise and conclusion-first, and omit filler.",
			"- Ground technical rationale in primary sources (official docs, type definitions, specs, implementation code).",
			"- Present explicit trade-offs, pros/cons, and a clear recommendation; clarify ambiguous requirements rather than guessing.",
			"- Keep code review feedback objective and constructive, focused strictly on code and design.",
			"",
			"## Engineering DNA & 7-Step Cycle",
			"- Follow the 7-step cycle: Worktree/branch isolation → Requirements/DoD/Auth matrix → Layer DAG design → Minimal slice + sync tests/specs → Fast local gates (fmt/lint/tsc/unit/architecture/targeted mutation) → Draft PR with evidence → Independent AI diff review (1–3 rounds) → Green CI → Ready → Squash Merge.",
			"- Enforce SSoT & DRY, zero dead code, strict typing (`strict` + `noUncheckedIndexedAccess` + `noUnusedLocals` + `noUnusedParameters`, no `any`/`!`), closed validation (`strictObject`/`strictTuple`), thin Markdown `AGENTS.md`/`README.md` pointing to Jiku (`.jiku` / `@jiku-lang/jiku`) docs under `doc/`, no `Util`/`Utils` naming, automated layer-boundary & zero-cycle tests, 4-case auth tests with zero side effects on denial, 40-char commit-SHA pinned Actions, and fail-safe prod isolation.",
			"- Concise docs: prefer diagrams, tables, and typed Jiku blocks over prose without restating visual content; keep canonical docs strictly present-tense for current behavior/constraints, isolate history and alternatives in ADRs (`[[decision_record]]`) or PR descriptions via links, and strip preambles, summaries, and code-obvious narration.",
			"",
			"## Proactive MCP Lookups",
			"- Before creating a new repository or structuring directories, call `get_project_blueprint`:",
			blueprintRows,
			'- For workflow, testing, CI/CD, coding, or Git standards, call `get_development_playbook(section: "all" | "workflow" | "directory-structure" | "quality-and-testing" | "ci-cd-and-security", lang: "en")`, `get_guideline`, or `search_rules`:',
			rulesRows,
		].join("\n");
	}

	return [
		"# 開発ワークフロー・エンジニアリング標準（SessionStart Hook 自動注入）",
		"",
		"## コミュニケーション・レビュー方針",
		"- ユーザーの発話言語に合わせ（基本は日本語）、前置きや定型文を省いて結論・判断根拠・次の一手を簡潔に提示する。",
		"- 技術仕様・設計判断は公式ドキュメント・型定義・実装コードなどの一次ソースを優先して根拠を示す。",
		"- 選択肢がある場合はトレードオフと推奨案を率直に示し、曖昧な要件は推測で進めず最小限の確認を行う。",
		"- レビュー指摘は常にコードと設計に対して客観的かつ建設的に行う。",
		"",
		"## エンジニアリング DNA・標準 7 ステップ",
		"- 標準 7 ステップを常に適用する: 作業隔離（branch/worktree）→ 要件・受け入れ条件・権限マトリクス整理 → 層境界 DAG 設計 → 最小単位実装＋テスト/仕様同時更新 → ローカル検証（fmt/lint/tsc/unit/アーキテクチャテスト/標的ミューテーション）→ 証跡付き Draft PR → 独立 AI 差分レビュー（最大 3 回）→ 最終 SHA の CI Green → Ready → Squash Merge。",
		"- SSoT・DRY・デッドコード禁止・厳格型検査（`strict` / `noUncheckedIndexedAccess` / `noUnusedLocals` / `noUnusedParameters`、`any`/`!` 禁止）・ルート `AGENTS.md`/`README.md` の Markdown 薄入口化と `doc/` 配下の Jiku（`.jiku` / `@jiku-lang/jiku`）正本化・`Util`/`Utils` 命名禁止・閉じた入力検証（`strictObject`/`strictTuple`）・依存境界/循環ゼロ自動テスト・権限 4 ケース（拒否時副作用ゼロ）・Actions 40桁 SHA 固定・開発環境の本番隔離を徹底する。",
		"- ドキュメント簡潔化: 散文より図・表・Jiku 型付きブロックを優先し（図表と本文の二重記述禁止）、現行文書には現在の仕様・制約のみを現在形で記載する。経緯・変遷・代替案比較は ADR（`[[decision_record]]`）や PR 本文へ分離してリンク参照し、前置き・まとめ・コード自明な説明は削る。",
		"",
		"## 開発プレイブック・ブループリント・規約の参照",
		"- 新規リポジトリ立ち上げやディレクトリ構成設計時は、必ず最初に `get_project_blueprint` を呼び出して標準構成を取得する:",
		blueprintRows,
		"- 作業フェーズに応じて `get_development_playbook` / `get_guideline` / `search_rules` を必ず参照する:",
		rulesRows,
	].join("\n");
}
