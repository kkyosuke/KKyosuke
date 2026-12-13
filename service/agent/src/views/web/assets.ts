import stylesCss from "./styles.css" with { type: "text" };

function normalizeCss(asset: unknown): string {
	if (typeof asset === "string") {
		return asset;
	}
	if (
		asset &&
		typeof asset === "object" &&
		"default" in asset &&
		typeof (asset as { default?: unknown }).default === "string"
	) {
		return (asset as { default: string }).default;
	}
	return String(asset);
}

/**
 * Deterministic FNV-1a 32-bit hash for automatic CSS cache-busting on deploy.
 */
function hashContent(input: string): string {
	let hash = 0x811c9dc5;
	for (let i = 0; i < input.length; i++) {
		hash ^= input.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(36);
}

export const STYLES_CSS = normalizeCss(stylesCss);
export const STYLES_VERSION = hashContent(STYLES_CSS);
export const STYLES_HREF = `/styles.css?v=${STYLES_VERSION}`;
