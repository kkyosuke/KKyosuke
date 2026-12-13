import { app } from "../index";
import { describe, expect, test } from "bun:test";

describe("service/web (kyosuke.dev) homepage and document reader", () => {
	test("GET / renders bilingual homepage for kyosuke.dev and mcp.kyosuke.dev without ai.kyosuke.dev", async () => {
		const res = await app.fetch(new Request("http://localhost/"));
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).toContain("kyosuke.dev");
		expect(html).toContain("mcp.kyosuke.dev/mcp");
		expect(html).not.toContain("ai.kyosuke.dev");
		expect(html).toContain('data-i18n="ja"');
		expect(html).toContain('data-i18n="en"');
		expect(html).toContain("/docs/ja/commit");
		expect(html).toContain("/setup/mac");
	});

	test("GET /health returns ok status", async () => {
		const res = await app.fetch(new Request("http://localhost/health"));
		expect(res.status).toBe(200);
		const json = (await res.json()) as { status: string; service: string };
		expect(json).toEqual({ status: "ok", service: "kyosuke-dev" });
	});

	test("GET /?lang=en sets English initial language attribute", async () => {
		const res = await app.fetch(new Request("http://localhost/?lang=en"));
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).toContain('<html lang="en" data-lang="en" data-theme="dark">');
		expect(html).toContain("/docs/en/commit");
	});

	test("GET /styles.css and /favicon.ico return Terminal Craft assets", async () => {
		const res = await app.fetch(new Request("http://localhost/styles.css"));
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toContain("text/css");
		const css = await res.text();
		expect(css).toContain("--green:");
		expect(css).toContain("@keyframes cursor-blink");

		const fav = await app.fetch(new Request("http://localhost/favicon.ico"));
		expect(fav.status).toBe(200);
		expect(fav.headers.get("content-type")).toContain("image/svg+xml");
	});

	test("GET /docs/:lang/:slug renders actual repository guideline and rules Markdown", async () => {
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
		const enHtml = await enRes.text();
		expect(enHtml).toContain("Code Review Perspectives");

		const implRes = await app.fetch(
			new Request("http://localhost/docs/ja/implementation"),
		);
		expect(implRes.status).toBe(200);
		const implHtml = await implRes.text();
		expect(implHtml).toContain("実装方式・実装ルール");
		expect(implHtml).toContain('href="/docs/ja/documentation"');
		expect(implHtml).toContain('href="/docs/ja/commit"');

		const docRes = await app.fetch(
			new Request("http://localhost/docs/en/documentation"),
		);
		expect(docRes.status).toBe(200);
		expect(await docRes.text()).toContain("Documentation Guidelines");
	});

	test("GET /setup/:slug renders local setup notes and returns 404 for unknown slugs", async () => {
		const res = await app.fetch(new Request("http://localhost/setup/mac"));
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).toContain("Homebrew");

		const notFound = await app.fetch(
			new Request("http://localhost/docs/ja/nonexistent"),
		);
		expect(notFound.status).toBe(404);
	});

	test("Legacy GitHub Pages URLs redirect with 301 to in-site routes", async () => {
		const jaIndex = await app.fetch(new Request("http://localhost/ja/"));
		expect(jaIndex.status).toBe(301);
		expect(jaIndex.headers.get("location")).toBe("/?lang=ja#docs");

		const enIndex = await app.fetch(new Request("http://localhost/en"));
		expect(enIndex.status).toBe(301);
		expect(enIndex.headers.get("location")).toBe("/?lang=en#docs");

		const jaReviewHtml = await app.fetch(
			new Request("http://localhost/ja/code/review.html"),
		);
		expect(jaReviewHtml.status).toBe(301);
		expect(jaReviewHtml.headers.get("location")).toBe("/docs/ja/review");

		const enCommit = await app.fetch(
			new Request("http://localhost/en/code/commit"),
		);
		expect(enCommit.status).toBe(301);
		expect(enCommit.headers.get("location")).toBe("/docs/en/commit");

		const jaImplHtml = await app.fetch(
			new Request("http://localhost/ja/rules/implementation.html"),
		);
		expect(jaImplHtml.status).toBe(301);
		expect(jaImplHtml.headers.get("location")).toBe("/docs/ja/implementation");

		const unknownLegacy = await app.fetch(
			new Request("http://localhost/ja/code/unknown.html"),
		);
		expect(unknownLegacy.status).toBe(404);
	});
});
