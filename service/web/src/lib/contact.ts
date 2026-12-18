import {
	DEFAULT_LANG,
	type LocalizedText,
	resolveLang,
	type SupportedLang,
} from "../../../shared/lang";
import {
	CONTACT_EMAIL,
	CONTACT_EMAIL_MAX_LENGTH,
	CONTACT_MESSAGE_MAX_LENGTH,
	CONTACT_MESSAGE_MIN_LENGTH,
	CONTACT_NAME_MAX_LENGTH,
	CONTACT_PHONE_MAX_LENGTH,
	TURNSTILE_VERIFY_URL,
} from "../config/constants";
import {
	type ContactService,
	findContactService,
} from "../config/contact-services";
import type { ContactEmailPayload, ResolvedContactEnv } from "../config/env";
import { escapeHtml } from "./html";

export type ContactFieldName =
	| "name"
	| "email"
	| "phone"
	| "message"
	| "service"
	| "turnstileToken";

export interface RawContactSubmission {
	name?: unknown;
	email?: unknown;
	phone?: unknown;
	message?: unknown;
	service?: unknown;
	website?: unknown;
	turnstileToken?: unknown;
	pagePath?: unknown;
	lang?: unknown;
}

export interface ValidatedContactInput {
	name: string;
	email: string;
	phone: string;
	message: string;
	service?: ContactService;
	pagePath: string;
	lang: SupportedLang;
}

export type ContactValidationResult =
	| { ok: true; isSpamTrap: true; lang: SupportedLang }
	| { ok: true; isSpamTrap: false; data: ValidatedContactInput }
	| {
			ok: false;
			lang: SupportedLang;
			fieldErrors: Partial<Record<ContactFieldName, LocalizedText>>;
	  };

export interface ContactSubmitResponseBody {
	ok: boolean;
	message: string;
	fieldErrors?: Partial<Record<ContactFieldName, string>>;
}

export interface ContactSubmitOutcome {
	status: 200 | 400 | 403 | 429 | 502 | 503;
	body: ContactSubmitResponseBody;
}

const EMAIL_LOCAL_MAX_LENGTH = 64;
const PHONE_MIN_DIGITS = 6;
const PHONE_MAX_DIGITS = 20;
const SUBJECT_NAME_MAX_CODEPOINTS = 80;
const TURNSTILE_TIMEOUT_MS = 5_000;

const EMAIL_LOCAL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const EMAIL_DOMAIN_LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const PHONE_ALLOWED_CHARS_RE = /^[0-9+\-()\s]+$/;
const SAFE_PAGE_PATH_RE = /^\/[A-Za-z0-9/_-]{0,64}$/;

const MESSAGES = {
	sent: {
		ja: "お問い合わせを受け付けました。内容を確認のうえ折り返しご連絡いたします。",
		en: "Your inquiry has been sent. I will review it and get back to you soon.",
	},
	forbiddenOrigin: {
		ja: "不正な送信元からのリクエストのため処理を中断しました。",
		en: "Request rejected due to an invalid origin.",
	},
	validationFailed: {
		ja: "入力内容をご確認のうえ、必須項目を正しく入力してください。",
		en: "Please check the highlighted fields and try again.",
	},
	turnstileFailed: {
		ja: "ボット対策の確認に失敗しました。ページを再読み込みして再度お試しください。",
		en: "Verification failed. Please reload the page and try again.",
	},
	unavailable: {
		ja: `現在フォーム送信の設定を準備中です。お手数ですが ${CONTACT_EMAIL} へ直接メールをお送りください。`,
		en: `The contact form is temporarily unavailable. Please email ${CONTACT_EMAIL} directly.`,
	},
	rateLimited: {
		ja: `送信が集中しています。少し時間をおいて再度お試しいただくか、${CONTACT_EMAIL} へ直接ご連絡ください。`,
		en: `Too many requests right now. Please try again shortly or email ${CONTACT_EMAIL} directly.`,
	},
	deliveryFailed: {
		ja: `メール送信に失敗しました。時間をおいて再度お試しいただくか、${CONTACT_EMAIL} へ直接ご連絡ください。`,
		en: `Failed to send your message. Please try again later or email ${CONTACT_EMAIL} directly.`,
	},
} as const satisfies Record<string, LocalizedText>;

