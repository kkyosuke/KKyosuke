import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
	findGuidelineMetadata,
	findSetupMetadata,
	GUIDELINE_CATALOG,
	GUIDELINE_CATEGORIES,
	GUIDELINE_TOPICS,
	getGuidelinesByCategory,
	getGuidelineUri,
	getPlaybookUri,
	getSetupUri,
	isGuidelineCategory,
	PERSONA_RESOURCE_URI,
	PLAYBOOK_TOPICS,
	SETUP_CATALOG,
	SETUP_TOPICS,
} from "../catalog";
import {
	DOC_OUTPUT_FORMATS,
	getGuidelineContent,
	getPlaybookContent,
	getSetupGuideContent,
} from "../documents";
import {
	DEFAULT_LANG,
	isSupportedLang,
	resolveLang,
	SUPPORTED_LANGS,
} from "../lang";
import { normalizeTextAsset } from "../text-asset";
import {
	DEFAULT_DOCS_URL,
	DEFAULT_MCP_URL,
	DEFAULT_SITE_URL,
	GITHUB_PROFILE_URL,
	GITHUB_REPO_URL,
	joinUrlPath,
	stripTrailingSlashes,
} from "../url";
import { describe, expect, test } from "bun:test";

const REPO_ROOT = resolve(import.meta.dir, "../../..");

