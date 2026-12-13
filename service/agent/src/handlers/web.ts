import { Hono } from "hono";
import type { CustomAppEnv } from "../config/env";
import { findGuidelineDoc, findSetupDoc } from "../data/docs";
import { findProductBySlug } from "../data/products";
import type { SupportedLang } from "../data/profile";
import { renderAboutPage } from "../views/web/about";
import { STYLES_CSS, STYLES_VERSION } from "../views/web/assets";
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

function normalizeLegacyDocSlug(rawSlug: string): string {
	return rawSlug.replace(/\.(html|md)$/i, "");
}

export const webApp = new Hono<{ Bindings: CustomAppEnv }>();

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
	const product = findProductBySlug(c.req.param("slug"));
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
	const version = c.req.query("v");
	c.header(
		"Cache-Control",
		version === STYLES_VERSION
			? "public, max-age=31536000, immutable"
			: "public, max-age=300, must-revalidate",
	);
	return c.body(STYLES_CSS);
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
	if (rawLang !== "ja" && rawLang !== "en") {
		return c.notFound();
	}
	const doc = findGuidelineDoc(c.req.param("slug"));
	if (!doc) {
		return c.notFound();
	}
	return c.html(renderGuidelineReaderPage(doc, rawLang));
});

// Legacy setup route redirect (/setup/:slug -> /docs/setup/:slug)
webApp.get("/setup/:slug", (c) => {
	const slug = c.req.param("slug");
	const setup = findSetupDoc(slug);
	if (!setup) {
		return c.notFound();
	}
	const rawLang = c.req.query("lang");
	const query = rawLang === "en" || rawLang === "ja" ? `?lang=${rawLang}` : "";
	return c.redirect(`/docs/setup/${setup.slug}${query}`, 301);
});

// Legacy GitHub Pages redirects (kyosuke.dev/ja/code/:slug -> /docs/ja/:slug)
webApp.get("/ja", (c) => c.redirect("/docs?lang=ja", 301));
webApp.get("/ja/", (c) => c.redirect("/docs?lang=ja", 301));
webApp.get("/en", (c) => c.redirect("/docs?lang=en", 301));
webApp.get("/en/", (c) => c.redirect("/docs?lang=en", 301));

webApp.get("/:lang/code/:slug", (c) => {
	const rawLang = c.req.param("lang");
	if (rawLang !== "ja" && rawLang !== "en") {
		return c.notFound();
	}
	const normalizedSlug = normalizeLegacyDocSlug(c.req.param("slug"));
	const doc = findGuidelineDoc(normalizedSlug);
	if (!doc) {
		return c.notFound();
	}
	return c.redirect(`/docs/${rawLang}/${doc.slug}`, 301);
});
