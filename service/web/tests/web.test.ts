import { app } from "../index";
import { describe, expect, test } from "bun:test";

describe("service/web (kyosuke.dev) multi-page homepage and document reader", () => {
	test("GET / renders hub homepage with grouped services in expected order, work offerings, and docs links without ai.kyosuke.dev", async () => {
		const res = await app.fetch(new Request("http://localhost/"));
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).toContain("kyosuke.dev");
		expect(html).toContain('data-i18n="ja"');
		expect(html).toContain('data-i18n="en"');
		expect(html).not.toContain("ai.kyosuke.dev");

		const expectedSequence = [
			"自社 AccelHack で行っているもの",
			"ADeT X",
			"Tenpla",
			"AI Pal",
			"個人開発",
			"usagi",
			"tora",
			"gutara arcade",
		];
		let cursor = -1;
		for (const label of expectedSequence) {
			const idx = html.indexOf(label, cursor + 1);
			expect(idx).toBeGreaterThan(cursor);
			cursor = idx;
		}
		expect(html).toContain("システムと AI の力で、ヒトを楽に、もっと自由に。");
		expect(html).not.toContain("Software Engineer");
		expect(html).toContain("お仕事いつでも受け付けます");
		expect(html).toContain("IT 顧問");
		expect(html).toContain("Claude Code などの AI 勉強会");
		expect(html).toContain("/docs/ja/commit");
		expect(html).toContain("/docs/ja/implementation");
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

	test("GET /about, /products, /products/:slug, and /work render subpages", async () => {
		const aboutRes = await app.fetch(new Request("http://localhost/about"));
		expect(aboutRes.status).toBe(200);
		const aboutHtml = await aboutRes.text();
		expect(aboutHtml).toContain("システムと AI の力で、");
		expect(aboutHtml).toContain("「つくること」は手段。");
		expect(aboutHtml).toContain("01 / OPTIMALITY");
		expect(aboutHtml).toContain("02 / DELIVERY");
		expect(aboutHtml).toContain("03 / COMPANION");
		expect(aboutHtml).toContain("LAYER 01 · UPPER");
		expect(aboutHtml).toContain("LAYER 02 · ARCHITECTURE");
		expect(aboutHtml).toContain("LAYER 03 · CRAFT");
		expect(aboutHtml).not.toContain("skills.toml");
		expect(aboutHtml).not.toContain("Software Engineer");

		const productsRes = await app.fetch(
			new Request("http://localhost/products"),
		);
		expect(productsRes.status).toBe(200);
		const productsHtml = await productsRes.text();
		expect(productsHtml).toContain("data-filter-group");
		expect(productsHtml).toContain('data-filter="accelhack"');
		expect(productsHtml).toContain('data-filter="personal"');
		expect(productsHtml).toContain("mcp.kyosuke.dev");

		const expectedProductOrder = [
			"自社 AccelHack で行っているもの",
			"ADeT X",
			"Tenpla",
			"AI Pal",
			"個人開発",
			"usagi",
			"tora",
			"gutara arcade",
		];
		let cursor = -1;
		for (const label of expectedProductOrder) {
			const idx = productsHtml.indexOf(label, cursor + 1);
			expect(idx).toBeGreaterThan(cursor);
			cursor = idx;
		}

		const usagiRes = await app.fetch(
			new Request("http://localhost/products/usagi"),
		);
		expect(usagiRes.status).toBe(200);
		expect(await usagiRes.text()).toContain("usagi session cache");

		const gutaraRes = await app.fetch(
			new Request("http://localhost/products/gutara-arcade"),
		);
		expect(gutaraRes.status).toBe(200);
		expect(await gutaraRes.text()).toContain("gutara arcade");

		const legacyGutaraRes = await app.fetch(
			new Request("http://localhost/products/gutara-games?lang=en"),
		);
		expect(legacyGutaraRes.status).toBe(301);
		expect(legacyGutaraRes.headers.get("location")).toBe(
			"/products/gutara-arcade?lang=en",
		);

		const missingProduct = await app.fetch(
			new Request("http://localhost/products/nonexistent"),
		);
		expect(missingProduct.status).toBe(404);

		const workRes = await app.fetch(new Request("http://localhost/work"));
		expect(workRes.status).toBe(200);
		const workHtml = await workRes.text();
		expect(workHtml).toContain("01 / PURPOSE &amp; REALITY");
		expect(workHtml).toContain("02 / OPTIMALITY &amp; CONSTRAINTS");
		expect(workHtml).toContain("03 / DELIVERY &amp; AUTONOMY");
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
		expect(css).toContain(".identity-card");
		expect(css).toContain(".stance-grid");
		expect(css).toContain(".capability-layer");

		const fav = await app.fetch(new Request("http://localhost/favicon.ico"));
		expect(fav.status).toBe(200);
		expect(fav.headers.get("content-type")).toContain("image/svg+xml");
	});

	test("GET /docs, /docs/:lang/:slug, and /docs/setup/:slug render index and Markdown including rules docs", async () => {
		const indexRes = await app.fetch(new Request("http://localhost/docs"));
		expect(indexRes.status).toBe(200);
		const indexHtml = await indexRes.text();
		expect(indexHtml).toContain("/docs/ja/commit");
		expect(indexHtml).toContain("/docs/ja/implementation");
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
		const jaIndex = await app.fetch(new Request("http://localhost/ja/"));
		expect(jaIndex.status).toBe(301);
		expect(jaIndex.headers.get("location")).toBe("/docs?lang=ja");

		const enIndex = await app.fetch(new Request("http://localhost/en"));
		expect(enIndex.status).toBe(301);
		expect(enIndex.headers.get("location")).toBe("/docs?lang=en");

		const enIndexHtml = await app.fetch(
			new Request("http://localhost/en/index.html"),
		);
		expect(enIndexHtml.status).toBe(301);
		expect(enIndexHtml.headers.get("location")).toBe("/docs?lang=en");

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

		const legacySetup = await app.fetch(
			new Request("http://localhost/setup/mac"),
		);
		expect(legacySetup.status).toBe(301);
		expect(legacySetup.headers.get("location")).toBe("/docs/setup/mac");

		const unknownLegacy = await app.fetch(
			new Request("http://localhost/ja/code/unknown.html"),
		);
		expect(unknownLegacy.status).toBe(404);
	});
});