export function registerSharedTests(): void {
	describe("service/shared/lang", () => {
		test("recognizes supported languages strictly and defaults invalid values to ja", () => {
			expect(SUPPORTED_LANGS).toEqual(["ja", "en"]);
			expect(DEFAULT_LANG).toBe("ja");

			expect(isSupportedLang("ja")).toBe(true);
			expect(isSupportedLang("en")).toBe(true);
			expect(isSupportedLang("fr")).toBe(false);
			expect(isSupportedLang("EN")).toBe(false);
			expect(isSupportedLang("")).toBe(false);
			expect(isSupportedLang(undefined)).toBe(false);

			expect(resolveLang("en")).toBe("en");
			expect(resolveLang("ja")).toBe("ja");
			expect(resolveLang(undefined)).toBe("ja");
			expect(resolveLang("de")).toBe("ja");
			expect(resolveLang("EN")).toBe("ja");
		});
	});

	describe("service/shared/url", () => {
		test("exposes canonical URL constants with consistent origins", () => {
			expect(DEFAULT_SITE_URL).toBe("https://kyosuke.dev");
			expect(DEFAULT_DOCS_URL).toBe("https://kyosuke.dev/docs");
			expect(DEFAULT_MCP_URL).toBe("https://mcp.kyosuke.dev");
			expect(GITHUB_PROFILE_URL).toBe("https://github.com/kkyosuke");
			expect(GITHUB_REPO_URL).toBe("https://github.com/kkyosuke/KKyosuke");
		});

		test("strips trailing slashes and joins URL paths cleanly", () => {
			expect(stripTrailingSlashes("https://mcp.kyosuke.dev/")).toBe(
				"https://mcp.kyosuke.dev",
			);
			expect(stripTrailingSlashes("https://mcp.kyosuke.dev///")).toBe(
				"https://mcp.kyosuke.dev",
			);
			expect(stripTrailingSlashes("https://mcp.kyosuke.dev")).toBe(
				"https://mcp.kyosuke.dev",
			);
			expect(stripTrailingSlashes("")).toBe("");

			expect(joinUrlPath("https://mcp.kyosuke.dev/", "/mcp")).toBe(
				"https://mcp.kyosuke.dev/mcp",
			);
			expect(joinUrlPath("https://mcp.kyosuke.dev///", "install.sh")).toBe(
				"https://mcp.kyosuke.dev/install.sh",
			);
			expect(joinUrlPath("https://kyosuke.dev", "/docs")).toBe(
				"https://kyosuke.dev/docs",
			);
		});
	});

	describe("service/shared/text-asset", () => {
		test("normalizes raw strings, ESM default wrappers, and fallback values", () => {
			expect(normalizeTextAsset("# Hello")).toBe("# Hello");
			expect(normalizeTextAsset("")).toBe("");
			expect(normalizeTextAsset({ default: "wrapped text" })).toBe(
				"wrapped text",
			);
			expect(normalizeTextAsset({ default: 42 })).toBe("[object Object]");
			expect(normalizeTextAsset(null)).toBe("null");
			expect(normalizeTextAsset(123)).toBe("123");
		});
	});

	describe("service/shared/catalog & documents SSoT", () => {
		test("catalog entries align 1-to-1 with canonical topic lists, categories, playbooks, and files on disk", () => {
			expect(GUIDELINE_CATALOG.map((item) => item.topic)).toEqual([
				...GUIDELINE_TOPICS,
			]);
			expect(SETUP_CATALOG.map((item) => item.topic)).toEqual([
				...SETUP_TOPICS,
			]);
			expect(GUIDELINE_CATEGORIES).toEqual(["playbook", "rules", "code"]);
			expect(PLAYBOOK_TOPICS).toEqual([
				"workflow",
				"directory-structure",
				"quality-and-testing",
				"ci-cd-and-security",
			]);
			expect(PERSONA_RESOURCE_URI).toBe("kyosuke://persona");
			expect(isGuidelineCategory("playbook")).toBe(true);
			expect(isGuidelineCategory("rules")).toBe(true);
			expect(isGuidelineCategory("code")).toBe(true);
			expect(isGuidelineCategory("unknown")).toBe(false);
			expect(isGuidelineCategory(undefined)).toBe(false);

			expect(getGuidelinesByCategory("playbook").map((g) => g.topic)).toEqual([
				...PLAYBOOK_TOPICS,
			]);
			expect(getGuidelinesByCategory("rules").map((g) => g.topic)).toEqual([
				"implementation",
				"documentation",
			]);
			expect(getGuidelinesByCategory("code").map((g) => g.topic)).toEqual([
				"commit",
				"issue",
				"pull-request",
				"review",
			]);

			expect(DOC_OUTPUT_FORMATS).toEqual(["markdown", "json", "jiku"]);

			for (const guideline of GUIDELINE_CATALOG) {
				expect(findGuidelineMetadata(guideline.topic)).toBe(guideline);
				for (const lang of SUPPORTED_LANGS) {
					expect(getGuidelineUri(guideline.topic, lang)).toBe(
						`kyosuke://guidelines/${lang}/${guideline.topic}`,
					);
					expect(guideline.sourcePath[lang].endsWith(".jiku")).toBe(true);
					expect(
						existsSync(resolve(REPO_ROOT, guideline.sourcePath[lang])),
					).toBe(true);
					const mdContent = getGuidelineContent(guideline.topic, lang);
					expect(mdContent.trim().startsWith("# ")).toBe(true);
					expect(mdContent).toContain(
						`Spec Key: \`${guideline.specKey[lang]}\``,
					);
					expect(mdContent.length).toBeGreaterThan(100);

					const jikuContent = getGuidelineContent(
						guideline.topic,
						lang,
						"jiku",
					);
					expect(jikuContent).toContain(`[spec ${guideline.specKey[lang]}]`);

					const parsedJson = JSON.parse(
						getGuidelineContent(guideline.topic, lang, "json"),
					) as { spec_key: string; blocks: unknown[] };
					expect(parsedJson.spec_key).toBe(guideline.specKey[lang]);
					expect(parsedJson.blocks.length).toBeGreaterThan(0);
				}
			}

			expect(getPlaybookUri()).toBe("kyosuke://playbook/ja");
			expect(getPlaybookUri("en")).toBe("kyosuke://playbook/en");
			const fullJaPlaybook = getPlaybookContent("all", "ja");
			const fullEnPlaybook = getPlaybookContent("all", "en");
			for (const topic of PLAYBOOK_TOPICS) {
				expect(fullJaPlaybook).toContain(getGuidelineContent(topic, "ja"));
				expect(fullEnPlaybook).toContain(getGuidelineContent(topic, "en"));
				expect(getPlaybookContent(topic, "ja")).toBe(
					getGuidelineContent(topic, "ja"),
				);
				expect(getPlaybookContent(topic, "ja", "jiku")).toBe(
					getGuidelineContent(topic, "ja", "jiku"),
				);
				expect(getPlaybookContent(topic, "ja", "json")).toBe(
					getGuidelineContent(topic, "ja", "json"),
				);
			}
			expect(getPlaybookContent()).toBe(fullJaPlaybook);

			const fullJsonPlaybook = JSON.parse(
				getPlaybookContent("all", "ja", "json"),
			) as Array<{ spec_key: string }>;
			expect(fullJsonPlaybook.map((item) => item.spec_key)).toEqual([
				"PB-WORKFLOW-JA",
				"PB-STRUCTURE-JA",
				"PB-QUALITY-JA",
				"PB-CICD-JA",
			]);
			const fullJikuPlaybook = getPlaybookContent("all", "ja", "jiku");
			expect(fullJikuPlaybook).toContain("[spec PB-WORKFLOW-JA]");
			expect(fullJikuPlaybook).toContain("[spec PB-CICD-JA]");
			expect(fullJikuPlaybook).not.toContain("\n\n---\n\n");

			for (const setupGuide of SETUP_CATALOG) {
				expect(findSetupMetadata(setupGuide.topic)).toBe(setupGuide);
				expect(setupGuide.uri).toBe(getSetupUri(setupGuide.topic));
				expect(setupGuide.sourcePath.endsWith(".jiku")).toBe(true);
				expect(existsSync(resolve(REPO_ROOT, setupGuide.sourcePath))).toBe(
					true,
				);
				const mdContent = getSetupGuideContent(setupGuide.topic);
				expect(mdContent.trim().length).toBeGreaterThan(20);
				expect(mdContent).toContain(`Spec Key: \`${setupGuide.specKey}\``);

				const jikuContent = getSetupGuideContent(setupGuide.topic, "jiku");
				expect(jikuContent).toContain(`[spec ${setupGuide.specKey}]`);

				const parsedJson = JSON.parse(
					getSetupGuideContent(setupGuide.topic, "json"),
				) as { spec_key: string };
				expect(parsedJson.spec_key).toBe(setupGuide.specKey);
			}

			expect(findGuidelineMetadata("unknown")).toBeUndefined();
			expect(findSetupMetadata("unknown")).toBeUndefined();
			expect(getGuidelineUri("commit")).toBe("kyosuke://guidelines/ja/commit");
			expect(getGuidelineContent("commit")).toContain("# コミット規約");
		});
	});
}
