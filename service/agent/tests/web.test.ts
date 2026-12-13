import { app } from "../index";
import { describe, expect, test } from "bun:test";

describe("kyosuke.dev multi-page homepage and document reader", () => {
	test("GET / renders hub homepage with 6 services, work offerings, and docs links", async () => {
		const res = await app.fetch(new Request("http://localhost/"));
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).toContain("kyosuke");
		expect(html).toContain('data-i18n="ja"');
		expect(html).toContain('data-i18n="en"');
		expect(html).not.toContain("ai.kyosuke.dev");

		for (const product of [
			"ai pal",
			"ADeT X",
			"Usagi",
			"Tora",
			"Gutara games",
			"TenPla",
		]) {
			expect(html).toContain(product);
		}
		expect(html).toContain("お仕事いつでも受け付けます");
		expect(html).toContain("IT 顧問");
		expect(html).toContain("Claude Code などの AI 勉強会");
		expect(html).toContain("/docs/ja/commit");
	});

	test("GET /?lang=en sets English initial language attribute", async () => {
		const res = await app.fetch(new Request("http://localhost/?lang=en"));
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).toContain('<html lang="en" data-lang="en" data-theme="dark">');
		expect(html).toContain("/docs/en/commit");
	});

	test("GET /about, /products, /products/:slug, and /work render subpages", async () => {
		const aboutRes = await app.fetch(new Request("http://localhost/about"));
		expect(aboutRes.status).toBe(200);
		expect(await aboutRes.text()).toContain("skills.toml");

		const productsRes = await app.fetch(
			new Request("http://localhost/products"),
		);
		expect(productsRes.status).toBe(200);
		const productsHtml = await productsRes.text();
		expect(productsHtml).toContain("data-filter-group");
		expect(productsHtml).toContain("mcp.kyosuke.dev");

		const usagiRes = await app.fetch(
			new Request("http://localhost/products/usagi"),
		);
		expect(usagiRes.status).toBe(200);
		expect(await usagiRes.text()).toContain("usagi session cache");

		const missingProduct = await app.fetch(
			new Request("http://localhost/products/nonexistent"),
		);
		expect(missingProduct.status).toBe(404);

		const workRes = await app.fetch(new Request("http://localhost/work"));
		expect(workRes.status).toBe(200);
		const workHtml = await workRes.text();
		expect(workHtml).toContain("01 // DEVELOPMENT");
		expect(workHtml).toContain("02 // IT ADVISORY");
		expect(workHtml).toContain("03 // AI WORKSHOPS");
	});

	test("GET /styles.css and /favicon.ico return Terminal Craft assets", async () => {
		const res = await app.fetch(new Request("http://localhost/styles.css"));
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toContain("text/css");
		const css = await res.text();
		expect(css).toContain("--green:");
		expect(css).toContain("@keyframes cursor-blink");
		expect(css).toContain(".mobile-nav-panel");

		const fav = await app.fetch(new Request("http://localhost/favicon.ico"));
		expect(fav.status).toBe(200);
		expect(fav.headers.get("content-type")).toContain("image/svg+xml");
	});

	test("GET /docs, /docs/:lang/:slug, and /docs/setup/:slug render index and Markdown", async () => {
		const indexRes = await app.fetch(new Request("http://localhost/docs"));
		expect(indexRes.status).toBe(200);
		const indexHtml = await indexRes.text();
		expect(indexHtml).toContain("/docs/ja/commit");
		expect(indexHtml).toContain("/docs/setup/mac");

		const jaRes = await app.fetch(
			new Request("http://localhost/docs/ja/commit"),
		);
		expect(jaRes.status).toBe(200);
		const jaHtml = await jaRes.text();
		expect(jaHtml).toContain("コミット規約");
		expect(jaHtml).toContain('href="/docs/ja/review"');

		const enRes = await app.fetch(
			new Request("http://localhost/docs/en/review"),
		);
		expect(enRes.status).toBe(200);
		expect(await enRes.text()).toContain("Code Review Perspectives");

		const setupRes = await app.fetch(
			new Request("http://localhost/docs/setup/mac"),
		);
		expect(setupRes.status).toBe(200);
		expect(await setupRes.text()).toContain("Homebrew");

		const notFound = await app.fetch(
			new Request("http://localhost/docs/ja/nonexistent"),
		);
		expect(notFound.status).toBe(404);
	});

	test("Legacy GitHub Pages and setup URLs redirect with 301", async () => {
		const legacyDoc = await app.fetch(
			new Request("http://localhost/ja/code/commit"),
		);
		expect(legacyDoc.status).toBe(301);
		expect(legacyDoc.headers.get("location")).toBe("/docs/ja/commit");

		const legacyDocHtml = await app.fetch(
			new Request("http://localhost/en/code/pull-request.html"),
		);
		expect(legacyDocHtml.status).toBe(301);
		expect(legacyDocHtml.headers.get("location")).toBe("/docs/en/pull-request");

		const legacyLang = await app.fetch(new Request("http://localhost/en/"));
		expect(legacyLang.status).toBe(301);
		expect(legacyLang.headers.get("location")).toBe("/docs?lang=en");

		const legacySetup = await app.fetch(
			new Request("http://localhost/setup/mac"),
		);
		expect(legacySetup.status).toBe(301);
		expect(legacySetup.headers.get("location")).toBe("/docs/setup/mac");
	});
});
