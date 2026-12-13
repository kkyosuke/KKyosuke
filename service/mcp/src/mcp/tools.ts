import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
	GUIDELINE_CATALOG,
	GUIDELINE_TOPICS,
	getGuidelineUri,
	getPlaybookUri,
	PLAYBOOK_TOPICS,
	SETUP_CATALOG,
	SETUP_TOPICS,
} from "../../../shared/catalog";
import {
	DEFAULT_DOC_OUTPUT_FORMAT,
	DOC_OUTPUT_FORMATS,
	getGuidelineContent,
	getPlaybookContent,
	getSetupGuideContent,
} from "../../../shared/documents";
import { DEFAULT_LANG, SUPPORTED_LANGS } from "../../../shared/lang";
import {
	AGENT_SKILLS_WELL_KNOWN_PREFIX,
	CLAUDE_MARKETPLACE_NAME,
	CLAUDE_PLUGIN_NAME,
	LEGACY_SKILLS_WELL_KNOWN_PREFIX,
	SKILL_NAMES,
} from "../../../shared/skills-catalog";
import { joinUrlPath, stripTrailingSlashes } from "../../../shared/url";
import { DEFAULT_MCP_URL } from "../config/constants";
import {
	getBlueprintUri,
	PROJECT_BLUEPRINT_TYPES,
	PROJECT_BLUEPRINTS,
	renderProjectBlueprintMarkdown,
} from "../data/blueprints";
import { SEARCH_RULE_CATEGORIES, searchRules } from "../data/rules";

export const TOOL_NAMES = [
	"get_development_playbook",
	"get_project_blueprint",
	"list_guidelines",
	"get_guideline",
	"search_rules",
	"get_hook_setup",
	"get_setup_guide",
] as const;

const HOOK_TARGETS = ["all", "agy", "claude", "codex"] as const;
const HOOK_SCOPES = ["global", "workspace"] as const;

export type HookTarget = (typeof HOOK_TARGETS)[number];
export type HookScope = (typeof HOOK_SCOPES)[number];

const READ_ONLY_TOOL_ANNOTATIONS = {
	readOnlyHint: true,
	destructiveHint: false,
	idempotentHint: true,
	openWorldHint: false,
} as const;

function createTextToolResult(text: string) {
	return {
		content: [{ type: "text" as const, text }],
	};
}

function createJsonToolResult(payload: unknown) {
	return createTextToolResult(JSON.stringify(payload, null, 2));
}

export function buildInstallCommand(
	mcpUrl: string,
	target: HookTarget,
	scope: HookScope,
	extraFlag?: string,
): string {
	const scriptUrl = joinUrlPath(mcpUrl, "/install.sh");
	if (target === "all" && scope === "global" && !extraFlag) {
		return `curl -fsSL ${scriptUrl} | sh`;
	}

	const flags = ["--target", target];
	if (scope !== "global" || extraFlag) {
		flags.push("--scope", scope);
	}
	if (extraFlag) {
		flags.push(extraFlag);
	}
	return `curl -fsSL ${scriptUrl} | sh -s -- ${flags.join(" ")}`;
}

