import { type Context, Hono } from "hono";
import { isGuidelineCategory } from "../../../shared/catalog";
import { isSupportedLang, resolveLang } from "../../../shared/lang";
import {
	ASSET_IMMUTABLE_CACHE_CONTROL,
	ASSET_REVALIDATE_CACHE_CONTROL,
	CONTACT_API_PATH,
	FAVICON_CACHE_CONTROL,
} from "../config/constants";
import {
	resolvePublicTurnstileSiteKey,
	resolveWebEnv,
	type WebAppBindings,
} from "../config/env";
import { findGuidelineDoc, findSetupDoc } from "../data/docs";
import { findProductBySlug, LEGACY_PRODUCT_SLUGS } from "../data/products";
import { renderAboutPage } from "../views/about";
import {
	FAVICON_SVG,
	JIKU_CSS,
	JIKU_CSS_VERSION,
	JIKU_RUNTIME_JS,
	JIKU_RUNTIME_VERSION,
	STYLES_CSS,
	STYLES_VERSION,
} from "../views/assets";
import {
	renderDocsIndexPage,
	renderGuidelineReaderPage,
	renderSetupReaderPage,
} from "../views/doc-reader";
import { renderHomePage } from "../views/home";
import { renderProductDetailPage, renderProductsPage } from "../views/products";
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

export const webApp = new Hono<{ Bindings: WebAppBindings }>();

webApp.get("/", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return context.html(renderHomePage(lang, resolveWebEnv(context.env)));
});

webApp.get("/about", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return context.html(
		renderAboutPage(lang, resolveWebEnv(context.env), {
			turnstileSiteKey: resolvePublicTurnstileSiteKey(context.env),
			contactSent: context.req.query("contact") === "sent",
		}),
	);
});

webApp.get("/products", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return context.html(renderProductsPage(lang, resolveWebEnv(context.env)));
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
	return context.html(
		renderProductDetailPage(product, lang, resolveWebEnv(context.env)),
	);
});

webApp.get("/work", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return context.html(
		renderWorkPage(lang, resolveWebEnv(context.env), {
			turnstileSiteKey: resolvePublicTurnstileSiteKey(context.env),
			contactSent: context.req.query("contact") === "sent",
		}),
	);
});

webApp.get("/contact", (context) => {
	const query = buildLangQuery(context.req.query("lang"));
	return context.redirect(`/work${query}#contact`, PERMANENT_REDIRECT_STATUS);
});

webApp.post(CONTACT_API_PATH, handleContactSubmit);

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

webApp.get("/favicon.ico", (context) => {
	context.header("Content-Type", "image/svg+xml; charset=utf-8");
	context.header("Cache-Control", FAVICON_CACHE_CONTROL);
	return context.body(FAVICON_SVG);
});

webApp.get("/docs", (context) => {
	const lang = resolveLang(context.req.query("lang"));
	return context.html(renderDocsIndexPage(lang, resolveWebEnv(context.env)));
});

webApp.get("/docs/setup/:slug", (context) => {
	const setupGuide = findSetupDoc(context.req.param("slug"));
	if (!setupGuide) {
		return context.notFound();
	}
	const lang = resolveLang(context.req.query("lang"));
	return context.html(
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
	return context.html(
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
