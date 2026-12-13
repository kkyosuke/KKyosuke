import { Hono } from "hono";
import {
	GUIDELINE_CATALOG,
	PLAYBOOK_TOPICS,
	SETUP_CATALOG,
} from "../../../shared/catalog";
import { joinUrlPath } from "../../../shared/url";
import { SERVER_NAME, SERVER_VERSION } from "../config/constants";
import { type McpAppBindings, resolveEnv } from "../config/env";
import { PROJECT_BLUEPRINT_TYPES } from "../data/blueprints";
import { PROMPT_NAMES } from "../mcp/prompts";
import { buildInstallCommand, TOOL_NAMES } from "../mcp/tools";

export const metadataRoutes = new Hono<{ Bindings: McpAppBindings }>();

metadataRoutes.get("/", (context) => {
	const env = resolveEnv(context.env);

	return context.json({
		name: SERVER_NAME,
		version: SERVER_VERSION,
		description:
			"Remote engineering MCP server — connect from any AI client or run the one-liner installer to apply standard development playbooks, directory blueprints, coding guidelines, and workflow prompts.",
		endpoint: joinUrlPath(env.MCP_URL, "/mcp"),
		endpoints: {
			mcp: joinUrlPath(env.MCP_URL, "/mcp"),
			bundle: joinUrlPath(env.MCP_URL, "/bundle"),
			installScript: joinUrlPath(env.MCP_URL, "/install.sh"),
			sessionStartHook: joinUrlPath(env.MCP_URL, "/hooks/session-start.sh"),
		},
		install: {
			all: buildInstallCommand(env.MCP_URL, "all", "global"),
			agy: buildInstallCommand(env.MCP_URL, "agy", "global"),
			claude: buildInstallCommand(env.MCP_URL, "claude", "global"),
			codex: buildInstallCommand(env.MCP_URL, "codex", "global"),
		},
		transport: "streamable-http",
		stateless: true,
		auth: env.MCP_AUTH_TOKEN ? "bearer" : "open",
		links: {
			home: env.HOME_URL,
			docs: env.DOCS_URL,
		},
		capabilities: {
			prompts: PROMPT_NAMES,
			tools: TOOL_NAMES,
			playbookSections: PLAYBOOK_TOPICS,
			blueprints: PROJECT_BLUEPRINT_TYPES,
			guidelines: GUIDELINE_CATALOG.map((guideline) => guideline.topic),
			setupGuides: SETUP_CATALOG.map((setupGuide) => setupGuide.topic),
		},
	});
});

metadataRoutes.get("/health", (context) => {
	return context.json({
		status: "ok",
		server: SERVER_NAME,
		version: SERVER_VERSION,
	});
});
