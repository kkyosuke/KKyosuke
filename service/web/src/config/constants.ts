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
export const CONTACT_API_PATH = "/api/contact";
export const CONTACT_MAX_BODY_BYTES = 32 * 1024;
export const CONTACT_NAME_MAX_LENGTH = 100;
export const CONTACT_EMAIL_MAX_LENGTH = 254;
export const CONTACT_PHONE_MAX_LENGTH = 40;
export const CONTACT_MESSAGE_MIN_LENGTH = 10;
export const CONTACT_MESSAGE_MAX_LENGTH = 4000;
export const TURNSTILE_VERIFY_URL =
	"https://challenges.cloudflare.com/turnstile/v0/siteverify";

export { DEFAULT_MCP_URL, DEFAULT_SITE_URL };
