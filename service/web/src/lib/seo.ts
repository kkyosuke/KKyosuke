import type { SupportedLang } from "../../../shared/lang";
import { joinUrlPath } from "../../../shared/url";
import { OG_IMAGE_PATH } from "../config/constants";
import { escapeHtml } from "./html";

export type SeoOgType = "website" | "profile" | "article";

export interface SeoAlternatePaths {
	ja: string;
	en: string;
	xDefault?: string;
}

export interface SeoMetaInput {
	title: string;
	description: string;
	lang: SupportedLang;
	siteUrl: string;
	canonicalPath?: string;
	alternatePaths?: SeoAlternatePaths;
	ogType?: SeoOgType;
	ogImagePath?: string;
	robots?: string;
	siteName?: string;
	jsonLd?: Record<string, unknown> | readonly Record<string, unknown>[];
}

export interface OgCardInput {
	title: string;
	subtitle?: string;
	badge?: string;
	pathLabel?: string;
	domain?: string;
}

const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;
const MAX_OG_TITLE_LENGTH = 84;
const MAX_OG_SUBTITLE_LENGTH = 140;
const MAX_OG_BADGE_LENGTH = 28;
const MAX_OG_PATH_LENGTH = 56;

// Strip XML 1.0 illegal C0/DEL control characters while keeping tabs and newlines for normalization
function stripXmlIllegalControlChars(input: string): string {
	let result = "";
	for (const ch of input) {
		const code = ch.codePointAt(0) ?? 0;
		if (
			code === 0x09 ||
			code === 0x0a ||
			code === 0x0d ||
			(code >= 0x20 && code !== 0x7f)
		) {
			result += ch;
		}
	}
	return result;
}

