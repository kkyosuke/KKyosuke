import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { SERVER_NAME, SERVER_VERSION } from "./src/config/constants";
import { type McpAppBindings, resolveEnv } from "./src/config/env";
import { PROJECT_BLUEPRINT_TYPES } from "./src/data/blueprints";
import {
	buildSessionBundle,
	GUIDELINE_LIST,
	PERSONA_CONTENT,
	PLAYBOOK_TOPICS,
	renderInstallScript,
	renderSessionStartScript,
	SERVER_INSTRUCTIONS,
	SETUP_GUIDE_LIST,
	type SupportedLang,
} from "./src/data/documents";
import { isAuthorizedRequest } from "./src/lib/auth";
import { PROMPT_NAMES } from "./src/mcp/prompts";
import { createMcpServer } from "./src/mcp/server";
import { TOOL_NAMES } from "./src/mcp/tools";

function resolveLangQuery(raw?: string): SupportedLang {
	return raw === "en" ? "en" : "ja";
}

export const app = new Hono<{ Bindings: McpAppBindings }>();

app.use(
	"*",
	cors({
		origin: "*",
		allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
		allowHeaders: [
			"Content-Type",
			"Authorization",
			"Accept",
			"Mcp-Session-Id",
			"MCP-Protocol-Version",
			"Last-Event-ID",
		],
		exposeHeaders: ["Mcp-Session-Id", "MCP-Protocol-Version"],
	}),
);

app.use("*", async (c, next) => {
	const start = Date.now();
	await next();
	const ms = Date.now() - start;
	console.log(
		`[MCP] ${c.req.method} ${c.req.path} - ${c.res.status} (${ms}ms)`,
	);
});

app.get("/", (c) => {
	const env = resolveEnv(c.env);
	const baseUrl = env.MCP_URL.replace(/\/+$/, "");
	return c.json({
		name: SERVER_NAME,
		version: SERVER_VERSION,
		description:
			"kyosuke's personal remote MCP server — connect from any AI client or run the one-liner installer to apply kyosuke's engineering playbook, directory blueprints, and guidelines.",
		endpoint: `${baseUrl}/mcp`,
		endpoints: {
			mcp: `${baseUrl}/mcp`,
			bundle: `${baseUrl}/bundle`,
			installScript: `${baseUrl}/install.sh`,
			sessionStartHook: `${baseUrl}/hooks/session-start.sh`,
		},
		install: {
			all: `curl -fsSL ${baseUrl}/install.sh | sh`,
			agy: `curl -fsSL ${baseUrl}/install.sh | sh -s -- --target agy`,
			claude: `curl -fsSL ${baseUrl}/install.sh | sh -s -- --target claude`,
			codex: `curl -fsSL ${baseUrl}/install.sh | sh -s -- --target codex`,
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
			guidelines: GUIDELINE_LIST.map((g) => g.topic),
			setupGuides: SETUP_GUIDE_LIST.map((s) => s.topic),
		},
	});
});

app.get("/health", (c) => {
	return c.json({ status: "ok", server: SERVER_NAME, version: SERVER_VERSION });
});

// Public one-liner installer and SessionStart hook script (contain zero secrets)
app.get("/install.sh", (c) => {
	const env = resolveEnv(c.env);
	c.header("Content-Type", "text/x-shellscript; charset=utf-8");
	c.header("Cache-Control", "public, max-age=300");
	return c.body(renderInstallScript(env.MCP_URL));
});

app.get("/hooks/session-start.sh", (c) => {
	const env = resolveEnv(c.env);
	c.header("Content-Type", "text/x-shellscript; charset=utf-8");
	c.header("Cache-Control", "public, max-age=300");
	return c.body(renderSessionStartScript(env.MCP_URL));
});

// Protected SessionStart context bundle endpoint (shares MCP_AUTH_TOKEN guard)
app.get("/bundle", (c) => {
	const env = resolveEnv(c.env);
	const authHeader = c.req.header("Authorization");
	if (!isAuthorizedRequest(authHeader, env.MCP_AUTH_TOKEN)) {
		c.header("WWW-Authenticate", 'Bearer realm="mcp-kyosuke"');
		return c.json({ error: "Unauthorized: valid Bearer token required" }, 401);
	}

	const lang = resolveLangQuery(c.req.query("lang"));
	const format = c.req.query("format");
	const bundle = buildSessionBundle(lang);

	if (format === "json") {
		return c.json({
			server: SERVER_NAME,
			version: SERVER_VERSION,
			lang,
			persona: PERSONA_CONTENT,
			instructions: SERVER_INSTRUCTIONS,
			playbookSections: PLAYBOOK_TOPICS,
			blueprints: PROJECT_BLUEPRINT_TYPES,
			guidelines: GUIDELINE_LIST.map((g) => ({
				topic: g.topic,
				category: g.category,
				title: g.title[lang],
				whenToUse: g.whenToUse[lang],
			})),
			bundle,
		});
	}

	c.header("Content-Type", "text/markdown; charset=utf-8");
	c.header("Cache-Control", "private, max-age=60");
	return c.body(bundle);
});

app.use("/mcp", async (c, next) => {
	if (c.req.method === "OPTIONS") {
		await next();
		return;
	}

	const env = resolveEnv(c.env);
	const authHeader = c.req.header("Authorization");
	if (!isAuthorizedRequest(authHeader, env.MCP_AUTH_TOKEN)) {
		c.header("WWW-Authenticate", 'Bearer realm="mcp-kyosuke"');
		return c.json(
			{
				jsonrpc: "2.0",
				error: {
					code: -32001,
					message: "Unauthorized: valid Bearer token required",
				},
				id: null,
			},
			401,
		);
	}

	await next();
});

app.post("/mcp", async (c) => {
	const env = resolveEnv(c.env);
	const server = createMcpServer(env.MCP_URL);
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true,
	});

	await server.connect(transport);
	try {
		return await transport.handleRequest(c.req.raw);
	} finally {
		await server.close();
	}
});

// Stateless Streamable HTTP server: standalone SSE streams and session deletion are not supported.
app.get("/mcp", (c) => {
	c.header("Allow", "POST, OPTIONS");
	return c.json(
		{
			jsonrpc: "2.0",
			error: {
				code: -32000,
				message:
					"Method Not Allowed: stateless MCP server supports POST /mcp only.",
			},
			id: null,
		},
		405,
	);
});

app.delete("/mcp", (c) => {
	c.header("Allow", "POST, OPTIONS");
	return c.json(
		{
			jsonrpc: "2.0",
			error: {
				code: -32000,
				message:
					"Method Not Allowed: stateless MCP server does not manage sessions.",
			},
			id: null,
		},
		405,
	);
});

export default {
	fetch: app.fetch,
};
