import { normalizeTextAsset } from "../../../shared/text-asset";
import stylesCss from "./styles.css" with { type: "text" };

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Deterministic FNV-1a 32-bit hash for automatic CSS cache-busting on deploy.
 */
export function hashContent(input: string): string {
	let hash = FNV_OFFSET_BASIS;
	for (let index = 0; index < input.length; index++) {
		hash ^= input.charCodeAt(index);
		hash = Math.imul(hash, FNV_PRIME);
	}
	return (hash >>> 0).toString(36);
}

export const FAVICON_SVG =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0d0f0e"/><rect x="1.5" y="1.5" width="29" height="29" rx="4.5" fill="none" stroke="#57c596" stroke-opacity="0.5"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#57c596" font-family="monospace" font-weight="700" font-size="16">&gt;_</text></svg>';

export const FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;

export const STYLES_CSS = normalizeTextAsset(stylesCss);
export const STYLES_VERSION = hashContent(STYLES_CSS);
export const STYLES_HREF = `/styles.css?v=${STYLES_VERSION}`;
