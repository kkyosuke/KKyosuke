import { type Context, Hono } from "hono";
import { isGuidelineCategory } from "../../../shared/catalog";
import { isSupportedLang, resolveLang } from "../../../shared/lang";
import {
	ASSET_IMMUTABLE_CACHE_CONTROL,
	ASSET_REVALIDATE_CACHE_CONTROL,
	BOOT_JS_PATH,
	CONTACT_API_PATH,
	CONTACT_EMAIL,
	CONTACT_FORM_JS_PATH,
	DISCOVERY_CACHE_CONTROL,
	FAVICON_CACHE_CONTROL,
	HERO_SPOTLIGHT_JS_PATH,
	LEGAL_PATH,
	NO_STORE_CACHE_CONTROL,
	NOT_FOUND_JS_PATH,
	OG_IMAGE_CACHE_CONTROL,
	OG_IMAGE_PATH,
	PRIVACY_PATH,
	SECURITY_PATH,
	SECURITY_TXT_PATH,
	TERMS_PATH,
	VIM_APP_JS_PATH,
	VIM_INDEX_JSON_PATH,
} from "../config/constants";
import { findContactService } from "../config/contact-services";
import {
	resolvePublicTurnstileSiteKey,
	resolveWebEnv,
	type WebAppBindings,
} from "../config/env";
import { findGuidelineDoc, findSetupDoc } from "../data/docs";
import { PRIVACY_DOC, SECURITY_DOC, TERMS_DOC } from "../data/legal";
import { findProductBySlug, LEGACY_PRODUCT_SLUGS } from "../data/products";
import { PROFILE } from "../data/profile";
import { renderRobotsTxt, renderSecurityTxt } from "../lib/discovery";
import {
	buildContentSecurityPolicy,
	resolveHtmlCacheControl,
} from "../lib/security-headers";
import { renderOgSvgCard } from "../lib/seo";
import { renderAboutPage } from "../views/about";
import {
	BOOT_JS,
	BOOT_JS_VERSION,
	CONTACT_FORM_JS,
	CONTACT_FORM_JS_VERSION,
	FAVICON_SVG,
	HERO_SPOTLIGHT_JS,
	HERO_SPOTLIGHT_JS_VERSION,
	JIKU_CSS,
	JIKU_CSS_VERSION,
	JIKU_RUNTIME_JS,
	JIKU_RUNTIME_VERSION,
	NOT_FOUND_JS,
	NOT_FOUND_JS_VERSION,
	STYLES_CSS,
	STYLES_VERSION,
	VIM_APP_JS,
	VIM_APP_JS_VERSION,
	VIM_INDEX_JSON,
	VIM_INDEX_VERSION,
} from "../views/assets";
import {
	renderDocsIndexPage,
	renderGuidelineReaderPage,
	renderSetupReaderPage,
} from "../views/doc-reader";
import { renderHomePage } from "../views/home";
import { renderLegalDocumentPage, renderLegalHubPage } from "../views/legal";
import { renderNotFoundPage, renderServerErrorPage } from "../views/not-found";
import { renderProductDetailPage, renderProductsPage } from "../views/products";
import { buildSiteLlmsTxt, buildSiteSitemapXml } from "../views/seo-schemas";
import { renderWorkPage } from "../views/work";
import { handleContactSubmit } from "./contact";

const PERMANENT_REDIRECT_STATUS = 301;

function normalizeLegacyDocSlug(rawSlug: string): string {
	return rawSlug.replace(/\.(html|md|jiku)$/i, "");
}

function buildLangQuery(rawLang: string | undefined): string {
	return isSupportedLang(rawLang) ? `?lang=${rawLang}` : "";
}

function respondStaticAsset(
	context: Context<{ Bindings: WebAppBindings }>,
	contentType: string,
	expectedVersion: string,
	body: string,
): Response {
	context.header("Content-Type", contentType);
	context.header("X-Content-Type-Options", "nosniff");
	const version = context.req.query("v");
	context.header(
		"Cache-Control",
		version === expectedVersion
			? ASSET_IMMUTABLE_CACHE_CONTROL
			: ASSET_REVALIDATE_CACHE_CONTROL,
	);
	return context.body(body);
}

