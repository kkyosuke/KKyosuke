import { Hono } from "hono";
import { WEB_SERVICE_NAME } from "./src/config/constants";
import type { WebAppBindings } from "./src/config/env";
import { webSkillsRoutes } from "./src/handlers/skills";
import { webApp } from "./src/handlers/web";

export const app = new Hono<{ Bindings: WebAppBindings }>();

app.use("*", async (context, next) => {
	const start = Date.now();
	await next();
	const elapsedMs = Date.now() - start;
	console.log(
		`[Web] ${context.req.method} ${context.req.path} - ${context.res.status} (${elapsedMs}ms)`,
	);
});

app.get("/health", (context) => {
	return context.json({ status: "ok", service: WEB_SERVICE_NAME });
});

app.route("/", webSkillsRoutes);
app.route("/", webApp);

export default {
	fetch: app.fetch,
};
