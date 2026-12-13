import { Hono } from "hono";
import { webApp } from "./src/handlers/web";

export interface WebAppBindings {
	SITE_URL?: string;
	MCP_URL?: string;
}

export const app = new Hono<{ Bindings: WebAppBindings }>();

app.use("*", async (c, next) => {
	const start = Date.now();
	await next();
	const ms = Date.now() - start;
	console.log(
		`[Web] ${c.req.method} ${c.req.path} - ${c.res.status} (${ms}ms)`,
	);
});

app.get("/health", (c) => {
	return c.json({ status: "ok", service: "kyosuke-dev" });
});

app.route("/", webApp);

export default {
	fetch: app.fetch,
};
