import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_MCP_URL } from "../config/constants";
import {
	getBlueprintUri,
	PROJECT_BLUEPRINT_TYPES,
	PROJECT_BLUEPRINTS,
	renderProjectBlueprintMarkdown,
} from "../data/blueprints";
import {
	DOC_OUTPUT_FORMATS,
	GUIDELINE_LIST,
	GUIDELINE_TOPICS,
	getGuidelineContent,
	getGuidelineUri,
	getPlaybookContent,
	getSetupGuideContent,
	PERSONA_CONTENT,
	PLAYBOOK_TOPICS,
	SETUP_GUIDE_LIST,
	SETUP_TOPICS,
	searchRules,
} from "../data/documents";

export const TOOL_NAMES = [
	"get_persona",
	"get_development_playbook",
	"get_project_blueprint",
	"list_guidelines",
	"get_guideline",
	"search_rules",
	"get_hook_setup",
	"get_setup_guide",
] as const;

const READ_ONLY_ANNOTATIONS = {
	readOnlyHint: true,
	destructiveHint: false,
	idempotentHint: true,
	openWorldHint: false,
} as const;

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
				"Returns kyosuke's personal LLM customization profile, engineering DNA, tech stack, and communication style so you behave as kyosuke's customized assistant.",
			annotations: READ_ONLY_ANNOTATIONS,
		},
		async () => ({
			content: [{ type: "text", text: PERSONA_CONTENT }],
		}),
	);

	server.registerTool(
		"get_development_playbook",
		{
			title: "Get kyosuke Development Playbook",
			description:
				"Returns kyosuke's end-to-end engineering playbook distilled from production web SaaS, business apps, CLIs, and OSS: 7-step AI workflow, standard directory structures, mechanical QA/testing & mutation testing, and CI/CD + security operations. Authored in Jiku; defaults to LLM-friendly Markdown with optional JSON or raw Jiku output.",
			inputSchema: {
				section: z
					.enum(["all", ...PLAYBOOK_TOPICS])
					.default("all")
					.describe(
						"取得するプレイブックのセクション（all / workflow / directory-structure / quality-and-testing / ci-cd-and-security、デフォルト: all）",
					),
				lang: z
					.enum(["ja", "en"])
					.default("ja")
					.describe("ドキュメントの言語（ja または en、デフォルト: ja）"),
				format: z
					.enum(DOC_OUTPUT_FORMATS)
					.default("markdown")
					.describe(
						"出力形式（markdown [既定・AI向け推奨] / json [Jiku SpecDocument JSON] / jiku [Jiku 原本]）",
					),
			},
			annotations: READ_ONLY_ANNOTATIONS,
		},
		async ({ section, lang, format }) => ({
			content: [
				{ type: "text", text: getPlaybookContent(section, lang, format) },
			],
		}),
	);

	server.registerTool(
		"get_project_blueprint",
		{
			title: "Get Standard Project Directory Blueprint & AGENTS.md",
			description:
				"Returns a ready-to-apply kyosuke project blueprint — directory tree, DAG layer boundaries, doc/ structure, recommended toolchain, starter AGENTS.md template, and PR verification checklist — so any AI produces the exact same structure and workflow.",
			inputSchema: {
				projectType: z
					.enum(PROJECT_BLUEPRINT_TYPES)
					.default("fullstack-monorepo")
					.describe(
						"プロジェクト種別（fullstack-monorepo / nextjs-saas / cloudflare-workers-service / rust-cli / ts-library）",
					),
				lang: z
					.enum(["ja", "en"])
					.default("ja")
					.describe("出力言語（ja または en、デフォルト: ja）"),
			},
			annotations: READ_ONLY_ANNOTATIONS,
		},
		async ({ projectType, lang }) => ({
			content: [
				{
					type: "text",
					text: renderProjectBlueprintMarkdown(projectType, lang),
				},
			],
		}),
	);

	server.registerTool(
		"list_guidelines",
		{
			title: "List kyosuke Playbook, Blueprints, Guidelines & Setup Memos",
			description:
				"Lists all Jiku-authored development playbook docs, project directory blueprints, implementation/documentation rules, Git/GitHub conventions (ja/en), and local setup guides.",
			annotations: READ_ONLY_ANNOTATIONS,
		},
		async () => {
			const payload = {
				sourceFormat: "jiku",
				supportedFormats: DOC_OUTPUT_FORMATS,
				defaultFormat: "markdown",
				persona: {
					uri: "kyosuke://persona",
					description:
						"kyosuke's personal LLM customization profile (identity, stack, style, engineering DNA).",
				},
				playbook: {
					uris: {
						ja: "kyosuke://playbook/ja",
						en: "kyosuke://playbook/en",
					},
					sections: PLAYBOOK_TOPICS,
				},
				blueprints: PROJECT_BLUEPRINTS.map((bp) => ({
					type: bp.type,
					title: bp.title,
					summary: bp.summary,
					whenToUse: bp.whenToUse,
					uri: bp.uri,
					uris: {
						ja: getBlueprintUri(bp.type, "ja"),
						en: getBlueprintUri(bp.type, "en"),
					},
				})),
				guidelines: GUIDELINE_LIST.map((item) => ({
					topic: item.topic,
					category: item.category,
					specKey: item.specKey,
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
					specKey: item.specKey,
					title: item.title,
					description: item.description,
					uri: item.uri,
				})),
			};

			return {
				content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
			};
		},
	);

	server.registerTool(
		"get_guideline",
		{
			title: "Get Development Playbook, Guideline or Rule",
			description:
				"Fetches one of kyosuke's Jiku-authored playbook chapters, engineering rules, or Git/GitHub conventions in Japanese or English (defaults to Markdown; also supports structured JSON or raw Jiku).",
			inputSchema: {
				topic: z
					.enum(GUIDELINE_TOPICS)
					.describe("取得するプレイブック・規約・ルールのトピック"),
				lang: z
					.enum(["ja", "en"])
					.default("ja")
					.describe("ドキュメントの言語（ja または en、デフォルト: ja）"),
				format: z
					.enum(DOC_OUTPUT_FORMATS)
					.default("markdown")
					.describe(
						"出力形式（markdown [既定・AI向け推奨] / json [Jiku SpecDocument JSON] / jiku [Jiku 原本]）",
					),
			},
			annotations: READ_ONLY_ANNOTATIONS,
		},
		async ({ topic, lang, format }) => ({
			content: [
				{ type: "text", text: getGuidelineContent(topic, lang, format) },
			],
		}),
	);

	server.registerTool(
		"search_rules",
		{
			title: "Search kyosuke Playbook, Blueprints, Rules & Guidelines",
			description:
				"Searches across kyosuke's development playbook, project blueprints, implementation/documentation rules, dev process conventions, and setup guides by keyword and optional category.",
			inputSchema: {
				query: z
					.string()
					.default("")
					.describe("検索キーワード（空文字で対象カテゴリ全件を返却）"),
				category: z
					.enum(["all", "playbook", "blueprint", "rules", "code", "setup"])
					.default("all")
					.describe(
						"絞り込みカテゴリ（all / playbook / blueprint / rules / code / setup）",
					),
				lang: z
					.enum(["ja", "en"])
					.default("ja")
					.describe("検索対象の言語（ja または en）"),
			},
			annotations: READ_ONLY_ANNOTATIONS,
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
				"Returns the one-liner installer command, target configuration paths for Antigravity (agy), Claude Code (claude), and OpenAI Codex CLI (codex), plus generic Streamable HTTP MCP config for Cursor / Windsurf / Claude Desktop.",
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
			annotations: READ_ONLY_ANNOTATIONS,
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
				genericMcpClient: {
					transport: "streamable-http",
					url: `${baseUrl}/mcp`,
					headers: {
						Authorization: ["Bearer $", "{KYOSUKE_MCP_TOKEN}"].join(""),
					},
					note: "Use this Streamable HTTP endpoint in Cursor, Windsurf, Claude Desktop, Cline, or any MCP-compatible AI client.",
				},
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
				content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
			};
		},
	);

	server.registerTool(
		"get_setup_guide",
		{
			title: "Get Environment Setup Guide",
			description:
				"Fetches kyosuke's Jiku-authored local environment setup memo (mac, neovim, nvm, or firebase). Defaults to Markdown; also supports structured JSON or raw Jiku.",
			inputSchema: {
				topic: z.enum(SETUP_TOPICS).describe("取得する環境構築メモのトピック"),
				format: z
					.enum(DOC_OUTPUT_FORMATS)
					.default("markdown")
					.describe(
						"出力形式（markdown [既定・AI向け推奨] / json [Jiku SpecDocument JSON] / jiku [Jiku 原本]）",
					),
			},
			annotations: READ_ONLY_ANNOTATIONS,
		},
		async ({ topic, format }) => ({
			content: [{ type: "text", text: getSetupGuideContent(topic, format) }],
		}),
	);
}