function respondHtmlPage(
	context: Context<{ Bindings: WebAppBindings }>,
	html: string,
	options: { isPrivate?: boolean; allowTurnstile?: boolean } = {},
): Response {
	context.header(
		"Cache-Control",
		resolveHtmlCacheControl(Boolean(options.isPrivate)),
	);
	context.header(
		"Content-Security-Policy",
		buildContentSecurityPolicy({ allowTurnstile: options.allowTurnstile }),
	);
	return context.html(html);
}

function redirectLegacyLangIndex(
	context: Context<{ Bindings: WebAppBindings }>,
): Response | Promise<Response> {
	const rawLang = context.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return context.notFound();
	}
	return context.redirect(`/docs?lang=${rawLang}`, PERMANENT_REDIRECT_STATUS);
}

function redirectLegacyGuideline(
	context: Context<{ Bindings: WebAppBindings }>,
): Response | Promise<Response> {
	const rawLang = context.req.param("lang");
	const category = context.req.param("category");
	const rawSlug = context.req.param("slug") ?? "";
	if (!isSupportedLang(rawLang) || !isGuidelineCategory(category)) {
		return context.notFound();
	}
	const guideline = findGuidelineDoc(normalizeLegacyDocSlug(rawSlug));
	if (!guideline || guideline.category !== category) {
		return context.notFound();
	}
	return context.redirect(
		`/docs/${rawLang}/${guideline.topic}`,
		PERMANENT_REDIRECT_STATUS,
	);
}

function wantsJsonError(
	context: Context<{ Bindings: WebAppBindings }>,
): boolean {
	if (context.req.path.startsWith("/api/")) {
		return true;
	}
	const accept = (context.req.header("accept") ?? "").toLowerCase();
	return accept.includes("application/json") && !accept.includes("text/html");
}

export function handleNotFound(
	context: Context<{ Bindings: WebAppBindings }>,
): Response {
	context.header("Cache-Control", NO_STORE_CACHE_CONTROL);
	if (wantsJsonError(context)) {
		return context.json({ ok: false, message: "Not Found" }, 404);
	}
	const lang = resolveLang(context.req.query("lang"));
	return context.html(
		renderNotFoundPage(context.req.path, lang, resolveWebEnv(context.env)),
		404,
	);
}

export function handleServerError(
	error: Error,
	context: Context<{ Bindings: WebAppBindings }>,
): Response {
	console.error("[Web] Unhandled error:", error.message);
	context.header("Cache-Control", NO_STORE_CACHE_CONTROL);
	if (wantsJsonError(context)) {
		return context.json({ ok: false, message: "Internal Server Error" }, 500);
	}
	const lang = resolveLang(context.req.query("lang"));
	return context.html(renderServerErrorPage(lang), 500);
}

export const webApp = new Hono<{ Bindings: WebAppBindings }>();

webApp.get("/", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderHomePage(lang, resolveWebEnv(context.env)),
	);
});

webApp.get("/about", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	const turnstileSiteKey = resolvePublicTurnstileSiteKey(context.env);
	const contactSent = context.req.query("contact") === "sent";
	const serviceValues = context.req.queries("service");
	const contactService =
		serviceValues?.length === 1
			? findContactService(serviceValues[0])?.id
			: undefined;
	return respondHtmlPage(
		context,
		renderAboutPage(lang, resolveWebEnv(context.env), {
			turnstileSiteKey,
			contactSent,
			contactService,
		}),
		{
			isPrivate: contactSent || Boolean(contactService),
			allowTurnstile: Boolean(turnstileSiteKey),
		},
	);
});

webApp.get("/products", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderProductsPage(lang, resolveWebEnv(context.env)),
	);
});

webApp.get("/products/:slug", (context) => {
	const rawSlug = context.req.param("slug");
	const redirectedSlug = LEGACY_PRODUCT_SLUGS[rawSlug];
	if (redirectedSlug) {
		const query = buildLangQuery(context.req.query("lang"));
		return context.redirect(
			`/products/${redirectedSlug}${query}`,
			PERMANENT_REDIRECT_STATUS,
		);
	}
	const product = findProductBySlug(rawSlug);
	if (!product) {
		return context.notFound();
	}
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderProductDetailPage(product, lang, resolveWebEnv(context.env)),
	);
});

