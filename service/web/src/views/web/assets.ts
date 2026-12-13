import jikuCssAsset from "../../generated/jiku.css" with { type: "text" };
import jikuRuntimeAsset from "../../generated/jiku-runtime.txt" with {
	type: "text",
};
import stylesCss from "./styles.css" with { type: "text" };

function normalizeTextAsset(asset: unknown): string {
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
 * Deterministic FNV-1a 32-bit hash for automatic asset cache-busting on deploy.
 */
function hashContent(input: string): string {
	let hash = 0x811c9dc5;
	for (let i = 0; i < input.length; i++) {
		hash ^= input.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(36);
}

export const STYLES_CSS = normalizeTextAsset(stylesCss);
export const STYLES_VERSION = hashContent(STYLES_CSS);
export const STYLES_HREF = `/styles.css?v=${STYLES_VERSION}`;

export const JIKU_CSS = normalizeTextAsset(jikuCssAsset);
export const JIKU_CSS_VERSION = hashContent(JIKU_CSS);
export const JIKU_CSS_HREF = `/jiku.css?v=${JIKU_CSS_VERSION}`;

export const JIKU_RUNTIME_JS = normalizeTextAsset(jikuRuntimeAsset);
export const JIKU_RUNTIME_VERSION = hashContent(JIKU_RUNTIME_JS);
export const JIKU_RUNTIME_HREF = `/jiku-runtime.js?v=${JIKU_RUNTIME_VERSION}`;
