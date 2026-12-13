import { Hono } from "hono";
import { SCRIPT_CACHE_CONTROL } from "../config/constants";
import { type McpAppBindings, resolveEnv } from "../config/env";
import { renderInstallScript, renderSessionStartScript } from "../data/assets";

const SHELL_SCRIPT_CONTENT_TYPE = "text/x-shellscript; charset=utf-8";

export const scriptRoutes = new Hono<{ Bindings: McpAppBindings }>();

// Public one-liner installer and SessionStart hook script (contain zero secrets)
scriptRoutes.get("/install.sh", (context) => {
	const env = resolveEnv(context.env);
	context.header("Content-Type", SHELL_SCRIPT_CONTENT_TYPE);
	context.header("Cache-Control", SCRIPT_CACHE_CONTROL);
	return context.body(renderInstallScript(env.MCP_URL));
});

scriptRoutes.get("/hooks/session-start.sh", (context) => {
	const env = resolveEnv(context.env);
	context.header("Content-Type", SHELL_SCRIPT_CONTENT_TYPE);
	context.header("Cache-Control", SCRIPT_CACHE_CONTROL);
	return context.body(renderSessionStartScript(env.MCP_URL));
});
