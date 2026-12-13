import { Hono } from "hono";
import {
	AGENT_SKILLS_WELL_KNOWN_PREFIX,
	handleWellKnownSkillsRequest,
	LEGACY_SKILLS_WELL_KNOWN_PREFIX,
} from "../../../shared/skills";
import type { McpAppBindings } from "../config/env";

export const skillsRoutes = new Hono<{ Bindings: McpAppBindings }>();

function serveWellKnown(request: Request): Response {
	return (
		handleWellKnownSkillsRequest(request) ??
		new Response("Not Found", { status: 404 })
	);
}

skillsRoutes.all(AGENT_SKILLS_WELL_KNOWN_PREFIX, (context) =>
	serveWellKnown(context.req.raw),
);
skillsRoutes.all(`${AGENT_SKILLS_WELL_KNOWN_PREFIX}/*`, (context) =>
	serveWellKnown(context.req.raw),
);
skillsRoutes.all(LEGACY_SKILLS_WELL_KNOWN_PREFIX, (context) =>
	serveWellKnown(context.req.raw),
);
skillsRoutes.all(`${LEGACY_SKILLS_WELL_KNOWN_PREFIX}/*`, (context) =>
	serveWellKnown(context.req.raw),
);
