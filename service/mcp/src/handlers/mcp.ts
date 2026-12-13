import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Hono } from "hono";
import { type McpAppBindings, resolveEnv } from "../config/env";
import { isAuthorizedRequest } from "../lib/auth";
import {
	respondMethodNotAllowedJsonRpc,
	respondUnauthorizedJsonRpc,
} from "../lib/http";
import { createMcpServer } from "../mcp/server";

export const mcpRoutes = new Hono<{ Bindings: McpAppBindings }>();

mcpRoutes.use("/mcp", async (context, next) => {
	if (context.req.method === "OPTIONS") {
		await next();
		return;
	}

	const env = resolveEnv(context.env);
	if (
		!isAuthorizedRequest(
			context.req.header("Authorization"),
			env.MCP_AUTH_TOKEN,
		)
	) {
		return respondUnauthorizedJsonRpc(context);
	}

	await next();
});

mcpRoutes.post("/mcp", async (context) => {
	const env = resolveEnv(context.env);
	const server = createMcpServer(env.MCP_URL);
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true,
	});

	await server.connect(transport);
	try {
		return await transport.handleRequest(context.req.raw);
	} finally {
		await server.close();
	}
});

// Stateless Streamable HTTP server: standalone SSE streams and session deletion are not supported.
mcpRoutes.get("/mcp", (context) =>
	respondMethodNotAllowedJsonRpc(
		context,
		"Method Not Allowed: stateless MCP server supports POST /mcp only.",
	),
);

mcpRoutes.delete("/mcp", (context) =>
	respondMethodNotAllowedJsonRpc(
		context,
		"Method Not Allowed: stateless MCP server does not manage sessions.",
	),
);
