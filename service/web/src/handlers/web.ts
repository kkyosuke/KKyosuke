import { Hono } from "hono";
import type { WebAppBindings } from "../../index";
import { findGuidelineDoc, findSetupDoc } from "../data/docs";
import { findProductBySlug, LEGACY_PRODUCT_SLUGS } from "../data/products";
import type { SupportedLang } from "../data/profile";
import { renderAboutPage } from "../views/web/about";
import {
	JIKU_CSS,
	JIKU_CSS_VERSION,
	JIKU_RUNTIME_JS,
	JIKU_RUNTIME_VERSION,
	STYLES_CSS,
	STYLES_VERSION,
} from "../views/web/assets";
import {
	renderDocsIndexPage,
	renderGuidelineReaderPage,
	renderSetupReaderPage,
} from "../views/web/doc-reader";
import { renderHomePage } from "../views/web/home";
import {
	renderProductDetailPage,
	renderProductsPage,
} from "../views/web/products";
import { renderWorkPage } from "../views/web/work";

function resolveQueryLang(raw?: string): SupportedLang {
	return raw === "en" ? "en" : "ja";
}

function isSupportedLang(raw: string): raw is SupportedLang {
	return raw === "ja" || raw === "en";
}

function normalizeLegacyDocSlug(rawSlug: string): string {
	return rawSlug.replace(/\.(html|md|jiku)$/i, "");
}

export const webApp = new Hono<{ Bindings: WebAppBindings }>();

webApp.get("/", (c) => {
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderHomePage(lang));
});

webApp.get("/about", (c) => {
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderAboutPage(lang));
});

webApp.get("/products", (c) => {
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderProductsPage(lang));
});

webApp.get("/products/:slug", (c) => {
	const rawSlug = c.req.param("slug");
	const redirectedSlug = LEGACY_PRODUCT_SLUGS[rawSlug];
	if (redirectedSlug) {
		const rawLang = c.req.query("lang");
		const query =
			rawLang === "en" || rawLang === "ja" ? `?lang=${rawLang}` : "";
		return c.redirect(`/products/${redirectedSlug}${query}`, 301);
	}
	const product = findProductBySlug(rawSlug);
	if (!product) {
		return c.notFound();
	}
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderProductDetailPage(product, lang));
});

webApp.get("/work", (c) => {
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderWorkPage(lang));
});

webApp.get("/styles.css", (c) => {
	c.header("Content-Type", "text/css; charset=utf-8");
	c.header("X-Content-Type-Options", "nosniff");
	const version = c.req.query("v");
	c.header(
		"Cache-Control",
		version === STYLES_VERSION
			? "public, max-age=31536000, immutable"
			: "public, max-age=300, must-revalidate",
	);
	return c.body(STYLES_CSS);
});

webApp.get("/jiku.css", (c) => {
	c.header("Content-Type", "text/css; charset=utf-8");
	c.header("X-Content-Type-Options", "nosniff");
	const version = c.req.query("v");
	c.header(
		"Cache-Control",
		version === JIKU_CSS_VERSION
			? "public, max-age=31536000, immutable"
			: "public, max-age=300, must-revalidate",
	);
	return c.body(JIKU_CSS);
});

webApp.get("/jiku-runtime.js", (c) => {
	c.header("Content-Type", "text/javascript; charset=utf-8");
	c.header("X-Content-Type-Options", "nosniff");
	const version = c.req.query("v");
	c.header(
		"Cache-Control",
		version === JIKU_RUNTIME_VERSION
			? "public, max-age=31536000, immutable"
			: "public, max-age=300, must-revalidate",
	);
	return c.body(JIKU_RUNTIME_JS);
});

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0d0f0e"/><rect x="1.5" y="1.5" width="29" height="29" rx="4.5" fill="none" stroke="#57c596" stroke-opacity="0.5"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#57c596" font-family="monospace" font-weight="700" font-size="16">&gt;_</text></svg>`;

webApp.get("/favicon.ico", (c) => {
	c.header("Content-Type", "image/svg+xml; charset=utf-8");
	c.header("Cache-Control", "public, max-age=86400");
	return c.body(FAVICON_SVG);
});

webApp.get("/docs", (c) => {
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderDocsIndexPage(lang));
});

webApp.get("/docs/setup/:slug", (c) => {
	const setup = findSetupDoc(c.req.param("slug"));
	if (!setup) {
		return c.notFound();
	}
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderSetupReaderPage(setup, lang));
});

webApp.get("/docs/:lang/:slug", (c) => {
	const rawLang = c.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return c.notFound();
	}
	const doc = findGuidelineDoc(c.req.param("slug"));
	if (!doc) {
		return c.notFound();
	}
	return c.html(renderGuidelineReaderPage(doc, rawLang));
});

webApp.get("/playbook", (c) => {
	const rawLang = c.req.query("lang");
	const query = rawLang === "en" || rawLang === "ja" ? `?lang=${rawLang}` : "";
	return c.redirect(`/docs${query}#playbook`, 301);
});

// Legacy setup route redirect (/setup/:slug -> /docs/setup/:slug)
webApp.get("/setup/:slug", (c) => {
	const setup = findSetupDoc(c.req.param("slug"));
	if (!setup) {
		return c.notFound();
	}
	const rawLang = c.req.query("lang");
	const query = rawLang === "en" || rawLang === "ja" ? `?lang=${rawLang}` : "";
	return c.redirect(`/docs/setup/${setup.slug}${query}`, 301);
});

// Backwards-compatible redirects for legacy GitHub Pages URLs on kyosuke.dev
webApp.get("/:lang", (c) => {
	const rawLang = c.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return c.notFound();
	}
	return c.redirect(`/docs?lang=${rawLang}`, 301);
});

webApp.get("/:lang/", (c) => {
	const rawLang = c.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return c.notFound();
	}
	return c.redirect(`/docs?lang=${rawLang}`, 301);
});

webApp.get("/:lang/index.html", (c) => {
	const rawLang = c.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return c.notFound();
	}
	return c.redirect(`/docs?lang=${rawLang}`, 301);
});

webApp.get("/:lang/:category/:slug", (c) => {
	const rawLang = c.req.param("lang");
	if (!isSupportedLang(rawLang)) {
		return c.notFound();
	}
	const category = c.req.param("category");
	const doc = findGuidelineDoc(normalizeLegacyDocSlug(c.req.param("slug")));
	if (!doc || doc.category !== category) {
		return c.notFound();
	}
	return c.redirect(`/docs/${rawLang}/${doc.slug}`, 301);
});
