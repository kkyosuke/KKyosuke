import { createHash } from "node:crypto";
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
import {
	AGENT_SKILLS_DISCOVERY_SCHEMA,
	buildAgentSkillsDiscoveryIndex,
	buildLegacySkillsDiscoveryIndex,
	decodeSkillArchiveBytes,
	findGeneratedSkill,
	findSkillFileContent,
	handleWellKnownSkillsRequest,
	SKILLS_CACHE_CONTROL,
} from "../skills";
import {
	getSkillExpectedReferenceFiles,
	isSafeSkillRelativePath,
	isSkillName,
	SKILL_DEFINITIONS,
	SKILL_NAMES,
} from "../skills-catalog";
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

	describe("service/shared/skills-catalog & well-known discovery", () => {
		test("validates skill catalog parity, archive digests, path-traversal guards, and well-known HTTP responses", async () => {
			expect(SKILL_NAMES).toEqual([
				"kk-dev-workflow",
				"kk-git-workflow",
				"kk-code-review",
				"kk-write-doc",
			]);
			expect(SKILL_DEFINITIONS.map((def) => def.name)).toEqual([
				...SKILL_NAMES,
			]);

			for (const name of SKILL_NAMES) {
				expect(isSkillName(name)).toBe(true);
				const entry = findGeneratedSkill(name);
				expect(entry).toBeDefined();
				if (!entry) continue;
				const bytes = decodeSkillArchiveBytes(entry);
				expect(bytes.byteLength).toBe(entry.archiveSize);
				const digest = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
				expect(digest).toBe(entry.archiveDigest);
				expect(findSkillFileContent(name, "SKILL.md")).toContain(
					`name: ${name}`,
				);
			}

			expect(isSkillName("unknown")).toBe(false);
			expect(isSkillName(undefined)).toBe(false);
			expect(findGeneratedSkill("unknown")).toBeUndefined();
			expect(findGeneratedSkill(undefined)).toBeUndefined();

			expect(
				SKILL_DEFINITIONS.map((def) => getSkillExpectedReferenceFiles(def)),
			).toEqual([
				[
					"references/blueprints.md",
					"references/ci-cd-and-security.md",
					"references/directory-structure.md",
					"references/implementation.md",
					"references/quality-and-testing.md",
					"references/workflow.md",
				],
				[
					"references/commit.md",
					"references/issue.md",
					"references/pull-request.md",
				],
				["references/review.md"],
				["references/documentation.md"],
			]);

			// Safe relative path guard boundaries
			expect(isSafeSkillRelativePath("SKILL.md")).toBe(true);
			expect(isSafeSkillRelativePath("references/workflow.md")).toBe(true);
			for (const unsafePath of [
				"",
				"/SKILL.md",
				"references//workflow.md",
				"../kk-code-review/SKILL.md",
				"references/../SKILL.md",
				"references/./workflow.md",
				"references\\workflow.md",
				"SKILL.md\0.txt",
			]) {
				expect(isSafeSkillRelativePath(unsafePath)).toBe(false);
				expect(
					findSkillFileContent("kk-dev-workflow", unsafePath),
				).toBeUndefined();
			}

			// Prototype keys and missing files must be rejected
			for (const badPath of [
				"toString",
				"constructor",
				"__proto__",
				"references/missing.md",
			]) {
				expect(
					findSkillFileContent("kk-dev-workflow", badPath),
				).toBeUndefined();
			}
			expect(findSkillFileContent("unknown", "SKILL.md")).toBeUndefined();
			expect(
				findSkillFileContent("kk-dev-workflow", undefined),
			).toBeUndefined();

			// Discovery indices
			const v2Index = buildAgentSkillsDiscoveryIndex();
			expect(v2Index.$schema).toBe(AGENT_SKILLS_DISCOVERY_SCHEMA);
			expect(v2Index.skills.length).toBe(4);
			expect(v2Index.skills[0]?.type).toBe("archive");
			expect(v2Index.skills[0]?.url).toBe(
				"/.well-known/agent-skills/kk-dev-workflow.tar.gz",
			);

			const v1Index = buildLegacySkillsDiscoveryIndex();
			expect(v1Index.skills.length).toBe(4);
			expect(v1Index.skills[0]?.files).toContain("SKILL.md");
			expect(v1Index.skills[0]?.files).toContain("references/blueprints.md");

			// Non-skill paths return null
			expect(
				handleWellKnownSkillsRequest(new Request("https://kyosuke.dev/docs")),
			).toBeNull();
			expect(
				handleWellKnownSkillsRequest(
					new Request("https://kyosuke.dev/.well-known/security.txt"),
				),
			).toBeNull();

			// v0.2.0 GET + HEAD index, archive, and direct files
			const v2IndexRes = handleWellKnownSkillsRequest(
				new Request("https://kyosuke.dev/.well-known/agent-skills/index.json"),
			);
			expect(v2IndexRes?.status).toBe(200);
			expect(v2IndexRes?.headers.get("content-type")).toBe(
				"application/json; charset=utf-8",
			);
			expect(v2IndexRes?.headers.get("cache-control")).toBe(
				SKILLS_CACHE_CONTROL,
			);
			expect(v2IndexRes?.headers.get("x-content-type-options")).toBe("nosniff");
			expect(v2IndexRes?.headers.get("access-control-allow-origin")).toBe("*");
			expect(await v2IndexRes?.json()).toEqual(v2Index);

			const v2HeadRes = handleWellKnownSkillsRequest(
				new Request("https://kyosuke.dev/.well-known/agent-skills/index.json", {
					method: "HEAD",
				}),
			);
			expect(v2HeadRes?.status).toBe(200);
			expect(await v2HeadRes?.text()).toBe("");
			expect(Number(v2HeadRes?.headers.get("content-length"))).toBeGreaterThan(
				0,
			);

			const archiveRes = handleWellKnownSkillsRequest(
				new Request(
					"https://kyosuke.dev/.well-known/agent-skills/kk-code-review.tar.gz",
				),
			);
			expect(archiveRes?.status).toBe(200);
			expect(archiveRes?.headers.get("content-type")).toBe("application/gzip");
			expect(archiveRes?.headers.get("etag")).toContain("sha256:");
			const archiveBuf = new Uint8Array(
				await (archiveRes as Response).arrayBuffer(),
			);
			expect(archiveBuf.byteLength).toBeGreaterThan(100);

			const archiveHeadRes = handleWellKnownSkillsRequest(
				new Request(
					"https://kyosuke.dev/.well-known/agent-skills/kk-code-review.tar.gz",
					{ method: "HEAD" },
				),
			);
			expect(archiveHeadRes?.status).toBe(200);
			expect((await archiveHeadRes?.arrayBuffer())?.byteLength).toBe(0);

			const directSkillMd = handleWellKnownSkillsRequest(
				new Request(
					"https://kyosuke.dev/.well-known/agent-skills/kk-write-doc/SKILL.md",
				),
			);
			expect(directSkillMd?.status).toBe(200);
			expect(directSkillMd?.headers.get("content-type")).toBe(
				"text/markdown; charset=utf-8",
			);
			expect(directSkillMd?.headers.get("etag")).toContain("sha256:");
			expect(await directSkillMd?.text()).toContain("name: kk-write-doc");

			const directRefMd = handleWellKnownSkillsRequest(
				new Request(
					"https://kyosuke.dev/.well-known/agent-skills/kk-write-doc/references/documentation.md",
				),
			);
			expect(directRefMd?.status).toBe(200);
			expect(directRefMd?.headers.get("etag")).toBeNull();
			expect(await directRefMd?.text()).toContain("# ドキュメントの書き方");

			// v0.1.0 index and file
			const v1IndexRes = handleWellKnownSkillsRequest(
				new Request("https://kyosuke.dev/.well-known/skills/index.json"),
			);
			expect(v1IndexRes?.status).toBe(200);
			expect(await v1IndexRes?.json()).toEqual(v1Index);

			const v1FileRes = handleWellKnownSkillsRequest(
				new Request(
					"https://kyosuke.dev/.well-known/skills/kk-git-workflow/references/commit.md",
				),
			);
			expect(v1FileRes?.status).toBe(200);
			expect(await v1FileRes?.text()).toContain("# コミット規約");

			// OPTIONS / 405 / 404 boundaries
			const optRes = handleWellKnownSkillsRequest(
				new Request("https://kyosuke.dev/.well-known/agent-skills/index.json", {
					method: "OPTIONS",
				}),
			);
			expect(optRes?.status).toBe(204);

			const postRes = handleWellKnownSkillsRequest(
				new Request("https://kyosuke.dev/.well-known/agent-skills/index.json", {
					method: "POST",
				}),
			);
			expect(postRes?.status).toBe(405);
			expect(postRes?.headers.get("allow")).toBe("GET, HEAD, OPTIONS");

			const missingCases: ReadonlyArray<[string, string]> = [
				["/.well-known/agent-skills", "Not Found"],
				["/.well-known/agent-skills/", "Not Found"],
				["/.well-known/agent-skills/unknown.tar.gz", "Skill archive not found"],
				["/.well-known/agent-skills/kk-code-review", "Not Found"],
				[
					"/.well-known/agent-skills/kk-code-review/missing.md",
					"Skill file not found",
				],
				["/.well-known/agent-skills/%E0%A4%A/SKILL.md", "Not Found"],
				["/.well-known/skills", "Not Found"],
				["/.well-known/skills/kk-code-review", "Not Found"],
				[
					"/.well-known/skills/kk-code-review/references/nope.md",
					"Skill file not found",
				],
			];
			for (const [missingPath, expectedBody] of missingCases) {
				const missingRes = handleWellKnownSkillsRequest(
					new Request(`https://kyosuke.dev${missingPath}`),
				);
				expect(missingRes?.status).toBe(404);
				expect(await missingRes?.text()).toBe(expectedBody);
			}
		});
	});
}
