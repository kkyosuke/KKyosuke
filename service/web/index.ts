import { Hono } from "hono";
import {
	NO_STORE_CACHE_CONTROL,
	WEB_SERVICE_NAME,
} from "./src/config/constants";
import type { WebAppBindings } from "./src/config/env";
import { webSkillsRoutes } from "./src/handlers/skills";
import { handleNotFound, handleServerError, webApp } from "./src/handlers/web";
import {
	BASE_SECURITY_HEADERS,
	buildContentSecurityPolicy,
} from "./src/lib/security-headers";

const DEFAULT_CSP = buildContentSecurityPolicy();

export const app = new Hono<{ Bindings: WebAppBindings }>();

app.use("*", async (context, next) => {
	const start = Date.now();
	await next();
	for (const [name, value] of Object.entries(BASE_SECURITY_HEADERS)) {
		if (!context.res.headers.has(name)) {
			context.res.headers.set(name, value);
		}
	}
	if (!context.res.headers.has("Content-Security-Policy")) {
		context.res.headers.set("Content-Security-Policy", DEFAULT_CSP);
	}
	const elapsedMs = Date.now() - start;
	console.log(
		`[Web] ${context.req.method} ${context.req.path} - ${context.res.status} (${elapsedMs}ms)`,
	);
});

app.get("/health", (context) => {
	context.header("Cache-Control", NO_STORE_CACHE_CONTROL);
	return context.json({ status: "ok", service: WEB_SERVICE_NAME });
});

app.route("/", webSkillsRoutes);
app.route("/", webApp);
app.notFound(handleNotFound);
app.onError(handleServerError);

export default {
	fetch: app.fetch,
};
