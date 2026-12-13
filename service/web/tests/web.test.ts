import { app } from "../index";
import { renderMarkdown } from "../src/lib/markdown";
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
		expect(html).toContain('href="https://www.accelhack.com"');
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
		expect(aboutHtml).not.toContain('id="hero-spotlight-bg"');
		expect(aboutHtml).toContain('href="https://www.accelhack.com"');

		const productsRes = await app.fetch(
			new Request("http://localhost/products"),
		);
		expect(productsRes.status).toBe(200);
		const productsHtml = await productsRes.text();
		expect(productsHtml).toContain("data-filter-group");
		expect(productsHtml).toContain('data-filter="accelhack"');
		expect(productsHtml).toContain('data-filter="personal"');
		expect(productsHtml).toContain("mcp.kyosuke.dev");
		expect(productsHtml).toContain(">PRODUCTS<");
		expect(productsHtml).not.toContain(">WORKS<");
		expect(productsHtml).not.toContain("usagi.ai");
		expect(productsHtml).not.toContain("https://github.com/kkyosuke/nvim");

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
		const usagiHtml = await usagiRes.text();
		expect(usagiHtml).toContain("usagi session cache");
		expect(usagiHtml).toContain(">PRODUCTS<");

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
		expect(workHtml).toContain("work-guidelines-grid");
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
		expect(css).toContain(".hero-spotlight-bg");
		expect(css).toContain(".spotlight-char");

		const fav = await app.fetch(new Request("http://localhost/favicon.ico"));
		expect(fav.status).toBe(200);
		expect(fav.headers.get("content-type")).toContain("image/svg+xml");
	});

	test("GET /docs, /docs/:lang/:slug, and /docs/setup/:slug render playbook, MCP sync panel, tables, and Markdown docs", async () => {
		const indexRes = await app.fetch(new Request("http://localhost/docs"));
		expect(indexRes.status).toBe(200);
		const indexHtml = await indexRes.text();
		expect(indexHtml).toContain('id="playbook"');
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
		expect(workflowHtml).toContain("開発の進め方・AI 協働ワークフロー");
		expect(workflowHtml).toContain('<table class="md-table">');
		expect(workflowHtml).toContain('href="/docs/ja/directory-structure"');
		expect(workflowHtml).toContain('href="/docs/ja/pull-request"');
		expect(workflowHtml).toContain('href="/docs/ja/implementation"');

		const structureEnRes = await app.fetch(
			new Request("http://localhost/docs/en/directory-structure"),
		);
		expect(structureEnRes.status).toBe(200);
		const structureEnHtml = await structureEnRes.text();
		expect(structureEnHtml).toContain(
			"Standard Directory Structure &amp; Layer Architecture",
		);
		expect(structureEnHtml).toContain('<table class="md-table">');
		expect(structureEnHtml).toContain('href="/docs/en/workflow"');

		const qaRes = await app.fetch(
			new Request("http://localhost/docs/ja/quality-and-testing"),
		);
		expect(qaRes.status).toBe(200);
		expect(await qaRes.text()).toContain("品質保証・テスト・機械強制ルール");

		const cicdRes = await app.fetch(
			new Request("http://localhost/docs/en/ci-cd-and-security"),
		);
		expect(cicdRes.status).toBe(200);
		expect(await cicdRes.text()).toContain(
			"CI/CD, Infrastructure &amp; Security Operations",
		);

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
		expect(await setupRes.text()).toContain("Homebrew");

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

	test("All bilingual playbook, rules, and code docs render 200 OK with clean markdown and no private repo leaks", async () => {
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
				expect(html).not.toContain('href="#"');
				expect(html).not.toMatch(/href="(?:\.\.?\/)[^"]*\.md"/);
				expect(html).not.toContain("**<code>");
				expect(html).not.toContain("</code>**");
			}
		}
	});

	test("renderMarkdown handles edge cases safely: H1-H6, bold+code, nested ol, pipe tables, links, and XSS", () => {
		// H5, H6, and `#123` paragraph line must terminate cleanly without hanging
		const headingsHtml = renderMarkdown(
			"##### Heading Five\n###### Heading Six\n#123 issue reference",
		);
		expect(headingsHtml).toContain("<h5");
		expect(headingsHtml).toContain("<h6");
		expect(headingsHtml).toContain("<p>#123 issue reference</p>");

		// Bold wrapping inline code and inline code inside links + anchor fragments
		const inlineHtml = renderMarkdown(
			"**Thin Root, Canonical `doc/`** and **`.drawio.svg`** and [`AGENTS.md`](./workflow.md#step-1)",
			{ docLang: "en" },
		);
		expect(inlineHtml).toContain(
			"<strong>Thin Root, Canonical <code>doc/</code></strong>",
		);
		expect(inlineHtml).toContain("<strong><code>.drawio.svg</code></strong>");
		expect(inlineHtml).toContain(
			'<a href="/docs/en/workflow#step-1"><code>AGENTS.md</code></a>',
		);

		// Query string URLs must not be double-escaped, and protocol-relative URLs must be blocked
		const linksHtml = renderMarkdown(
			"[Query](https://example.com/?a=1&b=2) and [Evil](//evil.example/x)",
		);
		expect(linksHtml).toContain('href="https://example.com/?a=1&amp;b=2"');
		expect(linksHtml).not.toContain("&amp;amp;");
		expect(linksHtml).toContain('<a href="#">Evil</a>');

		// Ordered list with nested bullets must stay inside one continuous <ol>
		const nestedOlHtml = renderMarkdown(
			"1. **First**:\n   - Sub A\n   - Sub B\n2. **Second**:\n   - Sub C",
		);
		expect(nestedOlHtml.match(/<ol>/g)?.length).toBe(1);
		expect(nestedOlHtml).toContain(
			"<ul>\n<li>Sub A</li>\n<li>Sub B</li>\n</ul>",
		);

		// GFM table with pipe inside code span, escaped pipe, empty cell, and mismatched-column rejection
		const tableHtml = renderMarkdown(
			[
				"| Pattern | Detail | Notes |",
				"| :--- | :--- | :--- |",
				"| `a | b` | x \\| y |  |",
			].join("\n"),
		);
		expect(tableHtml).toContain("<code>a | b</code>");
		expect(tableHtml).toContain("x | y");
		expect(tableHtml).toContain('<td style="text-align:left"></td>');

		const invalidTableHtml = renderMarkdown("| A | B |\n| :--- |\n| 1 | 2 |");
		expect(invalidTableHtml).not.toContain("<table");

		// XSS escaping
		const xssHtml = renderMarkdown("<script>alert(1)</script>");
		expect(xssHtml).not.toContain("<script>");
		expect(xssHtml).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
	});

	test("Vim motion enhancements (01 Smear, 02 Relnum, 05 Yank, 06 Palette, 07 Gitsigns) are wired cleanly", async () => {
		const homeRes = await app.fetch(new Request("http://localhost/"));
		expect(homeRes.status).toBe(200);
		const homeHtml = await homeRes.text();

		// 02: Hero relative line number footer readout
		expect(homeHtml).toContain('id="term-cursor-pos"');
		// 06: Hidden ':' / '/' palette modal, footer triggers, and Vim echo toast
		expect(homeHtml).toContain('id="vim-palette-backdrop"');
		expect(homeHtml).toContain('id="vim-echo-toast"');
		expect(homeHtml).toContain('data-open-palette="command"');
		expect(homeHtml).toContain('data-open-palette="find"');

		// Verify embedded palette JSON parses cleanly and stays synced with site data
		const paletteMatch = homeHtml.match(
			/<script type="application\/json" id="vim-palette-data">([\s\S]*?)<\/script>/,
		);
		expect(paletteMatch?.[1]).toBeDefined();
		const paletteEntries = JSON.parse(paletteMatch?.[1] ?? "[]") as Array<{
			id: string;
			href?: string;
			docSlug?: string;
		}>;
		expect(paletteEntries.some((e) => e.href === "/products/usagi")).toBe(true);
		expect(paletteEntries.some((e) => e.href === "/products/adet-x")).toBe(
			true,
		);
		expect(paletteEntries.some((e) => e.docSlug === "commit")).toBe(true);
		expect(paletteEntries.some((e) => e.docSlug === "workflow")).toBe(true);
		expect(paletteEntries.some((e) => e.href === "/docs/setup/neovim")).toBe(
			true,
		);

		// Verify inline scripts (init, Vim motion, and Hero spotlight extraScripts) parse without syntax errors
		const scriptMatches = Array.from(
			homeHtml.matchAll(/<script>([\s\S]*?)<\/script>/g),
		);
		expect(scriptMatches.length).toBeGreaterThanOrEqual(3);
		for (const match of scriptMatches) {
			const code = match[1] ?? "";
			expect(() => new Function(code)).not.toThrow();
		}

		// 02 on /products OSS list & 05 Yank target on /about and /work
		const productsHtml = await (
			await app.fetch(new Request("http://localhost/products"))
		).text();
		expect(productsHtml).toContain("data-relnum-list");
		expect(productsHtml).toContain('class="project-ln"');

		const aboutHtml = await (
			await app.fetch(new Request("http://localhost/about"))
		).text();
		expect(aboutHtml).toContain("contact-value yank-target");

		const workHtml = await (
			await app.fetch(new Request("http://localhost/work"))
		).text();
		expect(workHtml).toContain("contact-value yank-target");

		// CSS rules for all 5 Vim motion features
		const css = await (
			await app.fetch(new Request("http://localhost/styles.css"))
		).text();
		expect(css).toContain(".smear-nav-indicator");
		expect(css).toContain(".buffer-cursorline");
		expect(css).toContain("@keyframes yank-flash");
		expect(css).toContain(".vim-palette-dialog");
		expect(css).toContain(".product-card::before");
		expect(css).toContain(".product-card::after");
	});
});