webApp.get("/work", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	const turnstileSiteKey = resolvePublicTurnstileSiteKey(context.env);
	const contactSent = context.req.query("contact") === "sent";
	const serviceValues = context.req.queries("service");
	const contactService =
		serviceValues?.length === 1
			? findContactService(serviceValues[0])?.id
			: undefined;
	return respondHtmlPage(
		context,
		renderWorkPage(lang, resolveWebEnv(context.env), {
			turnstileSiteKey,
			contactSent,
			contactService,
		}),
		{
			isPrivate: contactSent || Boolean(contactService),
			allowTurnstile: Boolean(turnstileSiteKey),
		},
	);
});

webApp.get("/contact", (context) => {
	const query = buildLangQuery(context.req.query("lang"));
	return context.redirect(`/work${query}#contact`, PERMANENT_REDIRECT_STATUS);
});

webApp.get(LEGAL_PATH, (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderLegalHubPage(lang, resolveWebEnv(context.env)),
	);
});

webApp.get(TERMS_PATH, (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderLegalDocumentPage(TERMS_DOC, lang, resolveWebEnv(context.env)),
	);
});

webApp.get(PRIVACY_PATH, (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderLegalDocumentPage(PRIVACY_DOC, lang, resolveWebEnv(context.env)),
	);
});

webApp.get(SECURITY_PATH, (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderLegalDocumentPage(SECURITY_DOC, lang, resolveWebEnv(context.env)),
	);
});

webApp.post(CONTACT_API_PATH, handleContactSubmit);

webApp.get("/robots.txt", (context) => {
	const env = resolveWebEnv(context.env);
	context.header("Content-Type", "text/plain; charset=utf-8");
	context.header("Cache-Control", DISCOVERY_CACHE_CONTROL);
	return context.body(renderRobotsTxt(env.SITE_URL));
});

webApp.get(SECURITY_TXT_PATH, (context) => {
	const env = resolveWebEnv(context.env);
	context.header("Content-Type", "text/plain; charset=utf-8");
	context.header("Cache-Control", DISCOVERY_CACHE_CONTROL);
	return context.body(renderSecurityTxt(env.SITE_URL, CONTACT_EMAIL));
});

webApp.get("/security.txt", (context) =>
	context.redirect(SECURITY_TXT_PATH, PERMANENT_REDIRECT_STATUS),
);

webApp.get("/sitemap.xml", (context) => {
	const env = resolveWebEnv(context.env);
	context.header("Content-Type", "application/xml; charset=utf-8");
	context.header("Cache-Control", DISCOVERY_CACHE_CONTROL);
	return context.body(buildSiteSitemapXml(env.SITE_URL));
});

webApp.get("/llms.txt", (context) => {
	const env = resolveWebEnv(context.env);
	context.header("Content-Type", "text/markdown; charset=utf-8");
	context.header("Cache-Control", DISCOVERY_CACHE_CONTROL);
	return context.body(buildSiteLlmsTxt(env));
});

webApp.get(OG_IMAGE_PATH, (context) => {
	context.header("Content-Type", "image/svg+xml; charset=utf-8");
	context.header("X-Content-Type-Options", "nosniff");
	context.header("Content-Security-Policy", "default-src 'none'; sandbox");
	context.header("Cache-Control", OG_IMAGE_CACHE_CONTROL);
	const svg = renderOgSvgCard({
		title: context.req.query("title") ?? PROFILE.domain,
		subtitle: context.req.query("subtitle") ?? PROFILE.heroHeadline.en,
		badge: context.req.query("badge") ?? "NORMAL",
		pathLabel: context.req.query("path") ?? "/",
		domain: PROFILE.domain,
	});
	return context.body(svg);
});

webApp.get("/styles.css", (context) =>
	respondStaticAsset(
		context,
		"text/css; charset=utf-8",
		STYLES_VERSION,
		STYLES_CSS,
	),
);

