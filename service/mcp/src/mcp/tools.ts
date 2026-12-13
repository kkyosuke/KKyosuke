import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
	GUIDELINE_LIST,
	getGuidelineContent,
	getGuidelineUri,
	getSetupGuideContent,
	PERSONA_CONTENT,
	SETUP_GUIDE_LIST,
} from "../data/documents";

export function registerTools(server: McpServer): void {
	server.registerTool(
		"get_persona",
		{
			title: "Get kyosuke Personal LLM Profile",
			description:
				"Returns kyosuke's personal LLM customization profile, tech stack, communication style, and engineering principles so you behave as kyosuke's customized assistant.",
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async () => {
			return {
				content: [
					{
						type: "text",
						text: PERSONA_CONTENT,
					},
				],
			};
		},
	);

	server.registerTool(
		"list_guidelines",
		{
			title: "List kyosuke Guidelines & Setup Memos",
			description:
				"Lists all development guidelines (commit, issue, pull-request, review in ja/en) and local environment setup guides available from kyosuke's personal MCP server.",
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async () => {
			const payload = {
				persona: {
					uri: "kyosuke://persona",
					description:
						"kyosuke's personal LLM customization profile (identity, stack, style, engineering principles).",
				},
				guidelines: GUIDELINE_LIST.map((item) => ({
					topic: item.topic,
					title: item.title,
					description: item.description,
					uris: {
						ja: getGuidelineUri(item.topic, "ja"),
						en: getGuidelineUri(item.topic, "en"),
					},
				})),
				setupGuides: SETUP_GUIDE_LIST.map((item) => ({
					topic: item.topic,
					title: item.title,
					description: item.description,
					uri: item.uri,
				})),
			};

			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(payload, null, 2),
					},
				],
			};
		},
	);

	server.registerTool(
		"get_guideline",
		{
			title: "Get Development Guideline",
			description:
				"Fetches one of kyosuke's development guidelines (commit, issue, pull-request, or review) in Japanese or English directly from the repository docs.",
			inputSchema: {
				topic: z
					.enum(["commit", "issue", "pull-request", "review"])
					.describe("取得する開発規約のトピック"),
				lang: z
					.enum(["ja", "en"])
					.default("ja")
					.describe("ドキュメントの言語（ja または en、デフォルト: ja）"),
			},
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ topic, lang }) => {
			const content = getGuidelineContent(topic, lang);
			return {
				content: [
					{
						type: "text",
						text: content,
					},
				],
			};
		},
	);

	server.registerTool(
		"get_setup_guide",
		{
			title: "Get Environment Setup Guide",
			description:
				"Fetches kyosuke's local environment setup memo (mac, neovim, nvm, or firebase).",
			inputSchema: {
				topic: z
					.enum(["mac", "neovim", "nvm", "firebase"])
					.describe("取得する環境構築メモのトピック"),
			},
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ topic }) => {
			const content = getSetupGuideContent(topic);
			return {
				content: [
					{
						type: "text",
						text: content,
					},
				],
			};
		},
	);
}
