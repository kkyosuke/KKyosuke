import { normalizeTextAsset } from "../../../shared/text-asset";
import {
	BOOT_JS_PATH,
	COLOR_SCHEME_THEMES,
	CONTACT_FORM_JS_PATH,
	HERO_SPOTLIGHT_JS_PATH,
	NOT_FOUND_JS_PATH,
	VIM_APP_JS_PATH,
	VIM_INDEX_JSON_PATH,
} from "../config/constants";
import jikuCssRaw from "../generated/jiku.css" with { type: "text" };
import jikuRuntimeRaw from "../generated/jiku-runtime.txt" with {
	type: "text",
};
import { buildContactFormJs } from "./contact-form";
import { buildHeroSpotlightJs } from "./hero-spotlight";
import jikuBridgeCssRaw from "./jiku-bridge.css" with { type: "text" };
import { buildNotFoundClientJs } from "./not-found-script";
import stylesCss from "./styles.css" with { type: "text" };
import { buildVimIndexJson } from "./vim-palette";
import { buildVimClientJs } from "./vim-script";

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Deterministic FNV-1a 32-bit hash for automatic CSS/JS/JSON cache-busting on deploy.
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
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0d0f0e"/><path d="M1.5 6A4.5 4.5 0 0 1 6 1.5H26A4.5 4.5 0 0 1 30.5 6V9H1.5Z" fill="#181d1b"/><line x1="1.5" y1="9" x2="30.5" y2="9" stroke="#57c596" stroke-opacity="0.28" stroke-width="0.9"/><rect x="4.5" y="4.1" width="6.5" height="2.4" rx="1.2" fill="#57c596"/><circle cx="13.8" cy="5.3" r="1.2" fill="#e2a44d"/><rect x="1.5" y="1.5" width="29" height="29" rx="4.5" fill="none" stroke="#57c596" stroke-opacity="0.5"/><path d="M7.4 16.8L12.1 20.8L7.4 24.8" fill="none" stroke="#57c596" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.1 13V26.4" fill="none" stroke="#eae8e1" stroke-width="2.6" stroke-linecap="round"/><path d="M24.1 17.1L17.5 21.9M19.9 20.2L24.5 26.4" fill="none" stroke="#eae8e1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;

export const BOOT_JS = `(function () {
	var root = document.documentElement;
	root.classList.add("js-ready");
	var hasOwn = Object.prototype.hasOwnProperty;
	var validSchemes = ${JSON.stringify(COLOR_SCHEME_THEMES)};
	function safeGet(key) {
		try {
			return localStorage.getItem(key);
		} catch (_) {
			return null;
		}
	}
	var savedScheme = safeGet("kyosuke-colorscheme");
	var savedTheme = safeGet("kyosuke-theme");
	var scheme = savedScheme && hasOwn.call(validSchemes, savedScheme)
		? savedScheme
		: (savedTheme === "light" ? "terminal-paper" : "graphite-dark");
	var theme = hasOwn.call(validSchemes, scheme) ? validSchemes[scheme] : "dark";
	root.setAttribute("data-theme", theme);
	root.setAttribute("data-colorscheme", scheme);

	var hasDocRoute = root.getAttribute("data-doc-route") === "true";
	if (!hasDocRoute) {
		var paramLang = null;
		try {
			paramLang = new URLSearchParams(window.location.search).get("lang");
		} catch (_) {}
		var savedLang = safeGet("kyosuke-lang");
		var defaultLang = root.getAttribute("data-lang") === "en" ? "en" : "ja";
		var effectiveLang = paramLang === "en" || paramLang === "ja"
			? paramLang
			: (savedLang === "en" || savedLang === "ja" ? savedLang : defaultLang);
		root.setAttribute("data-lang", effectiveLang);
		root.setAttribute("lang", effectiveLang);
	}
})();`;
export const BOOT_JS_VERSION = hashContent(BOOT_JS);
export const BOOT_JS_HREF = `${BOOT_JS_PATH}?v=${BOOT_JS_VERSION}`;

export const STYLES_CSS = normalizeTextAsset(stylesCss);
export const STYLES_VERSION = hashContent(STYLES_CSS);
export const STYLES_HREF = `/styles.css?v=${STYLES_VERSION}`;

export const JIKU_CSS = `${normalizeTextAsset(jikuCssRaw)}\n\n${normalizeTextAsset(jikuBridgeCssRaw)}`;
export const JIKU_CSS_VERSION = hashContent(JIKU_CSS);
export const JIKU_CSS_HREF = `/jiku.css?v=${JIKU_CSS_VERSION}`;

export const JIKU_RUNTIME_JS = normalizeTextAsset(jikuRuntimeRaw);
export const JIKU_RUNTIME_VERSION = hashContent(JIKU_RUNTIME_JS);
export const JIKU_RUNTIME_HREF = `/jiku-runtime.js?v=${JIKU_RUNTIME_VERSION}`;

export const VIM_APP_JS = buildVimClientJs();
export const VIM_APP_JS_VERSION = hashContent(VIM_APP_JS);
export const VIM_APP_JS_HREF = `${VIM_APP_JS_PATH}?v=${VIM_APP_JS_VERSION}`;

export const VIM_INDEX_JSON = buildVimIndexJson();
export const VIM_INDEX_VERSION = hashContent(VIM_INDEX_JSON);
export const VIM_INDEX_HREF = `${VIM_INDEX_JSON_PATH}?v=${VIM_INDEX_VERSION}`;

export const HERO_SPOTLIGHT_JS = buildHeroSpotlightJs();
export const HERO_SPOTLIGHT_JS_VERSION = hashContent(HERO_SPOTLIGHT_JS);
export const HERO_SPOTLIGHT_JS_HREF = `${HERO_SPOTLIGHT_JS_PATH}?v=${HERO_SPOTLIGHT_JS_VERSION}`;

export const CONTACT_FORM_JS = buildContactFormJs();
export const CONTACT_FORM_JS_VERSION = hashContent(CONTACT_FORM_JS);
export const CONTACT_FORM_JS_HREF = `${CONTACT_FORM_JS_PATH}?v=${CONTACT_FORM_JS_VERSION}`;

export const NOT_FOUND_JS = buildNotFoundClientJs();
export const NOT_FOUND_JS_VERSION = hashContent(NOT_FOUND_JS);
export const NOT_FOUND_JS_HREF = `${NOT_FOUND_JS_PATH}?v=${NOT_FOUND_JS_VERSION}`;
