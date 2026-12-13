import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
	GUIDELINE_CATALOG,
	getGuidelineUri,
	getPlaybookUri,
	PERSONA_RESOURCE_URI,
	SETUP_CATALOG,
} from "../../../shared/catalog";
import {
	getGuidelineContent,
	getPlaybookContent,
	getSetupGuideContent,
} from "../../../shared/documents";
import { SUPPORTED_LANGS } from "../../../shared/lang";
import { PERSONA_CONTENT } from "../data/assets";
import {
	getBlueprintUri,
	PROJECT_BLUEPRINTS,
	renderProjectBlueprintMarkdown,
} from "../data/blueprints";

function registerMarkdownResource(
	server: McpServer,
	name: string,
	uri: string,
	metadata: { title: string; description: string },
	loadText: () => string,
): void {
	server.registerResource(
		name,
		uri,
		{
			title: metadata.title,
			description: metadata.description,
			mimeType: "text/markdown",
		},
		async (resolvedUri) => ({
			contents: [
				{
					uri: resolvedUri.href,
					mimeType: "text/markdown",
					text: loadText(),
				},
			],
		}),
	);
}

function registerPlaybookAndBlueprintResources(server: McpServer): void {
	for (const lang of SUPPORTED_LANGS) {
		registerMarkdownResource(
			server,
			`playbook-${lang}`,
			getPlaybookUri(lang),
			{
				title:
					lang === "en"
						? "kyosuke Development Playbook (Complete EN)"
						: "kyosuke 開発プレイブック（全章統合 JA）",
				description:
					lang === "en"
						? "Complete 4-part kyosuke engineering playbook: workflow, directory structures, QA/testing, and CI/CD + security."
						: "kyosuke の開発の進め方・標準ディレクトリ構成・品質保証/テスト・CI/CD＆セキュリティの 4 章統合版。",
			},
			() => getPlaybookContent("all", lang),
		);
	}

	for (const blueprint of PROJECT_BLUEPRINTS) {
		registerMarkdownResource(
			server,
			`blueprint-${blueprint.type}`,
			blueprint.uri,
			{
				title: blueprint.title.ja,
				description: blueprint.summary.ja,
			},
			() => renderProjectBlueprintMarkdown(blueprint.type, "ja"),
		);

		for (const lang of SUPPORTED_LANGS) {
			registerMarkdownResource(
				server,
				`blueprint-${lang}-${blueprint.type}`,
				getBlueprintUri(blueprint.type, lang),
				{
					title: `${blueprint.title[lang]} (${lang.toUpperCase()})`,
					description: blueprint.summary[lang],
				},
				() => renderProjectBlueprintMarkdown(blueprint.type, lang),
			);
		}
	}
}

export function registerResources(server: McpServer): void {
	registerMarkdownResource(
		server,
		"persona",
		PERSONA_RESOURCE_URI,
		{
			title: "kyosuke Personal LLM Profile",
			description:
				"kyosuke's personal LLM customization profile, engineering DNA, tech stack, and communication preferences.",
		},
		() => PERSONA_CONTENT,
	);

	registerPlaybookAndBlueprintResources(server);

	for (const lang of SUPPORTED_LANGS) {
		for (const guideline of GUIDELINE_CATALOG) {
			registerMarkdownResource(
				server,
				`guideline-${lang}-${guideline.topic}`,
				getGuidelineUri(guideline.topic, lang),
				{
					title: `${guideline.title[lang]} (${lang.toUpperCase()})`,
					description: guideline.description[lang],
				},
				() => getGuidelineContent(guideline.topic, lang),
			);
		}
	}

	for (const setupGuide of SETUP_CATALOG) {
		registerMarkdownResource(
			server,
			`setup-${setupGuide.topic}`,
			setupGuide.uri,
			{
				title: setupGuide.title,
				description: setupGuide.description.en,
			},
			() => getSetupGuideContent(setupGuide.topic),
		);
	}
}
