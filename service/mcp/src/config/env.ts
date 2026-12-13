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
	 * Optional personal Bearer token for protecting `/mcp` and `/bundle`.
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

const KNOWN_BINDING_KEYS = [
	"MCP_URL",
	"HOME_URL",
	"DOCS_URL",
	"MCP_AUTH_TOKEN",
] as const;

type BindingKey = (typeof KNOWN_BINDING_KEYS)[number];

function readStringField(
	record: Record<string, unknown>,
	key: BindingKey,
): string | undefined {
	const value = record[key];
	return typeof value === "string" ? value : undefined;
}

function readEnvRecord(source?: unknown): Partial<Record<BindingKey, string>> {
	if (source !== null && source !== undefined && typeof source === "object") {
		const record = source as Record<string, unknown>;
		// Prefer explicit Cloudflare Worker bindings when any known binding key is present
		// so test and Worker contexts stay isolated from host process.env.
		if (KNOWN_BINDING_KEYS.some((key) => key in record)) {
			return {
				MCP_URL: readStringField(record, "MCP_URL"),
				HOME_URL: readStringField(record, "HOME_URL"),
				DOCS_URL: readStringField(record, "DOCS_URL"),
				MCP_AUTH_TOKEN: readStringField(record, "MCP_AUTH_TOKEN"),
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
