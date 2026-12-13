import { Hono } from "hono";
import type { CustomAppEnv } from "../config/env";
import { findGuidelineDoc, findSetupDoc } from "../data/docs";
import type { SupportedLang } from "../data/profile";
import { STYLES_CSS, STYLES_VERSION } from "../views/web/assets";
import {
	renderGuidelineReaderPage,
	renderSetupReaderPage,
} from "../views/web/doc-reader";
import { renderHomePage } from "../views/web/home";

function resolveQueryLang(raw?: string): SupportedLang {
	return raw === "en" ? "en" : "ja";
}

export const webApp = new Hono<{ Bindings: CustomAppEnv }>();

webApp.get("/", (c) => {
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderHomePage(lang));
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
	return c.redirect(`/docs/${lang}/commit`, 302);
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

webApp.get("/setup/:slug", (c) => {
	const setup = findSetupDoc(c.req.param("slug"));
	if (!setup) {
		return c.notFound();
	}
	const lang = resolveQueryLang(c.req.query("lang"));
	return c.html(renderSetupReaderPage(setup, lang));
});
