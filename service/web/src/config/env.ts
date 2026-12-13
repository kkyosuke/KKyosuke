import { stripTrailingSlashes } from "../../../shared/url";
import { CONTACT_EMAIL, DEFAULT_MCP_URL, DEFAULT_SITE_URL } from "./constants";

export interface ContactEmailAddress {
	email: string;
	name: string;
}

export interface ContactEmailPayload {
	from: string | ContactEmailAddress;
	to: string | ContactEmailAddress | (string | ContactEmailAddress)[];
	replyTo?: string | ContactEmailAddress;
	subject: string;
	text: string;
	html: string;
}

export interface ContactEmailSendResult {
	messageId?: string;
}

export interface ContactEmailBinding {
	send(message: ContactEmailPayload): Promise<ContactEmailSendResult | void>;
}

export interface WebAppBindings {
	SITE_URL?: string;
	MCP_URL?: string;
	EMAIL?: ContactEmailBinding;
	CONTACT_RECIPIENT_EMAIL?: string;
	CONTACT_SENDER_EMAIL?: string;
	TURNSTILE_SITE_KEY?: string;
	TURNSTILE_SECRET_KEY?: string;
}

export interface ResolvedWebEnv {
	SITE_URL: string;
	MCP_URL: string;
}

export interface ResolvedContactEnv {
	SITE_URL: string;
	CONTACT_RECIPIENT_EMAIL: string;
	CONTACT_SENDER_EMAIL: string;
	TURNSTILE_SITE_KEY?: string;
	TURNSTILE_SECRET_KEY?: string;
	EMAIL?: ContactEmailBinding;
}

const KNOWN_WEB_BINDING_KEYS = ["SITE_URL", "MCP_URL"] as const;
const KNOWN_CONTACT_BINDING_KEYS = [
	"SITE_URL",
	"EMAIL",
	"CONTACT_RECIPIENT_EMAIL",
	"CONTACT_SENDER_EMAIL",
	"TURNSTILE_SITE_KEY",
	"TURNSTILE_SECRET_KEY",
] as const;

function readNonEmptyString(
	record: Record<string, unknown>,
	key: string,
): string | undefined {
	const value = record[key];
	if (typeof value !== "string") return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function readEmailBinding(
	record: Record<string, unknown>,
): ContactEmailBinding | undefined {
	const value = record.EMAIL;
	if (
		value !== null &&
		value !== undefined &&
		typeof value === "object" &&
		"send" in value &&
		typeof (value as { send?: unknown }).send === "function"
	) {
		return value as ContactEmailBinding;
	}
	return undefined;
}

function readEnvSource(
	source: unknown,
	keys: readonly string[],
): Record<string, unknown> {
	if (source !== null && source !== undefined && typeof source === "object") {
		const record = source as Record<string, unknown>;
		if (keys.some((key) => key in record)) {
			return record;
		}
	}

	if (typeof process !== "undefined" && process.env) {
		return process.env as Record<string, unknown>;
	}

	return {};
}

export function resolveWebEnv(envFallback?: unknown): ResolvedWebEnv {
	const raw = readEnvSource(envFallback, KNOWN_WEB_BINDING_KEYS);
	return {
		SITE_URL: stripTrailingSlashes(
			readNonEmptyString(raw, "SITE_URL") ?? DEFAULT_SITE_URL,
		),
		MCP_URL: stripTrailingSlashes(
			readNonEmptyString(raw, "MCP_URL") ?? DEFAULT_MCP_URL,
		),
	};
}

export function resolveContactEnv(envFallback?: unknown): ResolvedContactEnv {
	const raw = readEnvSource(envFallback, KNOWN_CONTACT_BINDING_KEYS);
	return {
		SITE_URL: stripTrailingSlashes(
			readNonEmptyString(raw, "SITE_URL") ?? DEFAULT_SITE_URL,
		),
		CONTACT_RECIPIENT_EMAIL:
			readNonEmptyString(raw, "CONTACT_RECIPIENT_EMAIL") ?? CONTACT_EMAIL,
		CONTACT_SENDER_EMAIL:
			readNonEmptyString(raw, "CONTACT_SENDER_EMAIL") ?? CONTACT_EMAIL,
		TURNSTILE_SITE_KEY: readNonEmptyString(raw, "TURNSTILE_SITE_KEY"),
		TURNSTILE_SECRET_KEY: readNonEmptyString(raw, "TURNSTILE_SECRET_KEY"),
		EMAIL: readEmailBinding(raw),
	};
}

/**
 * Expose the public Turnstile site key to HTML views only when both public and
 * secret keys are configured, keeping secrets strictly isolated from views.
 */
export function resolvePublicTurnstileSiteKey(
	envFallback?: unknown,
): string | undefined {
	const contactEnv = resolveContactEnv(envFallback);
	if (contactEnv.TURNSTILE_SITE_KEY && contactEnv.TURNSTILE_SECRET_KEY) {
		return contactEnv.TURNSTILE_SITE_KEY;
	}
	return undefined;
}
