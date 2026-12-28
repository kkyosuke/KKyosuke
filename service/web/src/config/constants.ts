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
export const HTML_PUBLIC_CACHE_CONTROL =
	"public, max-age=60, s-maxage=300, stale-while-revalidate=600";
export const DISCOVERY_CACHE_CONTROL = "public, max-age=3600";
export const OG_IMAGE_CACHE_CONTROL = "public, max-age=86400";
export const NO_STORE_CACHE_CONTROL = "no-store";
export const PRIVATE_NO_STORE_CACHE_CONTROL = "private, no-store";

export const BOOT_JS_PATH = "/boot.js";
export const VIM_APP_JS_PATH = "/vim-app.js";
export const VIM_INDEX_JSON_PATH = "/vim-index.json";
export const HERO_SPOTLIGHT_JS_PATH = "/hero-spotlight.js";
export const CONTACT_FORM_JS_PATH = "/contact-form.js";
export const NOT_FOUND_JS_PATH = "/not-found.js";
export const OG_IMAGE_PATH = "/og.svg";

export const PERSONAL_BRAND_NAME = "KYOSUKE FACTORY";
export const ACCELHACK_URL = "https://www.accelhack.com";
export const CONTACT_EMAIL = `contact@${DEFAULT_SITE_DOMAIN}`;
export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`;
export const CONTACT_PAGE_PATH = "/about#contact";
export const LEGAL_PATH = "/legal";
export const TERMS_PATH = "/terms";
export const PRIVACY_PATH = "/privacy";
export const SECURITY_PATH = "/security";
export const SECURITY_TXT_PATH = "/.well-known/security.txt";
export const SECURITY_TXT_EXPIRES = "2027-12-27T23:59:59Z";
export const CONTACT_API_PATH = "/api/contact";
export const CONTACT_MAX_BODY_BYTES = 32 * 1024;
export const CONTACT_NAME_MAX_LENGTH = 100;
export const CONTACT_EMAIL_MAX_LENGTH = 254;
export const CONTACT_PHONE_MAX_LENGTH = 40;
export const CONTACT_MESSAGE_MIN_LENGTH = 10;
export const CONTACT_MESSAGE_MAX_LENGTH = 4000;
export const TURNSTILE_VERIFY_URL =
	"https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const COLOR_SCHEME_THEMES = {
	"graphite-dark": "dark",
	"terminal-paper": "light",
	everforest: "dark",
	kanagawa: "dark",
	"amber-crt": "dark",
} as const;

export { DEFAULT_MCP_URL, DEFAULT_SITE_URL };
