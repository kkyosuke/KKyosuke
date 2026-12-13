import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_MCP_URL } from "../config/constants";
import {
	GUIDELINE_LIST,
	getGuidelineContent,
	getGuidelineUri,
	getSetupGuideContent,
	PERSONA_CONTENT,
	SETUP_GUIDE_LIST,
	searchRules,
} from "../data/documents";

export function registerTools(
	server: McpServer,
	mcpUrl: string = DEFAULT_MCP_URL,
): void {
	const baseUrl = mcpUrl.replace(/\/+$/, "");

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
			title: "List kyosuke Guidelines, Rules & Setup Memos",
			description:
				"Lists all development guidelines, implementation/documentation rules (commit, issue, pull-request, review, implementation, documentation in ja/en), and local setup guides.",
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
					category: item.category,
					tags: item.tags,
					whenToUse: item.whenToUse,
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
			title: "Get Development Guideline or Rule",
			description:
				"Fetches one of kyosuke's guidelines or engineering rules (commit, issue, pull-request, review, implementation, documentation) in Japanese or English.",
			inputSchema: {
				topic: z
					.enum([
						"commit",
						"issue",
						"pull-request",
						"review",
						"implementation",
						"documentation",
					])
					.describe("取得する規約・ルールのトピック"),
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
		"search_rules",
		{
			title: "Search kyosuke Rules & Guidelines",
			description:
				"Searches across kyosuke's implementation rules, documentation guidelines, dev process conventions, and setup guides by keyword and optional category.",
			inputSchema: {
				query: z
					.string()
					.default("")
					.describe("検索キーワード（空文字で対象カテゴリ全件を返却）"),
				category: z
					.enum(["all", "code", "rules", "setup"])
					.default("all")
					.describe("絞り込みカテゴリ（all / code / rules / setup）"),
				lang: z
					.enum(["ja", "en"])
					.default("ja")
					.describe("検索対象の言語（ja または en）"),
			},
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ query, category, lang }) => {
			const hits = searchRules(query, { category, lang });
			return {
				content: [
					{
						type: "text",
						text: JSON.stringify(
							{
								query,
								category,
								lang,
								count: hits.length,
								hits,
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	server.registerTool(
		"get_hook_setup",
		{
			title: "Get One-Liner MCP & Hooks Setup",
			description:
				"Returns the one-liner installer command and target configuration paths to wire kyosuke's Personal MCP + SessionStart hook for Antigravity (agy), Claude Code (claude), and OpenAI Codex CLI (codex).",
			inputSchema: {
				target: z
					.enum(["all", "agy", "claude", "codex"])
					.default("all")
					.describe(
						"セットアップ対象クライアント（all / agy / claude / codex）",
					),
				scope: z
					.enum(["global", "workspace"])
					.default("global")
					.describe("設定スコープ（global または workspace）"),
			},
			annotations: {
				readOnlyHint: true,
				destructiveHint: false,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		async ({ target, scope }) => {
			const args =
				target === "all" && scope === "global"
					? ""
					: ` -s -- --target ${target} --scope ${scope}`;
			const oneLiner = `curl -fsSL ${baseUrl}/install.sh | sh${args}`;
			const dryRunCommand = `curl -fsSL ${baseUrl}/install.sh | sh -s -- --target ${target} --scope ${scope} --dry-run`;

			const payload = {
				target,
				scope,
				oneLiner,
				dryRunCommand,
				uninstallCommand: `curl -fsSL ${baseUrl}/install.sh | sh -s -- --target ${target} --scope ${scope} --uninstall`,
				bundleEndpoint: `${baseUrl}/bundle`,
				mcpEndpoint: `${baseUrl}/mcp`,
				envVars: {
					KYOSUKE_MCP_TOKEN:
						"Required when MCP_AUTH_TOKEN is configured on the Cloudflare Worker",
				},
				filesManaged: {
					hookScript: "~/.kyosuke/hooks/session-start.sh",
					agy:
						scope === "global"
							? [
									"~/.gemini/config/mcp_config.json",
									"~/.gemini/config/hooks.json",
								]
							: ["./.agents/hooks.json"],
					claude:
						scope === "global"
							? ["~/.claude.json", "~/.claude/settings.json"]
							: ["./.mcp.json", "./.claude/settings.json"],
					codex:
						scope === "global"
							? ["~/.codex/config.toml", "~/.codex/hooks.json"]
							: ["./.codex/config.toml", "./.codex/hooks.json"],
				},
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
