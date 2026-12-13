import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { SERVER_NAME, SERVER_VERSION } from "./src/config/constants";
import { type McpAppBindings, resolveEnv } from "./src/config/env";
import { GUIDELINE_LIST, SETUP_GUIDE_LIST } from "./src/data/documents";
import { isAuthorizedRequest } from "./src/lib/auth";
import { createMcpServer } from "./src/mcp/server";

const PROMPT_NAMES = [
	"kyosuke-mode",
	"commit-message",
	"create-pr",
	"code-review",
	"create-issue",
] as const;

const TOOL_NAMES = [
	"get_persona",
	"list_guidelines",
	"get_guideline",
	"get_setup_guide",
] as const;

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
	return c.json({
		name: SERVER_NAME,
		version: SERVER_VERSION,
		description:
			"kyosuke's personal remote MCP server — connect to turn any LLM into kyosuke's customized assistant.",
		endpoint: `${env.MCP_URL}/mcp`,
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
			guidelines: GUIDELINE_LIST.map((g) => g.topic),
			setupGuides: SETUP_GUIDE_LIST.map((s) => s.topic),
		},
	});
});

app.get("/health", (c) => {
	return c.json({ status: "ok", server: SERVER_NAME, version: SERVER_VERSION });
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
	const server = createMcpServer();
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