const FIELD_ERRORS = {
	nameRequired: {
		ja: "お名前を入力してください。",
		en: "Please enter your name.",
	},
	nameInvalid: {
		ja: `お名前は ${CONTACT_NAME_MAX_LENGTH} 文字以内（改行不可）で入力してください。`,
		en: `Name must be ${CONTACT_NAME_MAX_LENGTH} characters or fewer on a single line.`,
	},
	emailRequired: {
		ja: "メールアドレスを入力してください。",
		en: "Please enter your email address.",
	},
	emailInvalid: {
		ja: "正しいメールアドレス形式で入力してください。",
		en: "Please enter a valid email address.",
	},
	phoneInvalid: {
		ja: "電話番号は数字・ハイフン・+・() の形式で正しく入力してください。",
		en: "Please enter a valid phone number (digits, +, -, parentheses, and spaces).",
	},
	messageRequired: {
		ja: "要件を入力してください。",
		en: "Please enter your inquiry details.",
	},
	messageTooShort: {
		ja: `要件は ${CONTACT_MESSAGE_MIN_LENGTH} 文字以上で入力してください。`,
		en: `Please enter at least ${CONTACT_MESSAGE_MIN_LENGTH} characters.`,
	},
	messageInvalid: {
		ja: `要件は ${CONTACT_MESSAGE_MAX_LENGTH} 文字以内で入力してください。`,
		en: `Inquiry details must be ${CONTACT_MESSAGE_MAX_LENGTH} characters or fewer.`,
	},
	serviceInvalid: {
		ja: "一覧から対象サービスを選んでください。",
		en: "Select a service from the list.",
	},
	turnstileRequired: {
		ja: "認証チェックを完了してから送信してください。",
		en: "Please complete the verification check before submitting.",
	},
} as const satisfies Record<string, LocalizedText>;

function asString(value: unknown): string {
	return typeof value === "string" ? value : "";
}

function pickLocalized(text: LocalizedText, lang: SupportedLang): string {
	return lang === "en" ? text.en : text.ja;
}

function hasDisallowedControlChar(
	value: string,
	allowNewlineAndTab: boolean,
): boolean {
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		if (code === 0x7f) return true;
		if (code <= 0x1f) {
			if (allowNewlineAndTab && (code === 0x09 || code === 0x0a)) {
				continue;
			}
			return true;
		}
	}
	return false;
}

export function isValidEmailAddress(raw: string): boolean {
	if (
		raw.length > CONTACT_EMAIL_MAX_LENGTH ||
		hasDisallowedControlChar(raw, false) ||
		/\s/.test(raw)
	) {
		return false;
	}

	const atIndex = raw.indexOf("@");
	if (atIndex <= 0 || atIndex !== raw.lastIndexOf("@")) {
		return false;
	}

	const local = raw.slice(0, atIndex);
	const domain = raw.slice(atIndex + 1);
	if (
		local.length > EMAIL_LOCAL_MAX_LENGTH ||
		local.startsWith(".") ||
		local.endsWith(".") ||
		local.includes("..") ||
		!EMAIL_LOCAL_RE.test(local)
	) {
		return false;
	}

	const labels = domain.split(".");
	if (labels.length < 2) {
		return false;
	}
	const tld = labels[labels.length - 1] ?? "";
	if (tld.length < 2 || !/^[A-Za-z]{2,}$/.test(tld)) {
		return false;
	}

	return labels.every((label) => EMAIL_DOMAIN_LABEL_RE.test(label));
}

export function isValidOptionalPhone(raw: string): boolean {
	if (raw.length === 0) return true;
	if (
		raw.length > CONTACT_PHONE_MAX_LENGTH ||
		hasDisallowedControlChar(raw, false) ||
		!PHONE_ALLOWED_CHARS_RE.test(raw)
	) {
		return false;
	}
	const digitCount = raw.replace(/[^0-9]/g, "").length;
	return digitCount >= PHONE_MIN_DIGITS && digitCount <= PHONE_MAX_DIGITS;
}

function normalizePagePath(raw: unknown): string {
	const value = asString(raw).trim();
	return SAFE_PAGE_PATH_RE.test(value) ? value : "/work";
}

