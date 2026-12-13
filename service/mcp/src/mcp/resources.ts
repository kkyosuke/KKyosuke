import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
	GUIDELINE_LIST,
	getGuidelineContent,
	getGuidelineUri,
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
				"kyosuke's personal LLM customization profile, tech stack, communication preferences, and engineering principles.",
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
