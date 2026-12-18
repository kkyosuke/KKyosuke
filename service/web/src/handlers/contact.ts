import type { Context } from "hono";
import { resolveLang, type SupportedLang } from "../../../shared/lang";
import {
	CONTACT_MAX_BODY_BYTES,
	NO_STORE_CACHE_CONTROL,
} from "../config/constants";
import { findContactService } from "../config/contact-services";
import { resolveContactEnv, type WebAppBindings } from "../config/env";
import {
	buildForbiddenOriginOutcome,
	isAllowedContactOrigin,
	type RawContactSubmission,
	submitContactInquiry,
} from "../lib/contact";

type ParsedBodyResult =
	| { ok: true; data: RawContactSubmission }
	| { ok: false; status: 400 | 413 | 415; message: string };

type BoundedReadResult =
	| { ok: true; bytes: Uint8Array }
	| { ok: false; status: 400 | 413; message: string };

const FORM_REDIRECT_PAGES = new Set(["/work", "/about"]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readContentLengthBytes(request: Request): number | null {
	const raw = request.headers.get("content-length");
	if (!raw) return null;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function resolveHeaderLang(request: Request): SupportedLang {
	const acceptLang = (
		request.headers.get("accept-language") ?? ""
	).toLowerCase();
	if (acceptLang.startsWith("en")) {
		return "en";
	}
	return "ja";
}

export function extractClientIp(request: Request): string | null {
	const cfIp = request.headers.get("cf-connecting-ip")?.trim();
	if (cfIp) return cfIp;

	const rawXff = request.headers.get("x-forwarded-for");
	if (!rawXff) return null;
	const first = rawXff.split(",")[0]?.trim();
	return first || null;
}

async function readBoundedBodyBytes(
	request: Request,
	maxBytes: number,
): Promise<BoundedReadResult> {
	const body = request.body;
	if (!body) {
		return { ok: true, bytes: new Uint8Array(0) };
	}

	const reader = body.getReader();
	const chunks: Uint8Array[] = [];
	let totalBytes = 0;

	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value || value.byteLength === 0) continue;

			totalBytes += value.byteLength;
			if (totalBytes > maxBytes) {
				await reader.cancel().catch(() => {});
				return {
					ok: false,
					status: 413,
					message: "Request payload is too large.",
				};
			}
			chunks.push(value);
		}
	} catch {
		return { ok: false, status: 400, message: "Invalid request body." };
	}

	const merged = new Uint8Array(totalBytes);
	let offset = 0;
	for (const chunk of chunks) {
		merged.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return { ok: true, bytes: merged };
}

async function parseJsonSubmission(
	request: Request,
): Promise<ParsedBodyResult> {
	const read = await readBoundedBodyBytes(request, CONTACT_MAX_BODY_BYTES);
	if (!read.ok) {
		return read;
	}

	const rawText = new TextDecoder().decode(read.bytes);
	let parsed: unknown;
	try {
		parsed = JSON.parse(rawText);
	} catch {
		return { ok: false, status: 400, message: "Invalid JSON payload." };
	}

	if (!isPlainRecord(parsed)) {
		return { ok: false, status: 400, message: "Invalid JSON object payload." };
	}

	return {
		ok: true,
		data: {
			name: parsed.name,
			email: parsed.email,
			phone: parsed.phone,
			message: parsed.message,
			service: parsed.service,
			website: parsed.website,
			pagePath: parsed.pagePath,
			lang: parsed.lang,
			turnstileToken: parsed.turnstileToken ?? parsed["cf-turnstile-response"],
		},
	};
}

async function parseFormSubmission(
	request: Request,
	rawContentType: string,
): Promise<ParsedBodyResult> {
	const read = await readBoundedBodyBytes(request, CONTACT_MAX_BODY_BYTES);
	if (!read.ok) {
		return read;
	}

	let formData: Awaited<ReturnType<Request["formData"]>>;
	try {
		const boundedResponse = new Response(read.bytes, {
			headers: { "content-type": rawContentType },
		});
		formData = await boundedResponse.formData();
	} catch {
		return { ok: false, status: 400, message: "Invalid form payload." };
	}

	const fields: Record<string, string> = Object.create(null);
	for (const [key, value] of formData.entries()) {
		if (typeof value !== "string") {
			return {
				ok: false,
				status: 400,
				message: "File uploads are not supported.",
			};
		}
		// Never let a duplicate trailing empty honeypot value erase an earlier non-empty trap value
		if (key === "website" && fields.website && value.trim().length === 0) {
			continue;
		}
		fields[key] = value;
	}

	return {
		ok: true,
		data: {
			name: fields.name,
			email: fields.email,
			phone: fields.phone,
			message: fields.message,
			service: formData.getAll("service").length > 1 ? null : fields.service,
			website: fields.website,
			pagePath: fields.pagePath,
			lang: fields.lang,
			turnstileToken: fields.turnstileToken ?? fields["cf-turnstile-response"],
		},
	};
}

async function parseContactSubmission(
	request: Request,
): Promise<ParsedBodyResult> {
	const declaredBytes = readContentLengthBytes(request);
	if (declaredBytes !== null && declaredBytes > CONTACT_MAX_BODY_BYTES) {
		return { ok: false, status: 413, message: "Request payload is too large." };
	}

	const rawContentType = request.headers.get("content-type") ?? "";
	const contentType = rawContentType.toLowerCase();
	if (contentType.includes("application/json")) {
		return parseJsonSubmission(request);
	}
	if (
		contentType.includes("application/x-www-form-urlencoded") ||
		contentType.includes("multipart/form-data")
	) {
		return parseFormSubmission(request, rawContentType);
	}

	return {
		ok: false,
		status: 415,
		message:
			"Unsupported Content-Type. Use application/json or form submission.",
	};
}

function expectsJsonResponse(request: Request): boolean {
	const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
	const accept = (request.headers.get("accept") ?? "").toLowerCase();
	return (
		contentType.includes("application/json") ||
		accept.includes("application/json") ||
		!accept.includes("text/html")
	);
}

function resolvePostRedirectUrl(raw: RawContactSubmission): string {
	const rawPath = typeof raw.pagePath === "string" ? raw.pagePath.trim() : "";
	const basePath = FORM_REDIRECT_PAGES.has(rawPath) ? rawPath : "/work";
	const lang = resolveLang(typeof raw.lang === "string" ? raw.lang : undefined);
	const query = new URLSearchParams();
	if (lang === "en") query.set("lang", lang);
	query.set("contact", "sent");
	const service = findContactService(raw.service);
	if (service) query.set("service", service.id);
	return `${basePath}?${query}#contact`;
}

export async function handleContactSubmit(
	context: Context<{ Bindings: WebAppBindings }>,
): Promise<Response> {
	context.header("Cache-Control", NO_STORE_CACHE_CONTROL);
	const contactEnv = resolveContactEnv(context.env);
	const request = context.req.raw;

	if (!isAllowedContactOrigin(request, contactEnv.SITE_URL)) {
		const forbidden = buildForbiddenOriginOutcome(resolveHeaderLang(request));
		return context.json(forbidden.body, forbidden.status);
	}

	const parsed = await parseContactSubmission(request);
	if (!parsed.ok) {
		return context.json({ ok: false, message: parsed.message }, parsed.status);
	}

	const outcome = await submitContactInquiry({
		raw: parsed.data,
		contactEnv,
		remoteIp: extractClientIp(request),
	});

	if (outcome.status === 200 && !expectsJsonResponse(request)) {
		return context.redirect(resolvePostRedirectUrl(parsed.data), 303);
	}

	return context.json(outcome.body, outcome.status);
}