export function validateContactInput(
	raw: RawContactSubmission,
): ContactValidationResult {
	const lang = resolveLang(asString(raw.lang) || DEFAULT_LANG);

	// Honeypot trap: bots that fill hidden fields get silently ignored with zero side effects
	if (asString(raw.website).trim().length > 0) {
		return { ok: true, isSpamTrap: true, lang };
	}

	const name = asString(raw.name).trim();
	const email = asString(raw.email).trim();
	const phone = asString(raw.phone).trim();
	const message = asString(raw.message).replace(/\r\n?/g, "\n").trim();

	const fieldErrors: Partial<Record<ContactFieldName, LocalizedText>> = {};

	if (name.length === 0) {
		fieldErrors.name = FIELD_ERRORS.nameRequired;
	} else if (
		name.length > CONTACT_NAME_MAX_LENGTH ||
		hasDisallowedControlChar(name, false)
	) {
		fieldErrors.name = FIELD_ERRORS.nameInvalid;
	}

	if (email.length === 0) {
		fieldErrors.email = FIELD_ERRORS.emailRequired;
	} else if (!isValidEmailAddress(email)) {
		fieldErrors.email = FIELD_ERRORS.emailInvalid;
	}

	if (!isValidOptionalPhone(phone)) {
		fieldErrors.phone = FIELD_ERRORS.phoneInvalid;
	}

	if (message.length === 0) {
		fieldErrors.message = FIELD_ERRORS.messageRequired;
	} else if (message.length < CONTACT_MESSAGE_MIN_LENGTH) {
		fieldErrors.message = FIELD_ERRORS.messageTooShort;
	} else if (
		message.length > CONTACT_MESSAGE_MAX_LENGTH ||
		hasDisallowedControlChar(message, true)
	) {
		fieldErrors.message = FIELD_ERRORS.messageInvalid;
	}

	const service = findContactService(raw.service);
	if (raw.service !== undefined && raw.service !== "" && !service) {
		fieldErrors.service = FIELD_ERRORS.serviceInvalid;
	}

	if (Object.keys(fieldErrors).length > 0) {
		return { ok: false, lang, fieldErrors };
	}

	return {
		ok: true,
		isSpamTrap: false,
		data: {
			name,
			email,
			phone,
			message,
			...(service ? { service: service.id } : {}),
			pagePath: normalizePagePath(raw.pagePath),
			lang,
		},
	};
}

function tryExtractOrigin(rawUrl: string): string | null {
	try {
		const parsed = new URL(rawUrl);
		return parsed.origin === "null" ? null : parsed.origin;
	} catch {
		return null;
	}
}

export function isAllowedContactOrigin(
	request: Request,
	siteUrl: string,
): boolean {
	const fetchSite = (request.headers.get("sec-fetch-site") ?? "")
		.trim()
		.toLowerCase();
	if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
		return false;
	}

	const allowedOrigins = new Set<string>();
	const configuredOrigin = tryExtractOrigin(siteUrl);
	if (configuredOrigin) allowedOrigins.add(configuredOrigin);
	const requestOrigin = tryExtractOrigin(request.url);
	if (requestOrigin) allowedOrigins.add(requestOrigin);

	const originHeader = request.headers.get("origin");
	if (originHeader !== null) {
		const parsed = tryExtractOrigin(originHeader);
		return parsed !== null && allowedOrigins.has(parsed);
	}

	const refererHeader = request.headers.get("referer");
	if (refererHeader !== null) {
		const parsed = tryExtractOrigin(refererHeader);
		return parsed !== null && allowedOrigins.has(parsed);
	}

	return true;
}

export function buildForbiddenOriginOutcome(
	lang: SupportedLang,
): ContactSubmitOutcome {
	return {
		status: 403,
		body: {
			ok: false,
			message: pickLocalized(MESSAGES.forbiddenOrigin, lang),
		},
	};
}

function truncateCodePoints(value: string, maxCodePoints: number): string {
	const chars = Array.from(value);
	if (chars.length <= maxCodePoints) {
		return value;
	}
	return `${chars.slice(0, maxCodePoints).join("")}...`;
}

function encodeMailtoHref(email: string): string {
	return escapeHtml(encodeURIComponent(email).replace(/%40/g, "@"));
}

