import { Hono } from "hono";
import { GUIDELINE_CATALOG, PLAYBOOK_TOPICS } from "../../../shared/catalog";
import { resolveLang } from "../../../shared/lang";
import {
	BUNDLE_CACHE_CONTROL,
	SERVER_NAME,
	SERVER_VERSION,
} from "../config/constants";
import { type McpAppBindings, resolveEnv } from "../config/env";
import { PERSONA_CONTENT, SERVER_INSTRUCTIONS } from "../data/assets";
import { PROJECT_BLUEPRINT_TYPES } from "../data/blueprints";
import { buildSessionBundle } from "../data/rules";
import { isAuthorizedRequest } from "../lib/auth";
import { respondUnauthorizedJson } from "../lib/http";

export const bundleRoutes = new Hono<{ Bindings: McpAppBindings }>();

// Protected SessionStart context bundle endpoint (shares MCP_AUTH_TOKEN guard)
bundleRoutes.get("/bundle", (context) => {
	const env = resolveEnv(context.env);
	if (
		!isAuthorizedRequest(
			context.req.header("Authorization"),
			env.MCP_AUTH_TOKEN,
		)
	) {
		return respondUnauthorizedJson(context);
	}

	const lang = resolveLang(context.req.query("lang"));
	const format = context.req.query("format");
	const bundle = buildSessionBundle(lang);

	if (format === "json") {
		return context.json({
			server: SERVER_NAME,
			version: SERVER_VERSION,
			lang,
			persona: PERSONA_CONTENT,
			instructions: SERVER_INSTRUCTIONS,
			playbookSections: PLAYBOOK_TOPICS,
			blueprints: PROJECT_BLUEPRINT_TYPES,
			guidelines: GUIDELINE_CATALOG.map((guideline) => ({
				topic: guideline.topic,
				category: guideline.category,
				title: guideline.title[lang],
				whenToUse: guideline.whenToUse[lang],
			})),
			bundle,
		});
	}

	context.header("Content-Type", "text/markdown; charset=utf-8");
	context.header("Cache-Control", BUNDLE_CACHE_CONTROL);
	return context.body(bundle);
});
