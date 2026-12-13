import {
	DEFAULT_DOCS_URL,
	DEFAULT_HOME_URL,
	DEFAULT_MCP_URL,
} from "./constants";

export interface McpAppBindings {
	MCP_URL?: string;
	HOME_URL?: string;
	DOCS_URL?: string;
	/**
	 * Optional personal Bearer token for protecting `/mcp`.
	 * Set via `wrangler secret put MCP_AUTH_TOKEN` in production.
	 */
	MCP_AUTH_TOKEN?: string;
}

export interface ResolvedMcpEnv {
	MCP_URL: string;
	HOME_URL: string;
	DOCS_URL: string;
	MCP_AUTH_TOKEN?: string;
}

function readEnvRecord(source?: unknown): Record<string, string | undefined> {
	if (source && typeof source === "object") {
		const record = source as Record<string, unknown>;
		const hasKnownBinding =
			"MCP_URL" in record ||
			"MCP_AUTH_TOKEN" in record ||
			"HOME_URL" in record ||
			"DOCS_URL" in record;
		if (hasKnownBinding) {
			return {
				MCP_URL:
					typeof record.MCP_URL === "string" ? record.MCP_URL : undefined,
				HOME_URL:
					typeof record.HOME_URL === "string" ? record.HOME_URL : undefined,
				DOCS_URL:
					typeof record.DOCS_URL === "string" ? record.DOCS_URL : undefined,
				MCP_AUTH_TOKEN:
					typeof record.MCP_AUTH_TOKEN === "string"
						? record.MCP_AUTH_TOKEN
						: undefined,
			};
		}
	}

	if (typeof process !== "undefined" && process.env) {
		return {
			MCP_URL: process.env.MCP_URL,
			HOME_URL: process.env.HOME_URL,
			DOCS_URL: process.env.DOCS_URL,
			MCP_AUTH_TOKEN: process.env.MCP_AUTH_TOKEN,
		};
	}

	return {};
}

export function resolveEnv(envFallback?: unknown): ResolvedMcpEnv {
	const raw = readEnvRecord(envFallback);
	return {
		MCP_URL: raw.MCP_URL || DEFAULT_MCP_URL,
		HOME_URL: raw.HOME_URL || DEFAULT_HOME_URL,
		DOCS_URL: raw.DOCS_URL || DEFAULT_DOCS_URL,
		MCP_AUTH_TOKEN: raw.MCP_AUTH_TOKEN || undefined,
	};
}
