import { stripTrailingSlashes } from "../../../shared/url";
import { DEFAULT_MCP_URL, DEFAULT_SITE_URL } from "./constants";

export interface WebAppBindings {
	SITE_URL?: string;
	MCP_URL?: string;
}

export interface ResolvedWebEnv {
	SITE_URL: string;
	MCP_URL: string;
}

const KNOWN_BINDING_KEYS = ["SITE_URL", "MCP_URL"] as const;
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
		if (KNOWN_BINDING_KEYS.some((key) => key in record)) {
			return {
				SITE_URL: readStringField(record, "SITE_URL"),
				MCP_URL: readStringField(record, "MCP_URL"),
			};
		}
	}

	if (typeof process !== "undefined" && process.env) {
		return {
			SITE_URL: process.env.SITE_URL,
			MCP_URL: process.env.MCP_URL,
		};
	}

	return {};
}

export function resolveWebEnv(envFallback?: unknown): ResolvedWebEnv {
	const raw = readEnvRecord(envFallback);
	return {
		SITE_URL: stripTrailingSlashes(raw.SITE_URL || DEFAULT_SITE_URL),
		MCP_URL: stripTrailingSlashes(raw.MCP_URL || DEFAULT_MCP_URL),
	};
}
