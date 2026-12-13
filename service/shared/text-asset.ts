/**
 * Normalizes static text assets imported with `{ type: "text" }` across
 * Bun and Cloudflare Workers bundlers (which may expose a raw string or
 * `{ default: string }`).
 */
export function normalizeTextAsset(asset: unknown): string {
	if (typeof asset === "string") {
		return asset;
	}
	if (
		asset !== null &&
		typeof asset === "object" &&
		"default" in asset &&
		typeof (asset as { default?: unknown }).default === "string"
	) {
		return (asset as { default: string }).default;
	}
	return String(asset);
}
