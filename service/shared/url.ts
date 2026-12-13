export const DEFAULT_SITE_DOMAIN = "kyosuke.dev";
export const DEFAULT_SITE_URL = `https://${DEFAULT_SITE_DOMAIN}`;
export const DEFAULT_DOCS_URL = `${DEFAULT_SITE_URL}/docs`;
export const DEFAULT_MCP_DOMAIN = "mcp.kyosuke.dev";
export const DEFAULT_MCP_URL = `https://${DEFAULT_MCP_DOMAIN}`;
export const GITHUB_PROFILE_URL = "https://github.com/kkyosuke";
export const GITHUB_REPO_URL = `${GITHUB_PROFILE_URL}/KKyosuke`;

export function stripTrailingSlashes(url: string): string {
	return url.replace(/\/+$/, "");
}

export function joinUrlPath(baseUrl: string, path: string): string {
	const normalizedBase = stripTrailingSlashes(baseUrl);
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;
	return `${normalizedBase}${normalizedPath}`;
}
