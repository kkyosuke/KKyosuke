import { Hono } from "hono";
import { cors } from "hono/cors";
import type { McpAppBindings } from "./src/config/env";
import { bundleRoutes } from "./src/handlers/bundle";
import { mcpRoutes } from "./src/handlers/mcp";
import { metadataRoutes } from "./src/handlers/metadata";
import { scriptRoutes } from "./src/handlers/scripts";
import { skillsRoutes } from "./src/handlers/skills";

export const app = new Hono<{ Bindings: McpAppBindings }>();

app.use(
	"*",
	cors({
		origin: "*",
		allowMethods: ["GET", "HEAD", "POST", "DELETE", "OPTIONS"],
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

app.use("*", async (context, next) => {
	const start = Date.now();
	await next();
	const elapsedMs = Date.now() - start;
	console.log(
		`[MCP] ${context.req.method} ${context.req.path} - ${context.res.status} (${elapsedMs}ms)`,
	);
});

app.route("/", metadataRoutes);
app.route("/", scriptRoutes);
app.route("/", skillsRoutes);
app.route("/", bundleRoutes);
app.route("/", mcpRoutes);

export default {
	fetch: app.fetch,
};
