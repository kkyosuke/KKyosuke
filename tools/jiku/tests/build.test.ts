import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { collectSpecLintWarnings } from "@jiku-lang/jiku/lint";
import { formatSpecJiku, parseSpecJiku } from "@jiku-lang/jiku/spec-blocks";
import { GUIDELINE_TOPICS } from "../../../service/shared/catalog";
import {
	AGENT_SKILLS_DISCOVERY_SCHEMA,
	SKILL_DEFINITIONS,
	SKILL_NAMES,
	type SkillsBundlePayload,
} from "../../../service/shared/skills-catalog";
import {
	buildAllArtifacts,
	type McpGeneratedPayload,
	OUTPUT_FILES,
	REPO_ROOT,
	resolveWebLink,
	type WebGeneratedPayload,
} from "../src/build";
import { DOC_MANIFEST } from "../src/manifest";
import {
	buildDeterministicTarGz,
	parseAndValidateSkillMd,
	validateClaudePluginManifests,
} from "../src/skills-build";
import { describe, expect, test } from "bun:test";

const ALLOWED_PUBLIC_GITHUB_REPOS = new Set([
	"accel-hack/jiku",
	"abiosoft/colima",
	"firebase/firebase-tools",
	"homebrew/homebrew-services",
	"jesseduffield/lazygit",
	"kdheepak/lazygit.nvim",
	"kkyosuke/kkyosuke",
	"nvm-sh/nvm",
]);