export function buildHookSetupPayload(
	mcpUrl: string,
	target: HookTarget,
	scope: HookScope,
) {
	const normalizedBase = stripTrailingSlashes(mcpUrl);
	const mcpEndpoint = joinUrlPath(normalizedBase, "/mcp");
	return {
		target,
		scope,
		oneLiner: buildInstallCommand(normalizedBase, target, scope),
		withSkillsCommand: buildInstallCommand(
			normalizedBase,
			target,
			scope,
			"--with-skills",
		),
		skillsOnlyCommand: buildInstallCommand(
			normalizedBase,
			target,
			scope,
			"--skills-only",
		),
		dryRunCommand: buildInstallCommand(
			normalizedBase,
			target,
			scope,
			"--dry-run",
		),
		uninstallCommand: buildInstallCommand(
			normalizedBase,
			target,
			scope,
			"--uninstall",
		),
		bundleEndpoint: joinUrlPath(normalizedBase, "/bundle"),
		mcpEndpoint,
		skillsDiscovery: {
			skills: SKILL_NAMES,
			npxSkillsRepo: "npx skills add kkyosuke/KKyosuke",
			npxSkillsWellKnown: `npx skills add ${normalizedBase}`,
			agentSkillsIndex: joinUrlPath(
				normalizedBase,
				`${AGENT_SKILLS_WELL_KNOWN_PREFIX}/index.json`,
			),
			legacySkillsIndex: joinUrlPath(
				normalizedBase,
				`${LEGACY_SKILLS_WELL_KNOWN_PREFIX}/index.json`,
			),
			claudeMarketplaceAdd: "claude plugin marketplace add kkyosuke/KKyosuke",
			claudePluginInstall: `claude plugin install ${CLAUDE_PLUGIN_NAME}@${CLAUDE_MARKETPLACE_NAME}`,
		},
		genericMcpClient: {
			transport: "streamable-http",
			url: mcpEndpoint,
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
					? ["~/.gemini/config/mcp_config.json", "~/.gemini/config/hooks.json"]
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
		skillsManaged: {
			agy:
				scope === "global"
					? "~/.gemini/config/skills/kk-*"
					: "./.agents/skills/kk-*",
			claude:
				scope === "global" ? "~/.claude/skills/kk-*" : "./.claude/skills/kk-*",
			codex:
				scope === "global" ? "~/.agents/skills/kk-*" : "./.agents/skills/kk-*",
		},
	};
}

function registerPlaybookAndBlueprintTools(server: McpServer): void {
	server.registerTool(
		"get_development_playbook",
		{
			title: "Get Development Playbook",
			description:
				"Returns the end-to-end engineering playbook distilled from production web SaaS, business apps, CLIs, and OSS: 7-step AI workflow, standard directory structures, mechanical QA/testing & mutation testing, and CI/CD + security operations. Authored in Jiku; defaults to LLM-friendly Markdown with optional JSON or raw Jiku output.",
			inputSchema: {
				section: z
					.enum(["all", ...PLAYBOOK_TOPICS])
					.default("all")
					.describe(
						"取得するプレイブックのセクション（all / workflow / directory-structure / quality-and-testing / ci-cd-and-security、デフォルト: all）",
					),
				lang: z
					.enum(SUPPORTED_LANGS)
					.default(DEFAULT_LANG)
					.describe("ドキュメントの言語（ja または en、デフォルト: ja）"),
				format: z
					.enum(DOC_OUTPUT_FORMATS)
					.default(DEFAULT_DOC_OUTPUT_FORMAT)
					.describe(
						"出力形式（markdown [既定・AI向け推奨] / json [Jiku SpecDocument JSON] / jiku [Jiku 原本]）",
					),
			},
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async ({ section, lang, format }) =>
			createTextToolResult(getPlaybookContent(section, lang, format)),
	);

	server.registerTool(
		"get_project_blueprint",
		{
			title: "Get Standard Project Directory Blueprint & AGENTS.md",
			description:
				"Returns a ready-to-apply project blueprint — directory tree, DAG layer boundaries, Jiku (.jiku) doc/ structure, recommended toolchain, starter Markdown AGENTS.md template, and PR verification checklist — so any AI produces the exact same structure and workflow.",
			inputSchema: {
				projectType: z
					.enum(PROJECT_BLUEPRINT_TYPES)
					.default("fullstack-monorepo")
					.describe(
						"プロジェクト種別（fullstack-monorepo / nextjs-saas / cloudflare-workers-service / rust-cli / ts-library）",
					),
				lang: z
					.enum(SUPPORTED_LANGS)
					.default(DEFAULT_LANG)
					.describe("出力言語（ja または en、デフォルト: ja）"),
			},
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async ({ projectType, lang }) =>
			createTextToolResult(renderProjectBlueprintMarkdown(projectType, lang)),
	);
}

function registerGuidelineTools(server: McpServer): void {
	server.registerTool(
		"list_guidelines",
		{
			title: "List Playbook, Blueprints, Guidelines & Setup Memos",
			description:
				"Lists all Jiku-authored development playbook docs, project directory blueprints, implementation/documentation rules, Git/GitHub conventions (ja/en), and local setup guides.",
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async () =>
			createJsonToolResult({
				sourceFormat: "jiku",
				supportedFormats: DOC_OUTPUT_FORMATS,
				defaultFormat: DEFAULT_DOC_OUTPUT_FORMAT,
				playbook: {
					uris: {
						ja: getPlaybookUri("ja"),
						en: getPlaybookUri("en"),
					},
					sections: PLAYBOOK_TOPICS,
				},
				blueprints: PROJECT_BLUEPRINTS.map((blueprint) => ({
					type: blueprint.type,
					title: blueprint.title,
					summary: blueprint.summary,
					whenToUse: blueprint.whenToUse,
					uri: blueprint.uri,
					uris: {
						ja: getBlueprintUri(blueprint.type, "ja"),
						en: getBlueprintUri(blueprint.type, "en"),
					},
				})),
				guidelines: GUIDELINE_CATALOG.map((item) => ({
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
				setupGuides: SETUP_CATALOG.map((item) => ({
					topic: item.topic,
					specKey: item.specKey,
					title: item.title,
					description: item.description.en,
					uri: item.uri,
				})),
			}),
	);

	server.registerTool(
		"get_guideline",
		{
			title: "Get Development Playbook, Guideline or Rule",
			description:
				"Fetches one of the Jiku-authored playbook chapters, engineering rules, or Git/GitHub conventions in Japanese or English (defaults to Markdown; also supports structured JSON or raw Jiku).",
			inputSchema: {
				topic: z
					.enum(GUIDELINE_TOPICS)
					.describe("取得するプレイブック・規約・ルールのトピック"),
				lang: z
					.enum(SUPPORTED_LANGS)
					.default(DEFAULT_LANG)
					.describe("ドキュメントの言語（ja または en、デフォルト: ja）"),
				format: z
					.enum(DOC_OUTPUT_FORMATS)
					.default(DEFAULT_DOC_OUTPUT_FORMAT)
					.describe(
						"出力形式（markdown [既定・AI向け推奨] / json [Jiku SpecDocument JSON] / jiku [Jiku 原本]）",
					),
			},
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async ({ topic, lang, format }) =>
			createTextToolResult(getGuidelineContent(topic, lang, format)),
	);
}

function registerSearchAndSetupTools(server: McpServer, mcpUrl: string): void {
	server.registerTool(
		"search_rules",
		{
			title: "Search Playbook, Blueprints, Rules & Guidelines",
			description:
				"Searches across the development playbook, project blueprints, implementation/documentation rules, dev process conventions, and setup guides by keyword and optional category.",
			inputSchema: {
				query: z
					.string()
					.default("")
					.describe("検索キーワード（空文字で対象カテゴリ全件を返却）"),
				category: z
					.enum(SEARCH_RULE_CATEGORIES)
					.default("all")
					.describe(
						"絞り込みカテゴリ（all / playbook / blueprint / rules / code / setup）",
					),
				lang: z
					.enum(SUPPORTED_LANGS)
					.default(DEFAULT_LANG)
					.describe("検索対象の言語（ja または en）"),
			},
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async ({ query, category, lang }) => {
			const hits = searchRules(query, { category, lang });
			return createJsonToolResult({
				query,
				category,
				lang,
				count: hits.length,
				hits,
			});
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
					.enum(HOOK_TARGETS)
					.default("all")
					.describe(
						"セットアップ対象クライアント（all / agy / claude / codex）",
					),
				scope: z
					.enum(HOOK_SCOPES)
					.default("global")
					.describe("設定スコープ（global または workspace）"),
			},
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async ({ target, scope }) =>
			createJsonToolResult(buildHookSetupPayload(mcpUrl, target, scope)),
	);

	server.registerTool(
		"get_setup_guide",
		{
			title: "Get Environment Setup Guide",
			description:
				"Fetches a Jiku-authored local development environment setup guide (mac, neovim, nvm, or firebase). Defaults to Markdown; also supports structured JSON or raw Jiku.",
			inputSchema: {
				topic: z.enum(SETUP_TOPICS).describe("取得する環境構築メモのトピック"),
				format: z
					.enum(DOC_OUTPUT_FORMATS)
					.default(DEFAULT_DOC_OUTPUT_FORMAT)
					.describe(
						"出力形式（markdown [既定・AI向け推奨] / json [Jiku SpecDocument JSON] / jiku [Jiku 原本]）",
					),
			},
			annotations: READ_ONLY_TOOL_ANNOTATIONS,
		},
		async ({ topic, format }) =>
			createTextToolResult(getSetupGuideContent(topic, format)),
	);
}

export function registerTools(
	server: McpServer,
	mcpUrl: string = DEFAULT_MCP_URL,
): void {
	registerPlaybookAndBlueprintTools(server);
	registerGuidelineTools(server);
	registerSearchAndSetupTools(server, mcpUrl);
}