export function buildContactEmailPayload(
	input: ValidatedContactInput,
	options: {
		senderEmail: string;
		recipientEmail: string;
		sentAt?: Date;
	},
): ContactEmailPayload {
	const safeNameForSubject = truncateCodePoints(
		input.name,
		SUBJECT_NAME_MAX_CODEPOINTS,
	);
	const sentAtIso = (options.sentAt ?? new Date()).toISOString();
	const phoneDisplay = input.phone || "未入力 / Not provided";
	const serviceLabel = findContactService(input.service)?.label[input.lang];
	const subject = `[kyosuke.dev] お問い合わせ: ${safeNameForSubject}`;

	const text = [
		"kyosuke.dev のお問い合わせフォームからメッセージが届きました。",
		"",
		`お名前: ${input.name}`,
		`メールアドレス: ${input.email}`,
		`電話番号: ${phoneDisplay}`,
		...(serviceLabel ? [`対象サービス / Service: ${serviceLabel}`] : []),
		`送信元ページ: ${input.pagePath} (${input.lang})`,
		`受信日時 (UTC): ${sentAtIso}`,
		"",
		"--- 要件 ---",
		input.message,
	].join("\n");

	const escapedMessageHtml = escapeHtml(input.message).replace(/\n/g, "<br />");
	const html = [
		"<!DOCTYPE html>",
		"<html><body style=\"font-family: -apple-system, BlinkMacSystemFont, 'Noto Sans JP', sans-serif; color: #171a18; line-height: 1.7;\">",
		'<h2 style="margin: 0 0 12px; font-size: 18px;">kyosuke.dev お問い合わせ</h2>',
		'<table style="border-collapse: collapse; width: 100%; max-width: 640px; margin-bottom: 16px;">',
		`<tr><th style="text-align: left; padding: 8px; border-bottom: 1px solid #ddd; width: 140px;">お名前</th><td style="padding: 8px; border-bottom: 1px solid #ddd;">${escapeHtml(input.name)}</td></tr>`,
		`<tr><th style="text-align: left; padding: 8px; border-bottom: 1px solid #ddd;">メールアドレス</th><td style="padding: 8px; border-bottom: 1px solid #ddd;"><a href="mailto:${encodeMailtoHref(input.email)}">${escapeHtml(input.email)}</a></td></tr>`,
		`<tr><th style="text-align: left; padding: 8px; border-bottom: 1px solid #ddd;">電話番号</th><td style="padding: 8px; border-bottom: 1px solid #ddd;">${escapeHtml(phoneDisplay)}</td></tr>`,
		...(serviceLabel
			? [
					`<tr><th style="text-align: left; padding: 8px; border-bottom: 1px solid #ddd;">対象サービス / Service</th><td style="padding: 8px; border-bottom: 1px solid #ddd;">${escapeHtml(serviceLabel)}</td></tr>`,
				]
			: []),
		`<tr><th style="text-align: left; padding: 8px; border-bottom: 1px solid #ddd;">送信元</th><td style="padding: 8px; border-bottom: 1px solid #ddd;">${escapeHtml(input.pagePath)} (${escapeHtml(input.lang)}) / ${escapeHtml(sentAtIso)}</td></tr>`,
		"</table>",
		'<div style="padding: 14px 16px; background: #f5f4ee; border: 1px solid #ddd; border-radius: 6px; max-width: 640px;">',
		`<p style="margin: 0;">${escapedMessageHtml}</p>`,
		"</div>",
		"</body></html>",
	].join("\n");

	return {
		from: {
			name: "kyosuke.dev Contact Form",
			email: options.senderEmail,
		},
		to: options.recipientEmail,
		replyTo: input.email,
		subject,
		text,
		html,
	};
}

export type FetchLike = (
	input: string,
	init?: RequestInit,
) => Promise<Response>;

export async function verifyTurnstileToken(params: {
	token: string;
	secretKey: string;
	remoteIp?: string | null;
	fetchImpl?: FetchLike;
}): Promise<boolean> {
	const trimmedToken = params.token.trim();
	if (trimmedToken.length === 0) {
		return false;
	}

	const body = new URLSearchParams();
	body.set("secret", params.secretKey);
	body.set("response", trimmedToken);
	if (params.remoteIp) {
		body.set("remoteip", params.remoteIp);
	}

	const doFetch = params.fetchImpl ?? globalThis.fetch;
	const signal =
		typeof AbortSignal !== "undefined" &&
		typeof AbortSignal.timeout === "function"
			? AbortSignal.timeout(TURNSTILE_TIMEOUT_MS)
			: undefined;

	try {
		const res = await doFetch(TURNSTILE_VERIFY_URL, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: body.toString(),
			signal,
		});
		if (!res.ok) {
			return false;
		}
		const data = (await res.json()) as { success?: unknown };
		return data.success === true;
	} catch {
		return false;
	}
}

function readEmailErrorCode(error: unknown): string | undefined {
	if (error instanceof Error && "code" in error) {
		const code = (error as { code?: unknown }).code;
		return typeof code === "string" ? code : undefined;
	}
	return undefined;
}

