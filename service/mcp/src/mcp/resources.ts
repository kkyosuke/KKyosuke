import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
	getBlueprintUri,
	PROJECT_BLUEPRINTS,
	renderProjectBlueprintMarkdown,
} from "../data/blueprints";
import {
	GUIDELINE_LIST,
	getGuidelineContent,
	getGuidelineUri,
	getPlaybookContent,
	getSetupGuideContent,
	PERSONA_CONTENT,
	SETUP_GUIDE_LIST,
	type SupportedLang,
} from "../data/documents";

const LANGUAGES: readonly SupportedLang[] = ["ja", "en"] as const;

export function registerResources(server: McpServer): void {
	server.registerResource(
		"persona",
		"kyosuke://persona",
		{
			title: "kyosuke Personal LLM Profile",
			description:
				"kyosuke's personal LLM customization profile, engineering DNA, tech stack, and communication preferences.",
			mimeType: "text/markdown",
		},
		async (uri) => ({
			contents: [
				{
					uri: uri.href,
					mimeType: "text/markdown",
					text: PERSONA_CONTENT,
				},
			],
		}),
	);

	for (const lang of LANGUAGES) {
		server.registerResource(
			`playbook-${lang}`,
			`kyosuke://playbook/${lang}`,
			{
				title:
					lang === "en"
						? "kyosuke Development Playbook (Complete EN)"
						: "kyosuke 開発プレイブック（全章統合 JA）",
				description:
					lang === "en"
						? "Complete 4-part kyosuke engineering playbook: workflow, directory structures, QA/testing, and CI/CD + security."
						: "kyosuke の開発の進め方・標準ディレクトリ構成・品質保証/テスト・CI/CD＆セキュリティの 4 章統合版。",
				mimeType: "text/markdown",
			},
			async (uri) => ({
				contents: [
					{
						uri: uri.href,
						mimeType: "text/markdown",
						text: getPlaybookContent("all", lang),
					},
				],
			}),
		);
	}

	for (const bp of PROJECT_BLUEPRINTS) {
		server.registerResource(
			`blueprint-${bp.type}`,
			bp.uri,
			{
				title: bp.title.ja,
				description: bp.summary.ja,
				mimeType: "text/markdown",
			},
			async (uri) => ({
				contents: [
					{
						uri: uri.href,
						mimeType: "text/markdown",
						text: renderProjectBlueprintMarkdown(bp.type, "ja"),
					},
				],
			}),
		);

		for (const lang of LANGUAGES) {
			server.registerResource(
				`blueprint-${lang}-${bp.type}`,
				getBlueprintUri(bp.type, lang),
				{
					title: `${bp.title[lang]} (${lang.toUpperCase()})`,
					description: bp.summary[lang],
					mimeType: "text/markdown",
				},
				async (uri) => ({
					contents: [
						{
							uri: uri.href,
							mimeType: "text/markdown",
							text: renderProjectBlueprintMarkdown(bp.type, lang),
						},
					],
				}),
			);
		}
	}

	for (const lang of LANGUAGES) {
		for (const guideline of GUIDELINE_LIST) {
			const resourceUri = getGuidelineUri(guideline.topic, lang);
			const resourceName = `guideline-${lang}-${guideline.topic}`;
			server.registerResource(
				resourceName,
				resourceUri,
				{
					title: `${guideline.title[lang]} (${lang.toUpperCase()})`,
					description: guideline.description[lang],
					mimeType: "text/markdown",
				},
				async (uri) => ({
					contents: [
						{
							uri: uri.href,
							mimeType: "text/markdown",
							text: getGuidelineContent(guideline.topic, lang),
						},
					],
				}),
			);
		}
	}

	for (const setup of SETUP_GUIDE_LIST) {
		server.registerResource(
			`setup-${setup.topic}`,
			setup.uri,
			{
				title: setup.title,
				description: setup.description,
				mimeType: "text/markdown",
			},
			async (uri) => ({
				contents: [
					{
						uri: uri.href,
						mimeType: "text/markdown",
						text: getSetupGuideContent(setup.topic),
					},
				],
			}),
		);
	}
}