webApp.get("/jiku.css", (context) =>
	respondStaticAsset(
		context,
		"text/css; charset=utf-8",
		JIKU_CSS_VERSION,
		JIKU_CSS,
	),
);

webApp.get("/jiku-runtime.js", (context) =>
	respondStaticAsset(
		context,
		"text/javascript; charset=utf-8",
		JIKU_RUNTIME_VERSION,
		JIKU_RUNTIME_JS,
	),
);

webApp.get(BOOT_JS_PATH, (context) =>
	respondStaticAsset(
		context,
		"text/javascript; charset=utf-8",
		BOOT_JS_VERSION,
		BOOT_JS,
	),
);

webApp.get(VIM_APP_JS_PATH, (context) =>
	respondStaticAsset(
		context,
		"text/javascript; charset=utf-8",
		VIM_APP_JS_VERSION,
		VIM_APP_JS,
	),
);

webApp.get(VIM_INDEX_JSON_PATH, (context) =>
	respondStaticAsset(
		context,
		"application/json; charset=utf-8",
		VIM_INDEX_VERSION,
		VIM_INDEX_JSON,
	),
);

webApp.get(HERO_SPOTLIGHT_JS_PATH, (context) =>
	respondStaticAsset(
		context,
		"text/javascript; charset=utf-8",
		HERO_SPOTLIGHT_JS_VERSION,
		HERO_SPOTLIGHT_JS,
	),
);

webApp.get(CONTACT_FORM_JS_PATH, (context) =>
	respondStaticAsset(
		context,
		"text/javascript; charset=utf-8",
		CONTACT_FORM_JS_VERSION,
		CONTACT_FORM_JS,
	),
);

webApp.get(NOT_FOUND_JS_PATH, (context) =>
	respondStaticAsset(
		context,
		"text/javascript; charset=utf-8",
		NOT_FOUND_JS_VERSION,
		NOT_FOUND_JS,
	),
);

webApp.get("/favicon.ico", (context) => {
	context.header("Content-Type", "image/svg+xml; charset=utf-8");
	context.header("Cache-Control", FAVICON_CACHE_CONTROL);
	return context.body(FAVICON_SVG);
});

webApp.get("/docs", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderDocsIndexPage(lang, resolveWebEnv(context.env)),
	);
});

webApp.get("/docs/setup/:slug", (context) => {
	const setupGuide = findSetupDoc(context.req.param("slug"));
	if (!setupGuide) {
		return context.notFound();
	}
	const lang = resolveLang(context.req.query("lang"));
	return respondHtmlPage(
		context,
		renderSetupReaderPage(setupGuide, lang, resolveWebEnv(context.env)),
	);
});

webApp.get("/docs/:lang/:slug", (context) => {
	const rawLang = context.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return context.notFound();
	}
	const guideline = findGuidelineDoc(context.req.param("slug"));
	if (!guideline) {
		return context.notFound();
	}
	return respondHtmlPage(
		context,
		renderGuidelineReaderPage(guideline, rawLang, resolveWebEnv(context.env)),
	);
});

webApp.get("/playbook", (context) => {
	const query = buildLangQuery(context.req.query("lang"));
	return context.redirect(`/docs${query}#playbook`, PERMANENT_REDIRECT_STATUS);
});

// Legacy setup route redirect (/setup/:slug -> /docs/setup/:slug)
webApp.get("/setup/:slug", (context) => {
	const setupGuide = findSetupDoc(context.req.param("slug"));
	if (!setupGuide) {
		return context.notFound();
	}
	const query = buildLangQuery(context.req.query("lang"));
	return context.redirect(
		`/docs/setup/${setupGuide.topic}${query}`,
		PERMANENT_REDIRECT_STATUS,
	);
});

// Backwards-compatible redirects for legacy GitHub Pages URLs on kyosuke.dev
webApp.get("/:lang", redirectLegacyLangIndex);
webApp.get("/:lang/", redirectLegacyLangIndex);
webApp.get("/:lang/index.html", redirectLegacyLangIndex);
webApp.get("/:lang/:category/:slug", redirectLegacyGuideline);
