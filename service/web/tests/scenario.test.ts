import { readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { app } from "../index";
import { GUIDELINE_CATALOG, SETUP_CATALOG } from "../src/data/docs";
import { PRODUCTS } from "../src/data/products";
import { escapeHtml } from "../src/lib/html";
import {
	FAVICON_SVG,
	JIKU_CSS,
	JIKU_CSS_HREF,
	JIKU_CSS_VERSION,
	JIKU_RUNTIME_HREF,
	JIKU_RUNTIME_JS,
	JIKU_RUNTIME_VERSION,
	STYLES_CSS,
	STYLES_VERSION,
} from "../src/views/assets";
import { describe, expect, test } from "bun:test";

function readAllWebSourceTs(): string {
	const srcRoot = resolve(import.meta.dir, "../src");
	const chunks: string[] = [];
	const walk = (dir: string) => {
		for (const entry of readdirSync(dir)) {
			const full = resolve(dir, entry);
			if (statSync(full).isDirectory()) {
				walk(full);
			} else if (entry.endsWith(".ts")) {
				chunks.push(readFileSync(full, "utf8"));
			}
		}
	};
	walk(srcRoot);
	return chunks.join("\n");
}

describe("Web scenario: multi-page bilingual navigation & content integrity", () => {
	test("visitor navigates hub, about, products, product details (with cyclic prev/next), work, and docs in JA and EN", async () => {
		// Hub in JA (default)
		const homeJaRes = await app.fetch(new Request("http://localhost/"));
		expect(homeJaRes.status).toBe(200);
		const homeJa = await homeJaRes.text();
		expect(homeJa).toContain(
			'<html lang="ja" data-lang="ja" data-theme="dark">',
		);
		expect(homeJa).toContain("kyosuke.dev");
		expect(homeJa).toContain('data-i18n="ja"');
		expect(homeJa).toContain('data-i18n="en"');
		expect(homeJa).not.toContain("ai.kyosuke.dev");
		expect(homeJa).toContain(
			"システムと AI の力で、ヒトを楽に、もっと自由に。",
		);
		expect(homeJa).toContain('href="https://www.accelhack.com"');
		expect(homeJa).not.toContain("Software Engineer");
		const expectedProductSequence = [
			"自社 AccelHack で行っているもの",
			"ADeT X",
			"Tenpla",
			"AI Pal",
			"個人開発",
			"usagi",
			"tora",
			"gutara arcade",
		];
		let homeCursor = -1;
		for (const label of expectedProductSequence) {
			const idx = homeJa.indexOf(label, homeCursor + 1);
			expect(idx).toBeGreaterThan(homeCursor);
			homeCursor = idx;
		}
		expect(homeJa).toContain("お仕事いつでも受け付けます");
		expect(homeJa).toContain("IT 顧問");
		expect(homeJa).toContain("Claude Code などの AI 勉強会");

		// Hub in EN
		const homeEnRes = await app.fetch(new Request("http://localhost/?lang=en"));
		expect(homeEnRes.status).toBe(200);
		const homeEn = await homeEnRes.text();
		expect(homeEn).toContain(
			'<html lang="en" data-lang="en" data-theme="dark">',
		);
		expect(homeEn).toContain("/docs/en/commit");

		// Health
		const healthRes = await app.fetch(new Request("http://localhost/health"));
		expect(healthRes.status).toBe(200);
		expect(await healthRes.json()).toEqual({
			status: "ok",
			service: "kyosuke-dev",
		});

		// About (mission / philosophy / stances / vision in action / career / capabilities + yank-target)
		const aboutHtml = await (
			await app.fetch(new Request("http://localhost/about"))
		).text();
		expect(aboutHtml).toContain("システムと AI の力で、");
		expect(aboutHtml).toContain("「つくること」は手段。");
		expect(aboutHtml).toContain("01 / OPTIMALITY");
		expect(aboutHtml).toContain("02 / DELIVERY");
		expect(aboutHtml).toContain("03 / COMPANION");
		const activitiesStart = aboutHtml.indexOf('id="activities"');
		const careerSectionStart = aboutHtml.indexOf('id="career"');
		const capabilitiesStart = aboutHtml.indexOf('id="capabilities"');
		expect(activitiesStart).toBeGreaterThan(-1);
		expect(careerSectionStart).toBeGreaterThan(activitiesStart);
		expect(capabilitiesStart).toBeGreaterThan(careerSectionStart);

		const activitiesSection = aboutHtml.slice(
			activitiesStart,
			careerSectionStart,
		);
		expect(activitiesSection).toContain("2023 - PRESENT");
		expect(activitiesSection).not.toContain(">CURRENT<");

		const careerSection = aboutHtml.slice(
			careerSectionStart,
			capabilitiesStart,
		);
		expect(careerSection).toContain("04 / CAREER");
		const expectedCareerSequence = [
			"2023 - PRESENT",
			"株式会社AccelHack",
			"2021 - 2023",
			"Lacicu",
			"CTO",
			"2019 - 2021",
			"Yahoo! Japan",
			"2019",
			"東京大学大学院を卒業",
		];
		let careerCursor = -1;
		for (const label of expectedCareerSequence) {
			const idx = careerSection.indexOf(label, careerCursor + 1);
			expect(idx).toBeGreaterThan(careerCursor);
			careerCursor = idx;
		}
		expect(careerSection).toContain(
			"Graduated from the Graduate School of The University of Tokyo",
		);
		expect(careerSection.match(/data-current="true"/g)?.length).toBe(1);
		expect(
			careerSection.match(
				/class="career-org-link" href="https:\/\/www\.accelhack\.com"/g,
			)?.length,
		).toBe(1);
		expect(careerSection.match(/class="career-role"/g)?.length).toBe(1);
		expect(aboutHtml).toContain("05 / CAPABILITIES AS MEANS");
		expect(aboutHtml).toContain("06 / LET'S TALK");
		expect(aboutHtml).toContain("LAYER 01 · UPPER");
		expect(aboutHtml).toContain("LAYER 02 · ARCHITECTURE");
		expect(aboutHtml).toContain("LAYER 03 · CRAFT");
		expect(aboutHtml).toContain('href="https://www.accelhack.com"');
		expect(aboutHtml).toContain("contact-card");
		expect(aboutHtml).toContain("contact-value yank-target");
		expect(aboutHtml).not.toContain("skills.toml");
		expect(aboutHtml).not.toContain("Software Engineer");

		// Products (PR #47 PRODUCTS mode badge & cleaned OSS list + PR #48 relative line numbers)
		const productsHtml = await (
			await app.fetch(new Request("http://localhost/products"))
		).text();
		expect(productsHtml).toContain(">PRODUCTS<");
		expect(productsHtml).not.toContain(">WORKS<");
		expect(productsHtml).toContain("data-filter-group");
		expect(productsHtml).toContain('data-filter="accelhack"');
		expect(productsHtml).toContain('data-filter="personal"');
		expect(productsHtml).toContain("data-relnum-list");
		expect(productsHtml).toContain('class="project-ln"');
		expect(productsHtml).toContain("mcp.kyosuke.dev");
		expect(productsHtml).not.toContain("usagi.ai");
		expect(productsHtml).not.toContain("https://github.com/kkyosuke/nvim");
		let productsCursor = -1;
		for (const label of expectedProductSequence) {
			const idx = productsHtml.indexOf(label, productsCursor + 1);
			expect(idx).toBeGreaterThan(productsCursor);
			productsCursor = idx;
		}

		// Every product detail page renders with cyclic prev/next pagination and PRODUCTS mode badge
		for (let index = 0; index < PRODUCTS.length; index++) {
			const product = PRODUCTS[index];
			if (!product) continue;
			const detailRes = await app.fetch(
				new Request(`http://localhost/products/${product.slug}`),
			);
			expect(detailRes.status).toBe(200);
			const detailHtml = await detailRes.text();
			expect(detailHtml).toContain(product.name);
			expect(detailHtml).toContain(">PRODUCTS<");
			const prev = PRODUCTS[(index - 1 + PRODUCTS.length) % PRODUCTS.length];
			const next = PRODUCTS[(index + 1) % PRODUCTS.length];
			if (prev) expect(detailHtml).toContain(`/products/${prev.slug}`);
			if (next) expect(detailHtml).toContain(`/products/${next.slug}`);
		}

		const missingProduct = await app.fetch(
			new Request("http://localhost/products/nonexistent"),
		);
		expect(missingProduct.status).toBe(404);

		// Work (PR #46 decision axes & guidelines grid + PR #48 yank-target)
		const workHtml = await (
			await app.fetch(new Request("http://localhost/work"))
		).text();
		expect(workHtml).toContain("01 / PURPOSE &amp; REALITY");
		expect(workHtml).toContain("02 / OPTIMALITY &amp; CONSTRAINTS");
		expect(workHtml).toContain("03 / DELIVERY &amp; AUTONOMY");
		expect(workHtml).toContain("01 // DEVELOPMENT");
		expect(workHtml).toContain("02 // IT ADVISORY");
		expect(workHtml).toContain("03 // AI WORKSHOPS");
		expect(workHtml).toContain("work-guidelines-grid");
		expect(workHtml).toContain("contact-value yank-target");

		// Docs index + MCP sync panel + every guideline (playbook/rules/code) in JA/EN + every setup note
		const docsIndexHtml = await (
			await app.fetch(new Request("http://localhost/docs"))
		).text();
		expect(docsIndexHtml).toContain("mcp-sync-panel");
		expect(docsIndexHtml).toContain("get_development_playbook");
		expect(docsIndexHtml).not.toContain("/jiku.css");
		expect(docsIndexHtml).not.toContain("/jiku-runtime.js");
		expect(docsIndexHtml).not.toContain('id="reader-toc-bar"');
		expect(homeJa).not.toContain("/jiku.css");
		expect(homeJa).not.toContain("/jiku-runtime.js");
		expect(homeJa).not.toContain('id="reader-toc-bar"');
		for (const guideline of GUIDELINE_CATALOG) {
			expect(docsIndexHtml).toContain(`/docs/ja/${guideline.topic}`);
			for (const lang of ["ja", "en"] as const) {
				const res = await app.fetch(
					new Request(`http://localhost/docs/${lang}/${guideline.topic}`),
				);
				expect(res.status).toBe(200);
				const html = await res.text();
				expect(html).toContain(escapeHtml(guideline.title[lang]));
				expect(html).toContain('class="spec-document jiku-embedded"');
				expect(html).toContain(`data-spec-key="${guideline.specKey[lang]}"`);
				expect(html).toContain(JIKU_CSS_HREF);
				expect(html).toContain(JIKU_RUNTIME_HREF);
				expect(html).toContain("GitHub (.jiku)");
				expect(html).toContain('id="reader-toc-bar"');
				expect(html).toContain('id="reader-toc-toggle"');
				expect(html).toContain('aria-controls="reader-sidebar"');
				expect(html).toContain('id="reader-toc-backdrop"');
				expect(html).toContain('data-reader-tab="docs"');
				expect(html).toContain('data-reader-tab="sections"');
				const sidebarMatch = html.match(
					/<aside class="reader-sidebar"[\s\S]*?<\/aside>/,
				);
				expect(sidebarMatch?.[0]).toBeTruthy();
				expect(sidebarMatch?.[0]).not.toContain("&amp;amp;");
			}
		}

		for (const setupGuide of SETUP_CATALOG) {
			expect(docsIndexHtml).toContain(`/docs/setup/${setupGuide.topic}`);
			const res = await app.fetch(
				new Request(`http://localhost/docs/setup/${setupGuide.topic}`),
			);
			expect(res.status).toBe(200);
			const html = await res.text();
			expect(html).toContain(setupGuide.title);
			expect(html).toContain('class="spec-document jiku-embedded"');
			expect(html).toContain(`data-spec-key="${setupGuide.specKey}"`);
			expect(html).toContain(JIKU_CSS_HREF);
			expect(html).toContain(JIKU_RUNTIME_HREF);
			expect(html).toContain('id="reader-toc-bar"');
			expect(html).toContain('id="reader-toc-toggle"');
			expect(html).toContain('id="reader-panel-sections"');
			const sidebarMatch = html.match(
				/<aside class="reader-sidebar"[\s\S]*?<\/aside>/,
			);
			expect(sidebarMatch?.[0]).toBeTruthy();
			expect(sidebarMatch?.[0]).not.toContain("&amp;amp;");
		}

		expect(
			(await app.fetch(new Request("http://localhost/docs/fr/commit"))).status,
		).toBe(404);
		expect(
			(await app.fetch(new Request("http://localhost/docs/ja/nonexistent")))
				.status,
		).toBe(404);
		expect(
			(await app.fetch(new Request("http://localhost/docs/setup/nonexistent")))
				.status,
		).toBe(404);
	});

	test("embeds valid Vim motion enhancements, searchable palette JSON index, and syntactically valid inline scripts", async () => {
		const homeHtml = await (
			await app.fetch(new Request("http://localhost/"))
		).text();

		expect(homeHtml).toContain('id="term-cursor-pos"');
		expect(homeHtml).toContain('id="vim-palette-backdrop"');
		expect(homeHtml).toContain('id="vim-echo-toast"');
		expect(homeHtml).toContain('data-open-palette="command"');
		expect(homeHtml).toContain('data-open-palette="find"');

		const jsonMatch = homeHtml.match(
			/<script type="application\/json" id="vim-palette-data">([\s\S]*?)<\/script>/,
		);
		expect(jsonMatch?.[1]).toBeTruthy();
		const entries = JSON.parse(jsonMatch?.[1] ?? "[]") as Array<{
			id: string;
			href?: string;
			docSlug?: string;
		}>;
		expect(entries.length).toBeGreaterThanOrEqual(
			5 + PRODUCTS.length + GUIDELINE_CATALOG.length + SETUP_CATALOG.length + 2,
		);
		expect(entries.some((entry) => entry.href === "/products/usagi")).toBe(
			true,
		);
		expect(entries.some((entry) => entry.href === "/products/adet-x")).toBe(
			true,
		);
		expect(entries.some((entry) => entry.docSlug === "commit")).toBe(true);
		expect(entries.some((entry) => entry.docSlug === "workflow")).toBe(true);
		expect(entries.some((entry) => entry.href === "/docs/setup/neovim")).toBe(
			true,
		);

		const inlineScripts = [
			...homeHtml.matchAll(/<script>([\s\S]*?)<\/script>/g),
		];
		expect(inlineScripts.length).toBeGreaterThanOrEqual(3);
		for (const match of inlineScripts) {
			const code = match[1] ?? "";
			expect(() => new Function(code)).not.toThrow();
		}
	});

	test("renders finalized contact@kyosuke.dev links and copy targets without placeholder wording across hub, about, and work", async () => {
		const [homeHtml, aboutHtml, workHtml] = await Promise.all(
			["/", "/about", "/work"].map(async (path) => {
				const res = await app.fetch(new Request(`http://localhost${path}`));
				expect(res.status).toBe(200);
				return res.text();
			}),
		);

		expect(homeHtml).toContain(
			'<a class="syn-link" href="mailto:contact@kyosuke.dev">"contact@kyosuke.dev"</a>',
		);
		expect(aboutHtml).toContain(
			'data-copy-text="contact@kyosuke.dev">contact@kyosuke.dev · copy</button>',
		);

		for (const html of [homeHtml, aboutHtml, workHtml]) {
			expect(html).not.toContain("差し替え予定");
			expect(html).not.toContain("Update placeholder");
			expect(html).not.toContain("実アドレスに変更");
			expect(html).not.toContain("editable in profile.ts");
		}

		for (const html of [aboutHtml, workHtml]) {
			expect(html).toContain(
				'<a href="mailto:contact@kyosuke.dev" class="contact-value yank-target">contact@kyosuke.dev</a>',
			);
			expect(html).toContain('data-copy-text="contact@kyosuke.dev"');
			expect(html).toContain(
				'<span data-i18n="ja">Email</span><span data-i18n="en">Email</span>',
			);
			expect(html).toContain(
				"構想整理・伴走開発・IT 顧問・AI 勉強会のご相談はこちら",
			);
		}
	});
});

describe("Web scenario: legacy redirects, asset caching, and Worker env overrides", () => {
	test("legacy GitHub Pages, playbook, setup, and product URLs issue 301 redirects and reject unknown/mismatched targets", async () => {
		const redirectCases: Array<[string, string]> = [
			["/playbook", "/docs#playbook"],
			["/playbook?lang=en", "/docs?lang=en#playbook"],
			["/playbook?lang=invalid", "/docs#playbook"],
			["/ja", "/docs?lang=ja"],
			["/ja/", "/docs?lang=ja"],
			["/en", "/docs?lang=en"],
			["/en/index.html", "/docs?lang=en"],
			["/ja/playbook/workflow.html", "/docs/ja/workflow"],
			["/ja/playbook/workflow.jiku", "/docs/ja/workflow"],
			["/en/playbook/directory-structure.md", "/docs/en/directory-structure"],
			["/ja/code/review.html", "/docs/ja/review"],
			["/ja/code/review.md", "/docs/ja/review"],
			["/ja/code/review.jiku", "/docs/ja/review"],
			["/en/code/commit", "/docs/en/commit"],
			["/ja/rules/implementation.html", "/docs/ja/implementation"],
			["/setup/mac", "/docs/setup/mac"],
			["/setup/mac?lang=en", "/docs/setup/mac?lang=en"],
			["/setup/mac?lang=invalid", "/docs/setup/mac"],
			["/products/gutara-games", "/products/gutara-arcade"],
			["/products/gutara-games?lang=en", "/products/gutara-arcade?lang=en"],
			["/products/gutara-games?lang=invalid", "/products/gutara-arcade"],
		];

		for (const [legacyPath, expectedLocation] of redirectCases) {
			const res = await app.fetch(new Request(`http://localhost${legacyPath}`));
			expect(res.status).toBe(301);
			expect(res.headers.get("location")).toBe(expectedLocation);
		}

		const notFoundPaths = [
			"/fr",
			"/fr/",
			"/fr/index.html",
			"/fr/code/commit.html",
			"/ja/code/workflow.html",
			"/ja/unknown/commit.html",
			"/ja/code/unknown.html",
			"/ja/rules/unknown.md",
			"/ja/rules/unknown.jiku",
			"/setup/unknown",
		];
		for (const path of notFoundPaths) {
			const res = await app.fetch(new Request(`http://localhost${path}`));
			expect(res.status).toBe(404);
		}
	});

	test("styles.css, jiku.css, and jiku-runtime.js enforce nosniff and versioned cache-control; favicon and bindings work", async () => {
		const unversionedCss = await app.fetch(
			new Request("http://localhost/styles.css"),
		);
		expect(unversionedCss.status).toBe(200);
		expect(unversionedCss.headers.get("content-type")).toContain("text/css");
		expect(unversionedCss.headers.get("x-content-type-options")).toBe(
			"nosniff",
		);
		expect(unversionedCss.headers.get("cache-control")).toBe(
			"public, max-age=300, must-revalidate",
		);
		const cssBody = await unversionedCss.text();
		expect(cssBody).toBe(STYLES_CSS);
		expect(cssBody).toContain(".identity-card");
		expect(cssBody).toContain(".stance-grid");
		expect(cssBody).toContain(".career-panel");
		expect(cssBody).toContain(".career-timeline");
		expect(cssBody).toContain(".capability-layer");
		expect(cssBody).toContain(".smear-nav-indicator");
		expect(cssBody).toContain(".buffer-cursorline");
		expect(cssBody).toContain("@keyframes yank-flash");
		expect(cssBody).toContain(".vim-palette-dialog");
		expect(cssBody).toContain(".product-card::before");
		expect(cssBody).toContain(".product-card::after");

		const versionedCss = await app.fetch(
			new Request(`http://localhost/styles.css?v=${STYLES_VERSION}`),
		);
		expect(versionedCss.status).toBe(200);
		expect(versionedCss.headers.get("cache-control")).toBe(
			"public, max-age=31536000, immutable",
		);

		const unversionedJikuCss = await app.fetch(
			new Request("http://localhost/jiku.css"),
		);
		expect(unversionedJikuCss.status).toBe(200);
		expect(unversionedJikuCss.headers.get("content-type")).toContain(
			"text/css",
		);
		expect(unversionedJikuCss.headers.get("x-content-type-options")).toBe(
			"nosniff",
		);
		expect(unversionedJikuCss.headers.get("cache-control")).toBe(
			"public, max-age=300, must-revalidate",
		);
		expect(await unversionedJikuCss.text()).toBe(JIKU_CSS);

		const versionedJikuCss = await app.fetch(
			new Request(`http://localhost/jiku.css?v=${JIKU_CSS_VERSION}`),
		);
		expect(versionedJikuCss.status).toBe(200);
		expect(versionedJikuCss.headers.get("cache-control")).toBe(
			"public, max-age=31536000, immutable",
		);

		const unversionedRuntime = await app.fetch(
			new Request("http://localhost/jiku-runtime.js"),
		);
		expect(unversionedRuntime.status).toBe(200);
		expect(unversionedRuntime.headers.get("content-type")).toContain(
			"text/javascript",
		);
		expect(unversionedRuntime.headers.get("x-content-type-options")).toBe(
			"nosniff",
		);
		expect(unversionedRuntime.headers.get("cache-control")).toBe(
			"public, max-age=300, must-revalidate",
		);
		expect(await unversionedRuntime.text()).toBe(JIKU_RUNTIME_JS);

		const versionedRuntime = await app.fetch(
			new Request(`http://localhost/jiku-runtime.js?v=${JIKU_RUNTIME_VERSION}`),
		);
		expect(versionedRuntime.status).toBe(200);
		expect(versionedRuntime.headers.get("cache-control")).toBe(
			"public, max-age=31536000, immutable",
		);

		const faviconRes = await app.fetch(
			new Request("http://localhost/favicon.ico"),
		);
		expect(faviconRes.status).toBe(200);
		expect(faviconRes.headers.get("content-type")).toContain("image/svg+xml");
		expect(await faviconRes.text()).toBe(FAVICON_SVG);

		// Custom Cloudflare Worker bindings override links in rendered HTML
		const customHome = await app.fetch(new Request("http://localhost/"), {
			SITE_URL: "https://staging.kyosuke.dev",
			MCP_URL: "https://staging-mcp.kyosuke.dev",
		});
		const customHtml = await customHome.text();
		expect(customHtml).toContain("https://staging.kyosuke.dev/products");
		expect(customHtml).toContain("https://staging-mcp.kyosuke.dev");
	});
});

describe("Web scenario: CSS hygiene guard (zero dead CSS classes or variables)", () => {
	test("every CSS class and custom property in styles.css is actively referenced", () => {
		const cssNoComments = STYLES_CSS.replace(/\/\*[\s\S]*?\*\//g, "");
		const cssClasses = new Set<string>();
		for (const match of cssNoComments.matchAll(
			/(?<![0-9])\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g,
		)) {
			if (match[1]) cssClasses.add(match[1]);
		}

		const tsSource = readAllWebSourceTs();
		const usedTokens = new Set<string>();
		for (const match of tsSource.matchAll(/class="([^"]+)"/g)) {
			const cleaned = (match[1] ?? "").replace(/\$\{[^}]+\}/g, " ");
			for (const token of cleaned.split(/\s+/)) {
				if (token) usedTokens.add(token);
			}
		}
		for (const match of tsSource.matchAll(/class='([^']+)'/g)) {
			const cleaned = (match[1] ?? "").replace(/\$\{[^}]+\}/g, " ");
			for (const token of cleaned.split(/\s+/)) {
				if (token) usedTokens.add(token);
			}
		}
		for (const match of tsSource.matchAll(/className\s*[:=]\s*"([^"]+)"/g)) {
			for (const token of (match[1] ?? "").split(/\s+/)) {
				if (token) usedTokens.add(token);
			}
		}
		for (const match of tsSource.matchAll(
			/classList\.(?:add|remove|toggle|contains)\("([^"]+)"\)/g,
		)) {
			if (match[1]) usedTokens.add(match[1]);
		}
		for (const match of tsSource.matchAll(
			/(?:querySelector(?:All)?|closest)\(["']([^"']+)["']\)/g,
		)) {
			for (const cls of (match[1] ?? "").matchAll(
				/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g,
			)) {
				if (cls[1]) usedTokens.add(cls[1]);
			}
		}
		for (const match of tsSource.matchAll(
			/["'\s](is-[a-z-]+|nav-[a-z-]+|vim-item-[a-z-]+|activity-[a-z-]+|capability-[a-z-]+|doc-card-featured|tag-row|work-preview-tags)(?=["'\s])/g,
		)) {
			if (match[1]) usedTokens.add(match[1]);
		}

		const unusedClasses = [...cssClasses]
			.filter((name) => !usedTokens.has(name))
			.sort();
		expect(unusedClasses).toEqual([]);

		const definedVars = new Set<string>();
		for (const match of cssNoComments.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) {
			if (match[1]) definedVars.add(match[1]);
		}
		const usedVars = new Set<string>();
		for (const match of cssNoComments.matchAll(/var\((--[a-zA-Z0-9-]+)/g)) {
			if (match[1]) usedVars.add(match[1]);
		}
		const unusedVars = [...definedVars]
			.filter((name) => !usedVars.has(name))
			.sort();
		expect(unusedVars).toEqual([]);
	});

	test("every CSS class in jiku-bridge.css matches an active Jiku or web source class", () => {
		const bridgeCss = readFileSync(
			resolve(import.meta.dir, "../src/views/jiku-bridge.css"),
			"utf8",
		).replace(/\/\*[\s\S]*?\*\//g, "");
		const generatedJikuHtml = readFileSync(
			resolve(import.meta.dir, "../src/generated/jiku-docs.json"),
			"utf8",
		);
		const generatedJikuCss = readFileSync(
			resolve(import.meta.dir, "../src/generated/jiku.css"),
			"utf8",
		);
		const generatedRuntime = readFileSync(
			resolve(import.meta.dir, "../src/generated/jiku-runtime.txt"),
			"utf8",
		);
		const tsSource = readAllWebSourceTs();
		const referenceCorpus = [
			generatedJikuHtml,
			generatedJikuCss,
			generatedRuntime,
			tsSource,
		].join("\n");

		const bridgeClasses = new Set<string>();
		for (const match of bridgeCss.matchAll(
			/(?<![0-9])\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g,
		)) {
			if (match[1]) bridgeClasses.add(match[1]);
		}

		const deadBridgeClasses = [...bridgeClasses]
			.filter((name) => !referenceCorpus.includes(name))
			.sort();
		expect(deadBridgeClasses).toEqual([]);
	});
});
