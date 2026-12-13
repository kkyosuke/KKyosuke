import { Hono } from "hono";
import {
	AGENT_SKILLS_WELL_KNOWN_PREFIX,
	handleWellKnownSkillsRequest,
	LEGACY_SKILLS_WELL_KNOWN_PREFIX,
} from "../../../shared/skills";
import type { WebAppBindings } from "../config/env";

export const webSkillsRoutes = new Hono<{ Bindings: WebAppBindings }>();

function serveWellKnown(request: Request): Response {
	return (
		handleWellKnownSkillsRequest(request) ??
		new Response("Not Found", { status: 404 })
	);
}

webSkillsRoutes.all(AGENT_SKILLS_WELL_KNOWN_PREFIX, (context) =>
	serveWellKnown(context.req.raw),
);
webSkillsRoutes.all(`${AGENT_SKILLS_WELL_KNOWN_PREFIX}/*`, (context) =>
	serveWellKnown(context.req.raw),
);
webSkillsRoutes.all(LEGACY_SKILLS_WELL_KNOWN_PREFIX, (context) =>
	serveWellKnown(context.req.raw),
);
webSkillsRoutes.all(`${LEGACY_SKILLS_WELL_KNOWN_PREFIX}/*`, (context) =>
	serveWellKnown(context.req.raw),
);
