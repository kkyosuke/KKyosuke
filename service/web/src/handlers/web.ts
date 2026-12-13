import { type Context, Hono } from "hono";
import { isGuidelineCategory } from "../../../shared/catalog";
import { isSupportedLang, resolveLang } from "../../../shared/lang";
import {
	CSS_IMMUTABLE_CACHE_CONTROL,
	CSS_REVALIDATE_CACHE_CONTROL,
	FAVICON_CACHE_CONTROL,
} from "../config/constants";
import { resolveWebEnv, type WebAppBindings } from "../config/env";
import { findGuidelineDoc, findSetupDoc } from "../data/docs";
import { findProductBySlug, LEGACY_PRODUCT_SLUGS } from "../data/products";
import { renderAboutPage } from "../views/about";
import { FAVICON_SVG, STYLES_CSS, STYLES_VERSION } from "../views/assets";
import {
	renderDocsIndexPage,
	renderGuidelineReaderPage,
	renderSetupReaderPage,
} from "../views/doc-reader";
import { renderHomePage } from "../views/home";
import { renderProductDetailPage, renderProductsPage } from "../views/products";
import { renderWorkPage } from "../views/work";

const PERMANENT_REDIRECT_STATUS = 301;

function normalizeLegacyDocSlug(rawSlug: string): string {
	return rawSlug.replace(/\.(html|md)$/i, "");
}

function buildLangQuery(rawLang: string | undefined): string {
	return isSupportedLang(rawLang) ? `?lang=${rawLang}` : "";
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
	return context.html(renderAboutPage(lang, resolveWebEnv(context.env)));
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
	return context.html(renderWorkPage(lang, resolveWebEnv(context.env)));
});

webApp.get("/styles.css", (context) => {
	context.header("Content-Type", "text/css; charset=utf-8");
	const version = context.req.query("v");
	context.header(
		"Cache-Control",
		version === STYLES_VERSION
			? CSS_IMMUTABLE_CACHE_CONTROL
			: CSS_REVALIDATE_CACHE_CONTROL,
	);
	return context.body(STYLES_CSS);
});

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