function localizeFieldErrors(
	fieldErrors: Partial<Record<ContactFieldName, LocalizedText>>,
	lang: SupportedLang,
): Partial<Record<ContactFieldName, string>> {
	const localized: Partial<Record<ContactFieldName, string>> = {};
	for (const [key, value] of Object.entries(fieldErrors)) {
		if (value) {
			localized[key as ContactFieldName] = pickLocalized(value, lang);
		}
	}
	return localized;
}

async function verifyTurnstileIfConfigured(params: {
	secretKey?: string;
	token: string;
	lang: SupportedLang;
	remoteIp?: string | null;
	fetchImpl?: FetchLike;
}): Promise<ContactSubmitOutcome | null> {
	if (!params.secretKey) {
		return null;
	}

	if (params.token.trim().length === 0) {
		return {
			status: 400,
			body: {
				ok: false,
				message: pickLocalized(MESSAGES.validationFailed, params.lang),
				fieldErrors: {
					turnstileToken: pickLocalized(
						FIELD_ERRORS.turnstileRequired,
						params.lang,
					),
				},
			},
		};
	}

	const verified = await verifyTurnstileToken({
		token: params.token,
		secretKey: params.secretKey,
		remoteIp: params.remoteIp,
		fetchImpl: params.fetchImpl,
	});
	if (!verified) {
		return {
			status: 400,
			body: {
				ok: false,
				message: pickLocalized(MESSAGES.turnstileFailed, params.lang),
				fieldErrors: {
					turnstileToken: pickLocalized(MESSAGES.turnstileFailed, params.lang),
				},
			},
		};
	}

	return null;
}

async function deliverContactEmail(params: {
	data: ValidatedContactInput;
	contactEnv: ResolvedContactEnv;
	sentAt?: Date;
}): Promise<ContactSubmitOutcome> {
	const { data, contactEnv, sentAt } = params;
	if (
		!contactEnv.EMAIL ||
		!isValidEmailAddress(contactEnv.CONTACT_SENDER_EMAIL) ||
		!isValidEmailAddress(contactEnv.CONTACT_RECIPIENT_EMAIL)
	) {
		return {
			status: 503,
			body: {
				ok: false,
				message: pickLocalized(MESSAGES.unavailable, data.lang),
			},
		};
	}

	const payload = buildContactEmailPayload(data, {
		senderEmail: contactEnv.CONTACT_SENDER_EMAIL,
		recipientEmail: contactEnv.CONTACT_RECIPIENT_EMAIL,
		sentAt,
	});

	try {
		await contactEnv.EMAIL.send(payload);
		return {
			status: 200,
			body: {
				ok: true,
				message: pickLocalized(MESSAGES.sent, data.lang),
			},
		};
	} catch (error) {
		const code = readEmailErrorCode(error);
		console.error("[Web] Contact email send failed:", code ?? "UNKNOWN_ERROR");
		if (code === "E_RATE_LIMIT_EXCEEDED" || code === "E_DAILY_LIMIT_EXCEEDED") {
			return {
				status: 429,
				body: {
					ok: false,
					message: pickLocalized(MESSAGES.rateLimited, data.lang),
				},
			};
		}
		return {
			status: 502,
			body: {
				ok: false,
				message: pickLocalized(MESSAGES.deliveryFailed, data.lang),
			},
		};
	}
}

export async function submitContactInquiry(params: {
	raw: RawContactSubmission;
	contactEnv: ResolvedContactEnv;
	remoteIp?: string | null;
	fetchImpl?: FetchLike;
	sentAt?: Date;
}): Promise<ContactSubmitOutcome> {
	const validation = validateContactInput(params.raw);
	if (!validation.ok) {
		return {
			status: 400,
			body: {
				ok: false,
				message: pickLocalized(MESSAGES.validationFailed, validation.lang),
				fieldErrors: localizeFieldErrors(
					validation.fieldErrors,
					validation.lang,
				),
			},
		};
	}

	if (validation.isSpamTrap) {
		return {
			status: 200,
			body: {
				ok: true,
				message: pickLocalized(MESSAGES.sent, validation.lang),
			},
		};
	}

	const turnstileFailure = await verifyTurnstileIfConfigured({
		secretKey: params.contactEnv.TURNSTILE_SECRET_KEY,
		token: asString(params.raw.turnstileToken),
		lang: validation.data.lang,
		remoteIp: params.remoteIp,
		fetchImpl: params.fetchImpl,
	});
	if (turnstileFailure) {
		return turnstileFailure;
	}

	return deliverContactEmail({
		data: validation.data,
		contactEnv: params.contactEnv,
		sentAt: params.sentAt,
	});
}
