import {
	DEFAULT_MCP_URL,
	DEFAULT_SITE_DOMAIN,
	DEFAULT_SITE_URL,
} from "../../../shared/url";

export const WEB_SERVICE_NAME = "kyosuke-dev";
export const ASSET_IMMUTABLE_CACHE_CONTROL =
	"public, max-age=31536000, immutable";
export const ASSET_REVALIDATE_CACHE_CONTROL =
	"public, max-age=300, must-revalidate";
export const FAVICON_CACHE_CONTROL = "public, max-age=86400";
export const ACCELHACK_URL = "https://www.accelhack.com";
export const CONTACT_EMAIL = `contact@${DEFAULT_SITE_DOMAIN}`;
export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`;

export { DEFAULT_MCP_URL, DEFAULT_SITE_URL };
