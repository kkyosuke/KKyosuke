import type { GuidelineTopic } from "./catalog";
import type { LocalizedText } from "./lang";

export const SKILL_NAMES = [
	"kk-dev-workflow",
	"kk-git-workflow",
	"kk-code-review",
	"kk-write-doc",
] as const;

export type SkillName = (typeof SKILL_NAMES)[number];

export const AGENT_SKILLS_DISCOVERY_SCHEMA =
	"https://schemas.agentskills.io/discovery/0.2.0/schema.json";

export const AGENT_SKILLS_WELL_KNOWN_PREFIX = "/.well-known/agent-skills";
export const LEGACY_SKILLS_WELL_KNOWN_PREFIX = "/.well-known/skills";

export const CLAUDE_MARKETPLACE_NAME = "kyosuke-skills";
export const CLAUDE_PLUGIN_NAME = "kk";

export interface SkillDefinition {
	name: SkillName;
	summary: LocalizedText;
	guidelineTopics: readonly GuidelineTopic[];
	includeBlueprints: boolean;
}

export const SKILL_DEFINITIONS: readonly SkillDefinition[] = [
	{
		name: "kk-dev-workflow",
		summary: {
			ja: "開発の進め方（7ステップ）・標準ディレクトリ構成・ブループリント・実装/品質/CI-CDルール",
			en: "7-step development workflow, standard directory layouts, project blueprints, QA, CI/CD, and implementation rules",
		},
		guidelineTopics: [
			"workflow",
			"directory-structure",
			"quality-and-testing",
			"ci-cd-and-security",
			"implementation",
		],
		includeBlueprints: true,
	},
	{
		name: "kk-git-workflow",
		summary: {
			ja: "Gitコミット規約・Issue作成方針・Pull Request作成方針（証跡・一次ソース）",
			en: "Git commit conventions, Issue templates with DoD, and Pull Request drafting with test evidence",
		},
		guidelineTopics: ["commit", "issue", "pull-request"],
		includeBlueprints: false,
	},
	{
		name: "kk-code-review",
		summary: {
			ja: "9項目コードレビュー観点＋ドキュメント差分チェック・プレフィックス体系（must/want/nits/Q）・独立AI差分レビュー",
			en: "9-point code review checklist plus doc-diff conciseness checks, severity prefixes (must/want/nits/Q), and independent AI diff reviews",
		},
		guidelineTopics: ["review"],
		includeBlueprints: false,
	},
	{
		name: "kk-write-doc",
		summary: {
			ja: "図表優先・経緯分離（ADR/PR隔離）・README/AGENTS.md（Markdown）と設計書/ADR（Jiku .jiku）の簡潔執筆規約",
			en: "Visual-first, history-separated (to ADRs/PRs) documentation guidelines splitting Markdown root entrypoints from Jiku (.jiku) design docs and ADRs",
		},
		guidelineTopics: ["documentation"],
		includeBlueprints: false,
	},
] as const;

export function isSkillName(value: string | undefined): value is SkillName {
	return (
		value !== undefined && (SKILL_NAMES as readonly string[]).includes(value)
	);
}

export function getSkillExpectedReferenceFiles(
	definition: SkillDefinition,
): readonly string[] {
	const files = definition.guidelineTopics.map(
		(topic) => `references/${topic}.md`,
	);
	if (definition.includeBlueprints) {
		files.push("references/blueprints.md");
	}
	return files.sort();
}

export function isSafeSkillRelativePath(relativePath: string): boolean {
	if (
		!relativePath ||
		relativePath.startsWith("/") ||
		relativePath.includes("\\") ||
		relativePath.includes("\0")
	) {
		return false;
	}
	return relativePath
		.split("/")
		.every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

export interface GeneratedSkillBundleEntry {
	name: SkillName;
	description: string;
	files: readonly string[];
	contents: Readonly<Record<string, string>>;
	skillMdDigest: string;
	archiveDigest: string;
	archiveSize: number;
	archiveBase64: string;
}

export interface SkillsBundlePayload {
	schema: string;
	skills: readonly GeneratedSkillBundleEntry[];
}