function sanitizeText(raw: string, maxLength: number): string {
	const bounded = raw.slice(0, maxLength * 8);
	const compact = stripXmlIllegalControlChars(bounded)
		.replace(/[\r\n\t]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	const chars = Array.from(compact);
	if (chars.length <= maxLength) {
		return compact;
	}
	return `${chars.slice(0, Math.max(1, maxLength - 1)).join("")}…`;
}

function charDisplayWidth(ch: string): number {
	const code = ch.codePointAt(0) ?? 0;
	return code > 0x2e7f ? 2 : 1;
}

function measureDisplayUnits(text: string): number {
	let total = 0;
	for (const ch of Array.from(text)) {
		total += charDisplayWidth(ch);
	}
	return total;
}

export function wrapSvgText(
	text: string,
	maxUnitsPerLine: number,
	maxLines: number,
): string[] {
	const clean = stripXmlIllegalControlChars(text)
		.replace(/[\r\n\t]+/g, " ")
		.trim();
	if (!clean || maxUnitsPerLine <= 0 || maxLines <= 0) {
		return [];
	}

	const lines: string[] = [];
	let current = "";
	let width = 0;

	const chars = Array.from(clean);
	for (let i = 0; i < chars.length; i++) {
		const ch = chars[i] ?? "";
		const cw = charDisplayWidth(ch);
		if (width + cw > maxUnitsPerLine && current.length > 0) {
			if (lines.length === maxLines - 1) {
				const trimmedChars = Array.from(current.trimEnd());
				lines.push(
					`${trimmedChars.slice(0, Math.max(1, trimmedChars.length - 1)).join("")}…`,
				);
				return lines;
			}
			lines.push(current.trimEnd());
			current = ch === " " ? "" : ch;
			width = ch === " " ? 0 : cw;
			continue;
		}
		if (current.length === 0 && ch === " ") {
			continue;
		}
		current += ch;
		width += cw;
	}
	if (current.trim().length > 0) {
		lines.push(current.trimEnd());
	}
	return lines;
}

export function serializeJsonLd(
	data: Record<string, unknown> | readonly Record<string, unknown>[],
): string {
	return JSON.stringify(data)
		.replace(/</g, "\\u003c")
		.replace(/>/g, "\\u003e")
		.replace(/&/g, "\\u0026")
		.replace(/\u2028/g, "\\u2028")
		.replace(/\u2029/g, "\\u2029");
}

export function buildOgImagePath(input: {
	title: string;
	subtitle?: string;
	badge?: string;
	pathLabel?: string;
}): string {
	const params = new URLSearchParams();
	const title = sanitizeText(input.title, MAX_OG_TITLE_LENGTH);
	if (title) params.set("title", title);
	if (input.subtitle) {
		const subtitle = sanitizeText(input.subtitle, MAX_OG_SUBTITLE_LENGTH);
		if (subtitle) params.set("subtitle", subtitle);
	}
	if (input.badge) {
		const badge = sanitizeText(input.badge, MAX_OG_BADGE_LENGTH);
		if (badge) params.set("badge", badge);
	}
	if (input.pathLabel) {
		const pathLabel = sanitizeText(input.pathLabel, MAX_OG_PATH_LENGTH);
		if (pathLabel) params.set("path", pathLabel);
	}
	const query = params.toString();
	return query ? `${OG_IMAGE_PATH}?${query}` : OG_IMAGE_PATH;
}

export function renderSeoHeadTags(meta: SeoMetaInput): string {
	const canonicalUrl = meta.canonicalPath
		? joinUrlPath(meta.siteUrl, meta.canonicalPath)
		: null;
	const ogImageUrl = joinUrlPath(
		meta.siteUrl,
		meta.ogImagePath ?? OG_IMAGE_PATH,
	);
	const ogType = meta.ogType ?? "website";
	const ogLocale = meta.lang === "en" ? "en_US" : "ja_JP";
	const ogAlternateLocale = meta.lang === "en" ? "ja_JP" : "en_US";
	const siteName = meta.siteName ?? "kyosuke.dev";

	const lines: string[] = [];
	if (meta.robots) {
		lines.push(`<meta name="robots" content="${escapeHtml(meta.robots)}" />`);
	}
	if (canonicalUrl) {
		lines.push(`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
	}

	if (meta.alternatePaths) {
		const jaUrl = joinUrlPath(meta.siteUrl, meta.alternatePaths.ja);
		const enUrl = joinUrlPath(meta.siteUrl, meta.alternatePaths.en);
		const xDefaultUrl = joinUrlPath(
			meta.siteUrl,
			meta.alternatePaths.xDefault ?? meta.alternatePaths.ja,
		);
		lines.push(
			`<link rel="alternate" hreflang="ja" href="${escapeHtml(jaUrl)}" />`,
		);
		lines.push(
			`<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
		);
		lines.push(
			`<link rel="alternate" hreflang="x-default" href="${escapeHtml(xDefaultUrl)}" />`,
		);
	}

	lines.push(
		`<meta property="og:type" content="${escapeHtml(ogType)}" />`,
		`<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
		`<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
		`<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
	);
	if (canonicalUrl) {
		lines.push(
			`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
		);
	}
	lines.push(
		`<meta property="og:locale" content="${ogLocale}" />`,
		`<meta property="og:locale:alternate" content="${ogAlternateLocale}" />`,
		`<meta property="og:image" content="${escapeHtml(ogImageUrl)}" />`,
		`<meta property="og:image:type" content="image/svg+xml" />`,
		`<meta property="og:image:width" content="${OG_IMAGE_WIDTH}" />`,
		`<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}" />`,
		`<meta name="twitter:card" content="summary_large_image" />`,
		`<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
		`<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
		`<meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />`,
	);

	if (meta.jsonLd) {
		lines.push(
			`<script type="application/ld+json">${serializeJsonLd(meta.jsonLd)}</script>`,
		);
	}

	return lines.map((line) => `\t${line}`).join("\n");
}

