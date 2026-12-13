import {
	HTML_PUBLIC_CACHE_CONTROL,
	PRIVATE_NO_STORE_CACHE_CONTROL,
} from "../config/constants";

export interface CspOptions {
	allowTurnstile?: boolean;
}

const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
const GOOGLE_FONTS_STYLE_ORIGIN = "https://fonts.googleapis.com";
const GOOGLE_FONTS_FONT_ORIGIN = "https://fonts.gstatic.com";

export const BASE_SECURITY_HEADERS: Readonly<Record<string, string>> = {
	"X-Content-Type-Options": "nosniff",
	"X-Frame-Options": "DENY",
	"Referrer-Policy": "strict-origin-when-cross-origin",
	"Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

/**
 * Builds a strict Content-Security-Policy header without `'unsafe-inline'` or
 * `'unsafe-eval'` in `script-src`. Turnstile origin is only granted on pages
 * where Turnstile is actively rendered.
 */
export function buildContentSecurityPolicy(options: CspOptions = {}): string {
	const scriptSrc = options.allowTurnstile
		? `'self' ${TURNSTILE_ORIGIN}`
		: "'self'";
	const connectSrc = options.allowTurnstile
		? `'self' ${TURNSTILE_ORIGIN}`
		: "'self'";
	const frameSrc = options.allowTurnstile ? TURNSTILE_ORIGIN : "'none'";

	return [
		"default-src 'self'",
		`script-src ${scriptSrc}`,
		`style-src 'self' 'unsafe-inline' ${GOOGLE_FONTS_STYLE_ORIGIN}`,
		`font-src 'self' ${GOOGLE_FONTS_FONT_ORIGIN} data:`,
		"img-src 'self' data: https:",
		`connect-src ${connectSrc}`,
		`frame-src ${frameSrc}`,
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		"frame-ancestors 'none'",
	].join("; ");
}

export function resolveHtmlCacheControl(isPrivate: boolean): string {
	return isPrivate ? PRIVATE_NO_STORE_CACHE_CONTROL : HTML_PUBLIC_CACHE_CONTROL;
}
