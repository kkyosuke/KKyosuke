import { app } from "../index";
import { escapeHtml } from "../src/lib/html";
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
		expect(html).toContain("お仕事いつでも受け付けます");
		expect(html).toContain("IT 顧問");
		expect(html).toContain("Claude Code などの AI 勉強会");
		expect(html).toContain("/docs/ja/commit");
		expect(html).toContain("/docs/ja/implementation");
		expect(html).toContain('id="hero-wordmark"');
		expect(html).toContain('data-word="kkyosuke"');
		expect(html).toContain('id="hero-spotlight-bg"');
		expect(html).toContain('id="hero-spotlight-replay"');
		expect(html.match(/class="spotlight-char"/g)?.length).toBe(8);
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
		expect(aboutHtml).toContain("skills.toml");
		expect(aboutHtml).not.toContain('id="hero-spotlight-bg"');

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
		expect(workHtml).toContain("01 // DEVELOPMENT");
		expect(workHtml).toContain("02 // IT ADVISORY");
		expect(workHtml).toContain("03 // AI WORKSHOPS");
	});

	test("GET /styles.css, /jiku.css, /jiku-runtime.js, and /favicon.ico return assets with safe headers", async () => {
		const res = await app.fetch(new Request("http://localhost/styles.css"));
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toContain("text/css");
		expect(res.headers.get("x-content-type-options")).toBe("nosniff");
		expect(res.headers.get("cache-control")).toContain("must-revalidate");
		const css = await res.text();
		expect(css).toContain("--green:");
		expect(css).toContain("@keyframes cursor-blink");
		expect(css).toContain(".mobile-nav-panel");
		expect(css).toContain(".hero-spotlight-bg");
		expect(css).toContain(".spotlight-char");
		expect(css).toContain(".spec-document.jiku-embedded");

		const jikuCssRes = await app.fetch(
			new Request("http://localhost/jiku.css"),
		);
		expect(jikuCssRes.status).toBe(200);
		expect(jikuCssRes.headers.get("content-type")).toContain("text/css");
		expect(jikuCssRes.headers.get("x-content-type-options")).toBe("nosniff");
		expect(jikuCssRes.headers.get("cache-control")).toContain(
			"must-revalidate",
		);
		const jikuCss = await jikuCssRes.text();
		expect(jikuCss).toContain("@scope (.spec-document)");

		const jikuJsRes = await app.fetch(
			new Request("http://localhost/jiku-runtime.js"),
		);
		expect(jikuJsRes.status).toBe(200);
		expect(jikuJsRes.headers.get("content-type")).toContain("text/javascript");
		expect(jikuJsRes.headers.get("x-content-type-options")).toBe("nosniff");
		expect(jikuJsRes.headers.get("cache-control")).toContain("must-revalidate");
		expect((await jikuJsRes.text()).length).toBeGreaterThan(1000);

		const docRes = await app.fetch(
			new Request("http://localhost/docs/ja/workflow"),
		);
		const docHtml = await docRes.text();
		const jikuCssHref = docHtml.match(/href="(\/jiku\.css\?v=[^"]+)"/)?.[1];
		const jikuJsHref = docHtml.match(
			/src="(\/jiku-runtime\.js\?v=[^"]+)"/,
		)?.[1];
		expect(jikuCssHref).toBeDefined();
		expect(jikuJsHref).toBeDefined();

		const versionedCss = await app.fetch(
			new Request(`http://localhost${jikuCssHref}`),
		);
		expect(versionedCss.headers.get("cache-control")).toContain("immutable");
		const versionedJs = await app.fetch(
			new Request(`http://localhost${jikuJsHref}`),
		);
		expect(versionedJs.headers.get("cache-control")).toContain("immutable");

		const fav = await app.fetch(new Request("http://localhost/favicon.ico"));
		expect(fav.status).toBe(200);
		expect(fav.headers.get("content-type")).toContain("image/svg+xml");
	});

	test("GET /docs, /docs/:lang/:slug, and /docs/setup/:slug render Jiku-authored playbook, interactive blocks, and setup guides", async () => {
		const indexRes = await app.fetch(new Request("http://localhost/docs"));
		expect(indexRes.status).toBe(200);
		const indexHtml = await indexRes.text();
		expect(indexHtml).toContain('id="playbook"');
		expect(indexHtml).not.toContain("/jiku.css?v=");
		expect(indexHtml).toContain("/docs/ja/workflow");
		expect(indexHtml).toContain("/docs/ja/directory-structure");
		expect(indexHtml).toContain("/docs/ja/quality-and-testing");
		expect(indexHtml).toContain("/docs/ja/ci-cd-and-security");
		expect(indexHtml).toContain("get_development_playbook");
		expect(indexHtml).toContain("get_project_blueprint");
		expect(indexHtml).toContain("https://mcp.kyosuke.dev/install.sh");
		expect(indexHtml).toContain("/docs/ja/commit");
		expect(indexHtml).toContain("/docs/ja/implementation");
		expect(indexHtml).toContain("/docs/setup/mac");

		const workflowRes = await app.fetch(
			new Request("http://localhost/docs/ja/workflow"),
		);
		expect(workflowRes.status).toBe(200);
		const workflowHtml = await workflowRes.text();
		expect(workflowHtml).toContain("/jiku.css?v=");
		expect(workflowHtml).toContain("/jiku-runtime.js?v=");
		expect(workflowHtml).toContain("PB-WORKFLOW-JA");
		expect(workflowHtml).toContain("開発の進め方・AI 協働ワークフロー");
		expect(workflowHtml).toContain('data-block-type="diagram"');
		expect(workflowHtml).toContain('data-block-type="table"');
		expect(workflowHtml).toContain('data-block-type="code_tabs"');
		expect(workflowHtml).toContain("<svg");
		expect(workflowHtml).toContain('href="/docs/ja/directory-structure"');
		expect(workflowHtml).toContain('href="/docs/ja/pull-request"');
		expect(workflowHtml).toContain('href="/docs/ja/implementation"');

		const structureEnRes = await app.fetch(
			new Request("http://localhost/docs/en/directory-structure"),
		);
		expect(structureEnRes.status).toBe(200);
		const structureEnHtml = await structureEnRes.text();
		expect(structureEnHtml).toContain("PB-STRUCTURE-EN");
		expect(structureEnHtml).toContain(
			"Standard Directory Structure &amp; Layer Architecture",
		);
		expect(structureEnHtml).toContain('data-block-type="code_tabs"');
		expect(structureEnHtml).toContain('data-block-type="diagram"');
		expect(structureEnHtml).toContain('href="/docs/en/workflow"');

		const qaRes = await app.fetch(
			new Request("http://localhost/docs/ja/quality-and-testing"),
		);
		expect(qaRes.status).toBe(200);
		const qaHtml = await qaRes.text();
		expect(qaHtml).toContain("品質保証・テスト・機械強制ルール");
		expect(qaHtml).toContain('data-block-type="permission_matrix"');

		const cicdRes = await app.fetch(
			new Request("http://localhost/docs/en/ci-cd-and-security"),
		);
		expect(cicdRes.status).toBe(200);
		const cicdHtml = await cicdRes.text();
		expect(cicdHtml).toContain(
			"CI/CD, Infrastructure &amp; Security Operations",
		);
		expect(cicdHtml).toContain('data-block-type="callout"');
		expect(cicdHtml).toContain('data-block-type="diagram"');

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
		const enReviewHtml = await enRes.text();
		expect(enReviewHtml).toContain("Code Review Perspectives");
		expect(enReviewHtml).toContain('data-block-type="checklist"');

		const implRes = await app.fetch(
			new Request("http://localhost/docs/ja/implementation"),
		);
		expect(implRes.status).toBe(200);
		const implHtml = await implRes.text();
		expect(implHtml).toContain("実装方式・実装ルール");
		expect(implHtml).toContain('data-block-type="compare"');
		expect(implHtml).toContain('href="/docs/ja/workflow"');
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
		const setupHtml = await setupRes.text();
		expect(setupHtml).toContain("SETUP-MAC");
		expect(setupHtml).toContain("Homebrew");
		expect(setupHtml).toContain('data-block-type="runbook"');

		const notFound = await app.fetch(
			new Request("http://localhost/docs/ja/nonexistent"),
		);
		expect(notFound.status).toBe(404);
	});

	test("Legacy GitHub Pages, setup, and /playbook URLs redirect with 301", async () => {
		const playbookShortcut = await app.fetch(
			new Request("http://localhost/playbook"),
		);
		expect(playbookShortcut.status).toBe(301);
		expect(playbookShortcut.headers.get("location")).toBe("/docs#playbook");

		const playbookEnShortcut = await app.fetch(
			new Request("http://localhost/playbook?lang=en"),
		);
		expect(playbookEnShortcut.status).toBe(301);
		expect(playbookEnShortcut.headers.get("location")).toBe(
			"/docs?lang=en#playbook",
		);

		const jaPlaybookLegacy = await app.fetch(
			new Request("http://localhost/ja/playbook/workflow.html"),
		);
		expect(jaPlaybookLegacy.status).toBe(301);
		expect(jaPlaybookLegacy.headers.get("location")).toBe("/docs/ja/workflow");

		const jaPlaybookJiku = await app.fetch(
			new Request("http://localhost/ja/playbook/workflow.jiku"),
		);
		expect(jaPlaybookJiku.status).toBe(301);
		expect(jaPlaybookJiku.headers.get("location")).toBe("/docs/ja/workflow");

		const enPlaybookLegacy = await app.fetch(
			new Request("http://localhost/en/playbook/directory-structure"),
		);
		expect(enPlaybookLegacy.status).toBe(301);
		expect(enPlaybookLegacy.headers.get("location")).toBe(
			"/docs/en/directory-structure",
		);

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

		const mismatchedCategory = await app.fetch(
			new Request("http://localhost/ja/code/workflow"),
		);
		expect(mismatchedCategory.status).toBe(404);
	});

	test("All 24 Jiku-rendered docs return 200 OK with resolved links and no private repo leaks", async () => {
		const slugs = [
			"workflow",
			"directory-structure",
			"quality-and-testing",
			"ci-cd-and-security",
			"implementation",
			"documentation",
			"commit",
			"issue",
			"pull-request",
			"review",
		] as const;

		for (const lang of ["ja", "en"] as const) {
			for (const slug of slugs) {
				const res = await app.fetch(
					new Request(`http://localhost/docs/${lang}/${slug}`),
				);
				expect(res.status).toBe(200);
				const html = await res.text();
				expect(html).toContain('class="spec-document jiku-embedded"');
				expect(html).not.toContain('href="spec://');
				expect(html).not.toMatch(/href="(?:\.\.?\/)[^"]*\.(?:md|jiku)"/);
				expect(html).not.toMatch(/\/(?:home|Users)\/[A-Za-z0-9._-]+/);
			}
		}

		for (const setupSlug of ["mac", "neovim", "nvm", "firebase"] as const) {
			const res = await app.fetch(
				new Request(`http://localhost/docs/setup/${setupSlug}`),
			);
			expect(res.status).toBe(200);
			const html = await res.text();
			expect(html).toContain('class="spec-document jiku-embedded"');
			expect(html).not.toContain('href="spec://');
			expect(html).not.toMatch(/\/(?:home|Users)\/[A-Za-z0-9._-]+/);
		}
	});

	test("escapeHtml escapes HTML special characters safely", () => {
		expect(escapeHtml(`<script>alert("x&'y")</script>`)).toBe(
			"&lt;script&gt;alert(&quot;x&amp;&#39;y&quot;)&lt;/script&gt;",
		);
	});
});