export function renderOgSvgCard(input: OgCardInput): string {
	const safeTitle =
		sanitizeText(input.title, MAX_OG_TITLE_LENGTH) || "kyosuke.dev";
	const safeSubtitle =
		sanitizeText(input.subtitle ?? "", MAX_OG_SUBTITLE_LENGTH) ||
		"Freeing people through systems and AI.";
	const safeBadge =
		sanitizeText(input.badge ?? "", MAX_OG_BADGE_LENGTH) || "NORMAL";
	const safePath =
		sanitizeText(input.pathLabel ?? "", MAX_OG_PATH_LENGTH) || "/";
	const safeDomain = sanitizeText(input.domain ?? "", 40) || "kyosuke.dev";

	const badgeWidth = Math.min(
		380,
		Math.max(120, Math.ceil(measureDisplayUnits(safeBadge) * 10.4 + 36)),
	);
	const cmdX = 92 + badgeWidth + 20;

	const titleLines = wrapSvgText(safeTitle, 32, 2);
	const subtitleLines = wrapSvgText(safeSubtitle, 62, 2);

	const titleSvg = titleLines
		.map(
			(line, idx) =>
				`<text x="92" y="${262 + idx * 62}" fill="#eae8e1" font-family="Plus Jakarta Sans, Noto Sans JP, sans-serif" font-size="46" font-weight="700">${escapeHtml(line)}</text>`,
		)
		.join("\n\t");

	const subtitleStartY = 262 + titleLines.length * 62 + 18;
	const subtitleSvg = subtitleLines
		.map(
			(line, idx) =>
				`<text x="92" y="${subtitleStartY + idx * 34}" fill="#a1a69f" font-family="Plus Jakarta Sans, Noto Sans JP, sans-serif" font-size="22" font-weight="400">${escapeHtml(line)}</text>`,
		)
		.join("\n\t");

	return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${OG_IMAGE_WIDTH}" height="${OG_IMAGE_HEIGHT}" viewBox="0 0 ${OG_IMAGE_WIDTH} ${OG_IMAGE_HEIGHT}" role="img" aria-label="${escapeHtml(safeTitle)}">
	<defs>
		<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#0d0f0e" />
			<stop offset="100%" stop-color="#131917" />
		</linearGradient>
		<radialGradient id="glow" cx="85%" cy="15%" r="55%">
			<stop offset="0%" stop-color="#57c596" stop-opacity="0.18" />
			<stop offset="100%" stop-color="#57c596" stop-opacity="0" />
		</radialGradient>
		<clipPath id="og-card-clip">
			<rect x="64" y="44" width="1064" height="542" />
		</clipPath>
		<clipPath id="og-badge-clip">
			<rect x="92" y="138" width="${badgeWidth}" height="34" rx="6" />
		</clipPath>
	</defs>
	<rect width="${OG_IMAGE_WIDTH}" height="${OG_IMAGE_HEIGHT}" fill="url(#bg)" />
	<rect width="${OG_IMAGE_WIDTH}" height="${OG_IMAGE_HEIGHT}" fill="url(#glow)" />
	<rect x="44" y="44" width="1112" height="542" rx="16" fill="#0a0c0b" stroke="#57c596" stroke-opacity="0.32" stroke-width="1.5" />
	<path d="M44 60 A16 16 0 0 1 60 44 H1140 A16 16 0 0 1 1156 60 V98 H44 Z" fill="#161a18" />
	<line x1="44" y1="98" x2="1156" y2="98" stroke="#eae8e1" stroke-opacity="0.12" stroke-width="1" />
	<circle cx="76" cy="71" r="6" fill="#e06c75" />
	<circle cx="98" cy="71" r="6" fill="#e2a44d" />
	<circle cx="120" cy="71" r="6" fill="#57c596" />
	<g clip-path="url(#og-card-clip)">
		<text x="150" y="76" fill="#a1a69f" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16">${escapeHtml(safeDomain)} — ${escapeHtml(safePath)}</text>
		<rect x="92" y="138" width="${badgeWidth}" height="34" rx="6" fill="#57c596" fill-opacity="0.16" stroke="#57c596" stroke-opacity="0.45" />
		<text x="110" y="160" clip-path="url(#og-badge-clip)" fill="#57c596" font-family="JetBrains Mono, ui-monospace, monospace" font-size="16" font-weight="700">${escapeHtml(safeBadge)}</text>
		<text x="${cmdX}" y="160" fill="#e2a44d" font-family="JetBrains Mono, ui-monospace, monospace" font-size="17">$ open ${escapeHtml(safePath)}</text>
		${titleSvg}
		${subtitleSvg}
	</g>
	<line x1="92" y1="510" x2="1108" y2="510" stroke="#eae8e1" stroke-opacity="0.12" stroke-width="1" />
	<text x="92" y="550" fill="#57c596" font-family="JetBrains Mono, ui-monospace, monospace" font-size="20" font-weight="700">&gt;_ ${escapeHtml(safeDomain)}</text>
	<text x="1108" y="550" text-anchor="end" fill="#a1a69f" font-family="JetBrains Mono, ui-monospace, monospace" font-size="18">@kkyosuke · Terminal Craft · Tokyo</text>
</svg>`;
}