describe("tools/jiku pre-render pipeline", () => {
	test("manifest defines all 24 unique Jiku documents", () => {
		expect(DOC_MANIFEST.length).toBe(24);
		const keys = new Set(DOC_MANIFEST.map((d) => d.specKey));
		const paths = new Set(DOC_MANIFEST.map((d) => d.sourcePath));
		expect(keys.size).toBe(24);
		expect(paths.size).toBe(24);
	});

	test("buildAllArtifacts produces deterministic outputs matching files on disk", async () => {
		const artifacts = await buildAllArtifacts();
		expect(artifacts.docCount).toBe(24);
		expect(artifacts.skillCount).toBe(4);
		expect(artifacts.runtimeModules.length).toBeGreaterThanOrEqual(4);

		const [diskWebDocs, diskCss, diskRuntime, diskMcpDocs, diskSkillsBundle] =
			await Promise.all([
				readFile(OUTPUT_FILES.webDocsJson, "utf8"),
				readFile(OUTPUT_FILES.webJikuCss, "utf8"),
				readFile(OUTPUT_FILES.webJikuRuntimeJs, "utf8"),
				readFile(OUTPUT_FILES.mcpDocsJson, "utf8"),
				readFile(OUTPUT_FILES.skillsBundleJson, "utf8"),
			]);

		expect(diskWebDocs).toBe(artifacts.webDocsJson);
		expect(diskCss).toBe(artifacts.webJikuCss);
		expect(diskRuntime).toBe(artifacts.webJikuRuntimeJs);
		expect(diskMcpDocs).toBe(artifacts.mcpDocsJson);
		expect(diskSkillsBundle).toBe(artifacts.skillsBundleJson);

		for (const file of artifacts.skillFiles) {
			const diskSkillFile = await readFile(file.absolutePath, "utf8");
			expect(diskSkillFile).toBe(file.content);
		}

		const webPayload = JSON.parse(artifacts.webDocsJson) as WebGeneratedPayload;
		const mcpPayload = JSON.parse(artifacts.mcpDocsJson) as McpGeneratedPayload;
		const skillsPayload = JSON.parse(
			artifacts.skillsBundleJson,
		) as SkillsBundlePayload;

		expect(skillsPayload.schema).toBe(AGENT_SKILLS_DISCOVERY_SCHEMA);
		expect(skillsPayload.skills.map((skill) => skill.name)).toEqual([
			...SKILL_NAMES,
		]);
		for (const skill of skillsPayload.skills) {
			expect(skill.files).toContain("SKILL.md");
			expect(skill.contents["SKILL.md"]).toContain(`name: ${skill.name}`);
			const archiveBytes = Buffer.from(skill.archiveBase64, "base64");
			expect(archiveBytes.length).toBe(skill.archiveSize);
			const digest = `sha256:${createHash("sha256").update(archiveBytes).digest("hex")}`;
			expect(digest).toBe(skill.archiveDigest);
		}

		for (const entry of DOC_MANIFEST) {
			const webDoc =
				entry.kind === "guideline"
					? webPayload.guidelines[entry.lang][entry.topic]
					: webPayload.setup[entry.topic];
			const mcpDoc =
				entry.kind === "guideline"
					? mcpPayload.guidelines[entry.lang][entry.topic]
					: mcpPayload.setup[entry.topic];

			expect(webDoc.specKey).toBe(entry.specKey);
			expect(webDoc.sourcePath).toBe(entry.sourcePath);
			expect(webDoc.html).toContain('class="spec-document jiku-embedded"');
			expect(webDoc.html).not.toContain('href="spec://');

			expect(mcpDoc.specKey).toBe(entry.specKey);
			expect(mcpDoc.markdown).toContain(`Spec Key: \`${entry.specKey}\``);
			expect(mcpDoc.jiku).toContain(`[spec ${entry.specKey}]`);
			expect(mcpDoc.json.spec_key).toBe(entry.specKey);
			expect(mcpDoc.json.blocks.length).toBeGreaterThan(0);
		}
	});

	test("SKILL_DEFINITIONS covers every guideline topic exactly once and Claude plugin manifests validate", async () => {
		const coveredTopics = SKILL_DEFINITIONS.flatMap((def) => [
			...def.guidelineTopics,
		]);
		expect(coveredTopics.length).toBe(GUIDELINE_TOPICS.length);
		expect(new Set(coveredTopics)).toEqual(new Set(GUIDELINE_TOPICS));
		await expect(
			validateClaudePluginManifests(REPO_ROOT),
		).resolves.toBeUndefined();
	});

	test("generated outputs only link to allowlisted public GitHub repositories and contain no local filesystem paths", async () => {
		const [webDocs, mcpDocs, skillsBundle] = await Promise.all([
			readFile(OUTPUT_FILES.webDocsJson, "utf8"),
			readFile(OUTPUT_FILES.mcpDocsJson, "utf8"),
			readFile(OUTPUT_FILES.skillsBundleJson, "utf8"),
		]);

		const localPathPattern = /\/(?:home|Users)\/[A-Za-z0-9._-]+/;
		expect(localPathPattern.test(webDocs)).toBe(false);
		expect(localPathPattern.test(mcpDocs)).toBe(false);
		expect(localPathPattern.test(skillsBundle)).toBe(false);

		const repoPattern =
			/https?:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/gi;
		for (const payload of [webDocs, mcpDocs, skillsBundle]) {
			for (const match of payload.matchAll(repoPattern)) {
				const repoSlug = match[1]?.toLowerCase() ?? "";
				expect(ALLOWED_PUBLIC_GITHUB_REPOS.has(repoSlug)).toBe(true);
			}
		}
	});

	test("parseAndValidateSkillMd and buildDeterministicTarGz enforce spec compliance and archive safety", () => {
		const validMd = [
			"---",
			"name: kk-code-review",
			"description: >-",
			"  Review PR diffs with kyosuke checklist.",
			"---",
			"",
			"# Review",
			"See [references/review.md](references/review.md).",
		].join("\n");
		const parsed = parseAndValidateSkillMd(
			"kk-code-review",
			validMd,
			new Set(["references/review.md"]),
		);
		expect(parsed.name).toBe("kk-code-review");
		expect(parsed.description).toBe("Review PR diffs with kyosuke checklist.");

		// Reject name mismatch, missing ref link, broken ref link, and oversized SKILL.md
		expect(() =>
			parseAndValidateSkillMd(
				"kk-code-review",
				validMd.replace("kk-code-review", "other-name"),
				new Set(["references/review.md"]),
			),
		).toThrow();
		expect(() =>
			parseAndValidateSkillMd(
				"kk-code-review",
				validMd,
				new Set(["references/review.md", "references/unlinked.md"]),
			),
		).toThrow();
		expect(() =>
			parseAndValidateSkillMd(
				"kk-code-review",
				`${validMd}\nSee [references/missing.md](references/missing.md).`,
				new Set(["references/review.md"]),
			),
		).toThrow();
		expect(() =>
			parseAndValidateSkillMd(
				"kk-code-review",
				`${validMd}\n${"line\n".repeat(510)}`,
				new Set(["references/review.md"]),
			),
		).toThrow();

		// Deterministic tar.gz bytes & path traversal rejection
		const tgzA = buildDeterministicTarGz({
			"SKILL.md": validMd,
			"references/review.md": "# Review\n",
		});
		const tgzB = buildDeterministicTarGz({
			"references/review.md": "# Review\n",
			"SKILL.md": validMd,
		});
		expect(Buffer.compare(tgzA, tgzB)).toBe(0);
		expect(() => buildDeterministicTarGz({ "../escape.md": "bad" })).toThrow();
		expect(() => buildDeterministicTarGz({ "/abs/path.md": "bad" })).toThrow();
	});

	test("embedded Jiku template examples in documentation.jiku parse cleanly in canonical Jiku format with zero lint warnings", async () => {
		const mcpPayload = JSON.parse(
			await readFile(OUTPUT_FILES.mcpDocsJson, "utf8"),
		) as McpGeneratedPayload;

		let verifiedTemplateCount = 0;
		for (const lang of ["ja", "en"] as const) {
			const doc = mcpPayload.guidelines[lang].documentation.json;
			for (const block of doc.blocks) {
				if (block.type !== "code_tabs") continue;
				for (const tab of block.tabs) {
					if (!tab.code.trimStart().startsWith("[spec ")) continue;
					expect(tab.language).toBe("jiku");
					const parsed = parseSpecJiku(tab.code);
					expect(parsed.blocks.length).toBeGreaterThan(0);
					expect(collectSpecLintWarnings(parsed)).toEqual([]);
					expect(tab.code.trim()).toBe(formatSpecJiku(parsed).trim());
					verifiedTemplateCount += 1;
				}
			}
		}
		expect(verifiedTemplateCount).toBe(4);
	});

	test("resolveWebLink resolves spec:// links and rejects unsafe URLs", () => {
		const specA = parseSpecJiku(
			`[spec DOC-A] "Doc A"\nversion = 1\n[[markdown #intro]] "Intro"\nbody = "hello"\n`,
		);
		const specB = parseSpecJiku(
			`[spec DOC-B] "Doc B"\nversion = 1\n[[markdown #sec]] "Sec"\nbody = "world"\n`,
		);
		const docsByKey = new Map([
			[
				"DOC-A",
				{
					entry: {
						kind: "guideline" as const,
						specKey: "DOC-A",
						topic: "workflow" as const,
						category: "playbook" as const,
						lang: "ja" as const,
						sourcePath: "docs/ja/playbook/workflow.jiku",
						webPath: "/docs/ja/workflow",
					},
					spec: specA,
				},
			],
			[
				"DOC-B",
				{
					entry: {
						kind: "guideline" as const,
						specKey: "DOC-B",
						topic: "review" as const,
						category: "code" as const,
						lang: "ja" as const,
						sourcePath: "docs/ja/code/review.jiku",
						webPath: "/docs/ja/review",
					},
					spec: specB,
				},
			],
		]);

		expect(resolveWebLink("spec://DOC-A#intro", specA, docsByKey)).toBe(
			"#intro",
		);
		expect(resolveWebLink("spec://DOC-B", specA, docsByKey)).toBe(
			"/docs/ja/review",
		);
		expect(resolveWebLink("spec://DOC-B#sec", specA, docsByKey)).toBe(
			"/docs/ja/review#sec",
		);
		expect(resolveWebLink("https://kyosuke.dev/docs", specA, docsByKey)).toBe(
			"https://kyosuke.dev/docs",
		);
		expect(resolveWebLink("/docs/ja/commit", specA, docsByKey)).toBe(
			"/docs/ja/commit",
		);

		const unsafeUrls = [
			"javascript:alert(1)",
			"data:text/html,<script>alert(1)</script>",
			"//evil.example/path",
			"/\\evil.example/path",
			"./other.md",
			"../rules/implementation.jiku",
			"spec://MISSING-DOC",
			"spec://DOC-B#missing-anchor",
			"/docs/ja/\nnewline",
		];
		for (const url of unsafeUrls) {
			expect(() => resolveWebLink(url, specA, docsByKey)).toThrow();
		}
	});
});
