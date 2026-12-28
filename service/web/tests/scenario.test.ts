import { readdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { app } from "../index";
import { GUIDELINE_CATALOG, SETUP_CATALOG } from "../src/data/docs";
import { PRODUCTS } from "../src/data/products";
import { handleServerError } from "../src/handlers/web";
import { escapeHtml } from "../src/lib/html";
import {
	BOOT_JS,
	BOOT_JS_HREF,
	BOOT_JS_VERSION,
	CONTACT_FORM_JS,
	CONTACT_FORM_JS_HREF,
	CONTACT_FORM_JS_VERSION,
	FAVICON_SVG,
	HERO_SPOTLIGHT_JS,
	HERO_SPOTLIGHT_JS_HREF,
	HERO_SPOTLIGHT_JS_VERSION,
	JIKU_CSS,
	JIKU_CSS_HREF,
	JIKU_CSS_VERSION,
	JIKU_RUNTIME_HREF,
	JIKU_RUNTIME_JS,
	JIKU_RUNTIME_VERSION,
	NOT_FOUND_JS,
	NOT_FOUND_JS_HREF,
	NOT_FOUND_JS_VERSION,
	STYLES_CSS,
	STYLES_VERSION,
	VIM_APP_JS,
	VIM_APP_JS_HREF,
	VIM_APP_JS_VERSION,
	VIM_INDEX_HREF,
	VIM_INDEX_JSON,
	VIM_INDEX_VERSION,
} from "../src/views/assets";
import { renderPlayfulClientJs } from "../src/views/playful-script";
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
		expect(homeJa).toContain("システムと AI の力で、");
		expect(homeJa).toContain("ヒトを楽に、もっと自由に。");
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
		expect(healthRes.headers.get("cache-control")).toBe("no-store");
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
			"CTO",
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
		expect(careerSection.match(/class="career-role"/g)?.length).toBe(2);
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

	test("serves externalized Vim scripts, lazy /vim-index.json corpus, Jiku outline, and zero inline executable scripts", async () => {
		const homeRes = await app.fetch(new Request("http://localhost/"));
		expect(homeRes.status).toBe(200);
		expect(homeRes.headers.get("cache-control")).toBe(
			"public, max-age=60, s-maxage=300, stale-while-revalidate=600",
		);
		expect(homeRes.headers.get("x-frame-options")).toBe("DENY");
		expect(homeRes.headers.get("x-content-type-options")).toBe("nosniff");
		expect(homeRes.headers.get("referrer-policy")).toBe(
			"strict-origin-when-cross-origin",
		);
		expect(homeRes.headers.get("permissions-policy")).toContain("camera=()");
		const homeCsp = homeRes.headers.get("content-security-policy") ?? "";
		expect(homeCsp).toContain("script-src 'self'");
		expect(homeCsp).not.toContain("script-src 'self' 'unsafe-inline'");
		expect(homeCsp).not.toContain("challenges.cloudflare.com");

		const homeHtml = await homeRes.text();
		expect(Buffer.byteLength(homeHtml)).toBeLessThan(65_000);
		expect(homeHtml).toContain(
			'<meta name="view-transition" content="same-origin" />',
		);
		expect(homeHtml).toContain(`<script src="${BOOT_JS_HREF}"></script>`);
		expect(homeHtml).toContain(
			`<script defer src="${VIM_APP_JS_HREF}"></script>`,
		);
		expect(homeHtml).toContain(
			`<script defer src="${HERO_SPOTLIGHT_JS_HREF}"></script>`,
		);
		expect(homeHtml).toContain(`data-vim-index-url="${VIM_INDEX_HREF}"`);
		expect(homeHtml).not.toContain('id="vim-palette-data"');
		expect(homeHtml).not.toContain('id="vim-grep-data"');
		expect(homeHtml).not.toMatch(
			/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>[\s\S]*?<\/script>/i,
		);

		expect(homeHtml).toContain('id="nav-about"');
		expect(homeHtml).toContain('id="nav-products"');
		expect(homeHtml).toContain('id="nav-work"');
		expect(homeHtml).toContain('id="nav-docs"');
		expect(homeHtml).toContain('id="which-key-toggle"');
		expect(homeHtml).toContain('id="reading-progress"');
		expect(homeHtml).toContain('id="term-cursor-pos"');
		expect(homeHtml).toContain("data-interactive-buffer");
		expect(homeHtml).toContain('id="vim-palette-backdrop"');
		expect(homeHtml).toContain('id="vim-mode-grep"');
		expect(homeHtml).toContain('id="vim-search-bar"');
		expect(homeHtml).toContain('id="vim-whichkey"');
		expect(homeHtml).toContain('id="vim-flash-layer"');
		expect(homeHtml).toContain('id="vim-showcmd"');
		expect(homeHtml).toContain('id="vim-zen-exit"');
		expect(homeHtml).toContain('id="vim-echo-toast"');
		expect(homeHtml).toContain('data-open-palette="command"');
		expect(homeHtml).toContain('data-open-palette="find"');
		expect(homeHtml).toContain('data-open-inpage-search="true"');
		expect(homeHtml).toContain('data-open-flash="true"');
		expect(homeHtml).toContain('data-open-whichkey="true"');

		const indexRes = await app.fetch(
			new Request(`http://localhost${VIM_INDEX_HREF}`),
		);
		expect(indexRes.status).toBe(200);
		expect(indexRes.headers.get("content-type")).toContain("application/json");
		expect(indexRes.headers.get("cache-control")).toBe(
			"public, max-age=31536000, immutable",
		);
		const indexPayload = (await indexRes.json()) as {
			entries: Array<{ id: string; href?: string; docSlug?: string }>;
			grep: Array<{
				path: string;
				section: string;
				badge: string;
				title: string;
				snippet: string;
				href: string;
			}>;
		};
		expect(indexPayload.entries.length).toBeGreaterThanOrEqual(
			5 + PRODUCTS.length + GUIDELINE_CATALOG.length + SETUP_CATALOG.length + 2,
		);
		expect(
			indexPayload.entries.some((entry) => entry.href === "/products/usagi"),
		).toBe(true);
		expect(
			indexPayload.entries.some((entry) => entry.href === "/products/adet-x"),
		).toBe(true);
		expect(
			indexPayload.entries.some((entry) => entry.docSlug === "commit"),
		).toBe(true);
		expect(
			indexPayload.entries.some((entry) => entry.docSlug === "workflow"),
		).toBe(true);
		expect(
			indexPayload.entries.some((entry) => entry.href === "/docs/setup/neovim"),
		).toBe(true);
		expect(indexPayload.grep.length).toBeGreaterThan(40);
		expect(
			indexPayload.grep.some((entry) =>
				entry.href.startsWith("/docs/ja/workflow#"),
			),
		).toBe(true);
		expect(
			indexPayload.grep.some((entry) => entry.href === "/products/adet-x"),
		).toBe(true);

		// Docs reader IDE enhancements integrated cleanly alongside Jiku renderer
		const workflowHtml = await (
			await app.fetch(new Request("http://localhost/docs/ja/workflow"))
		).text();
		expect(workflowHtml).toContain('data-doc-route="true"');
		expect(workflowHtml).toContain(
			'class="container reader-layout has-outline"',
		);
		expect(workflowHtml).toContain('class="reader-outline"');
		expect(workflowHtml).toContain('id="outline-smear"');
		expect(workflowHtml).toContain('class="reader-reading-meta"');
		expect(workflowHtml).toContain(
			'data-open-inpage-search="true">/ search</button>',
		);
		expect(workflowHtml).toContain('data-toggle-zen="true">:zen</button>');
		expect(workflowHtml).toContain('class="spec-document jiku-embedded"');

		// Product detail architecture panel & view-transition title
		const adetxHtml = await (
			await app.fetch(new Request("http://localhost/products/adet-x"))
		).text();
		expect(adetxHtml).toContain("view-transition-name: product-adet-x");
		expect(adetxHtml).toContain('class="panel arch-panel"');
		expect(adetxHtml).toContain('class="arch-node"');
		expect(adetxHtml).toContain('class="arch-arrow"');
		expect(adetxHtml).toContain(">yy copy</button>");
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
			expect(html).toContain('action="/api/contact"');
			expect(html).toContain('enctype="multipart/form-data"');
			expect(html).not.toContain("novalidate");
			expect(html).toContain(
				`<script defer src="${CONTACT_FORM_JS_HREF}"></script>`,
			);
			expect(html).toContain("data-contact-form");
			expect(html).toContain('name="name"');
			expect(html).toContain('name="email"');
			expect(html).toContain('name="phone"');
			expect(html).toContain('name="message"');
			expect(html).toContain('name="website"');
			expect(html).toContain('autocomplete="nope"');
			expect(html).toContain("aria-describedby=");
			expect(html).not.toContain('class="cf-turnstile"');
			expect(html).not.toContain("challenges.cloudflare.com/turnstile");
			expect(html).not.toMatch(
				/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>[\s\S]*?<\/script>/i,
			);
		}

		expect(CONTACT_FORM_JS).toContain("form.noValidate = true");
		expect(homeHtml).not.toContain("data-contact-form");
		expect(homeHtml).not.toContain("/contact-form.js");

		// SSR English form & ?contact=sent confirmation banner work without JavaScript and disable public caching
		const workEnSentRes = await app.fetch(
			new Request("http://localhost/work?lang=en&contact=sent"),
		);
		expect(workEnSentRes.headers.get("cache-control")).toBe(
			"private, no-store",
		);
		const workEnSentHtml = await workEnSentRes.text();
		expect(workEnSentHtml).toContain(
			'<input type="hidden" name="lang" value="en" data-contact-lang />',
		);
		expect(workEnSentHtml).toContain('placeholder="Jane Doe"');
		expect(workEnSentHtml).toContain(
			'data-contact-status data-state="success"',
		);
		expect(workEnSentHtml).toContain("Your inquiry has been sent.");

		const aboutJaSentRes = await app.fetch(
			new Request("http://localhost/about?contact=sent"),
		);
		expect(aboutJaSentRes.headers.get("cache-control")).toBe(
			"private, no-store",
		);
		const aboutJaSentHtml = await aboutJaSentRes.text();
		expect(aboutJaSentHtml).toContain(
			'data-contact-status data-state="success"',
		);
		expect(aboutJaSentHtml).toContain("お問い合わせを受け付けました。");

		// Turnstile widget renders and widens CSP only when both site and secret keys are present (and never leaks secret)
		const turnstileEnv = {
			TURNSTILE_SITE_KEY: "0x4AAAAA_PUBLIC_KEY",
			TURNSTILE_SECRET_KEY: "0x4AAAAA_SUPER_SECRET",
		};
		for (const route of ["/work", "/about"]) {
			const turnstileRes = await app.fetch(
				new Request(`http://localhost${route}`),
				turnstileEnv,
			);
			const turnstileCsp =
				turnstileRes.headers.get("content-security-policy") ?? "";
			expect(turnstileCsp).toContain(
				"script-src 'self' https://challenges.cloudflare.com",
			);
			expect(turnstileCsp).toContain(
				"connect-src 'self' https://challenges.cloudflare.com",
			);
			expect(turnstileCsp).toContain(
				"frame-src https://challenges.cloudflare.com",
			);
			const turnstileHtml = await turnstileRes.text();
			expect(turnstileHtml).toContain('class="cf-turnstile"');
			expect(turnstileHtml).toContain('data-sitekey="0x4AAAAA_PUBLIC_KEY"');
			expect(turnstileHtml).toContain(
				"https://challenges.cloudflare.com/turnstile/v0/api.js",
			);
			expect(turnstileHtml).not.toContain("0x4AAAAA_SUPER_SECRET");
		}

		// Non-Turnstile routes keep strict CSP even when Turnstile env bindings are present
		const homeWithTurnstileEnv = await app.fetch(
			new Request("http://localhost/"),
			turnstileEnv,
		);
		expect(
			homeWithTurnstileEnv.headers.get("content-security-policy"),
		).not.toContain("challenges.cloudflare.com");

		const halfConfiguredRes = await app.fetch(
			new Request("http://localhost/about"),
			{
				TURNSTILE_SITE_KEY: "0x4AAAAA_PUBLIC_KEY",
			},
		);
		expect(
			halfConfiguredRes.headers.get("content-security-policy"),
		).not.toContain("challenges.cloudflare.com");
		const halfConfiguredTurnstileHtml = await halfConfiguredRes.text();
		expect(halfConfiguredTurnstileHtml).not.toContain('class="cf-turnstile"');
		expect(halfConfiguredTurnstileHtml).not.toContain(
			"challenges.cloudflare.com/turnstile",
		);
	});

	test("POST /api/contact validates, enforces origin/size/content-type with zero side effects on rejection, and delivers via EMAIL binding", async () => {
		const sentPayloads: Array<Record<string, unknown>> = [];
		const stubBindings = {
			SITE_URL: "https://kyosuke.dev",
			CONTACT_RECIPIENT_EMAIL: "verified-inbox@example.com",
			EMAIL: {
				async send(message: Record<string, unknown>) {
					sentPayloads.push(message);
					return { messageId: "msg-001" };
				},
			},
		};

		// 1. Valid JSON submission delivers with Reply-To set to submitter
		const okRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "山田 太郎",
					email: "taro@example.com",
					phone: "090-1234-5678",
					message:
						"伴走型開発のご相談をさせてください。来月から検討しています。",
					pagePath: "/work",
					lang: "ja",
				}),
			}),
			stubBindings,
		);
		expect(okRes.status).toBe(200);
		expect(okRes.headers.get("cache-control")).toBe("no-store");
		expect(await okRes.json()).toMatchObject({ ok: true });
		expect(sentPayloads.length).toBe(1);
		expect(sentPayloads[0]).toMatchObject({
			from: { name: "kyosuke.dev Contact Form", email: "contact@kyosuke.dev" },
			to: "verified-inbox@example.com",
			replyTo: "taro@example.com",
		});

		// 2. Progressive HTML form submission redirects 303 back to page anchor
		const formBody = new URLSearchParams({
			name: "Jane Doe",
			email: "jane@example.com",
			phone: "",
			message: "Interested in an AI workshop for our engineering team.",
			pagePath: "/about",
			lang: "en",
		});
		const htmlFormRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Accept: "text/html",
					Origin: "https://kyosuke.dev",
				},
				body: formBody.toString(),
			}),
			stubBindings,
		);
		expect(htmlFormRes.status).toBe(303);
		expect(htmlFormRes.headers.get("location")).toBe(
			"/about?lang=en&contact=sent#contact",
		);
		expect(sentPayloads.length).toBe(2);

		// 2b. Form submission with Accept: application/json returns JSON 200 instead of 303 redirect
		const formJsonRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Accept: "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: formBody.toString(),
			}),
			stubBindings,
		);
		expect(formJsonRes.status).toBe(200);
		expect(await formJsonRes.json()).toMatchObject({ ok: true });
		expect(sentPayloads.length).toBe(3);

		// 2c. Form submission with no Accept header returns JSON 200
		const formNoAcceptRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Origin: "https://kyosuke.dev",
				},
				body: formBody.toString(),
			}),
			stubBindings,
		);
		expect(formNoAcceptRes.status).toBe(200);
		expect(sentPayloads.length).toBe(4);

		// 3. Default recipient falls back to contact@kyosuke.dev when CONTACT_RECIPIENT_EMAIL is unset
		const defaultDestRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Accept: "text/html",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "Default Dest",
					email: "sender@example.com",
					message: "Checking default contact@kyosuke.dev delivery target.",
					lang: "en",
				}),
			}),
			{
				SITE_URL: "https://kyosuke.dev",
				EMAIL: stubBindings.EMAIL,
			},
		);
		expect(defaultDestRes.status).toBe(200);
		expect(sentPayloads.length).toBe(5);
		expect(sentPayloads[4]?.to).toBe("contact@kyosuke.dev");

		// 3b. Exact 32 KiB JSON payload & exact 32 KiB Content-Length are accepted (not 413)
		const baseExactJson = JSON.stringify({
			name: "Exact",
			email: "exact@example.com",
			message: "Exact 32KiB boundary test payload.",
			pad: "",
		});
		const padLen =
			32 * 1024 - new TextEncoder().encode(baseExactJson).byteLength;
		const exact32kJson = JSON.stringify({
			name: "Exact",
			email: "exact@example.com",
			message: "Exact 32KiB boundary test payload.",
			pad: "p".repeat(padLen),
		});
		expect(new TextEncoder().encode(exact32kJson).byteLength).toBe(32 * 1024);
		const exact32kRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Content-Length": String(32 * 1024),
					Origin: "https://kyosuke.dev",
				},
				body: exact32kJson,
			}),
			stubBindings,
		);
		expect(exact32kRes.status).toBe(200);
		expect(sentPayloads.length).toBe(6);

		// 3c. Exact 32 KiB form wire payload is accepted (not 413)
		const exactForm = new URLSearchParams({
			name: "ExactForm",
			email: "exactform@example.com",
			message: "Exact 32KiB form payload boundary check.",
			pad: "",
		});
		const baseFormWireBytes = new TextEncoder().encode(
			exactForm.toString(),
		).byteLength;
		exactForm.set("pad", "x".repeat(32 * 1024 - baseFormWireBytes));
		expect(new TextEncoder().encode(exactForm.toString()).byteLength).toBe(
			32 * 1024,
		);
		const exactFormRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Origin: "https://kyosuke.dev",
				},
				body: exactForm.toString(),
			}),
			stubBindings,
		);
		expect(exactFormRes.status).toBe(200);
		expect(sentPayloads.length).toBe(7);

		// 4. Rejections leave EMAIL.send completely untouched (zero side effects)
		const countBeforeRejections = sentPayloads.length;

		// Cross-origin CSRF -> 403 with ok:false
		const crossOriginRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://evil.example",
				},
				body: JSON.stringify({
					name: "Evil",
					email: "evil@example.com",
					message: "This cross-origin POST must be rejected immediately.",
				}),
			}),
			stubBindings,
		);
		expect(crossOriginRes.status).toBe(403);
		expect(await crossOriginRes.json()).toMatchObject({ ok: false });

		// Unsupported Content-Type -> 415 with ok:false
		const unsupportedTypeRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "text/plain",
					Origin: "https://kyosuke.dev",
				},
				body: "plain text",
			}),
			stubBindings,
		);
		expect(unsupportedTypeRes.status).toBe(415);
		expect(await unsupportedTypeRes.json()).toMatchObject({ ok: false });

		// Malformed JSON and non-object JSON (array, null, primitive) -> 400 with ok:false
		for (const rawBody of ["{not-json", "[]", "null", '"hello"', "123"]) {
			const badJsonRes = await app.fetch(
				new Request("https://kyosuke.dev/api/contact", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Origin: "https://kyosuke.dev",
					},
					body: rawBody,
				}),
				stubBindings,
			);
			expect(badJsonRes.status).toBe(400);
			expect(await badJsonRes.json()).toMatchObject({ ok: false });
		}

		// Negative or non-numeric Content-Length does not trigger 413; Content-Length: 0 on empty JSON triggers 400
		const zeroLengthRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Content-Length": "0",
					Origin: "https://kyosuke.dev",
				},
				body: "",
			}),
			stubBindings,
		);
		expect(zeroLengthRes.status).toBe(400);

		const negativeLengthRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Content-Length": "-1",
					Origin: "https://kyosuke.dev",
				},
				body: "{}",
			}),
			stubBindings,
		);
		expect(negativeLengthRes.status).toBe(400);

		// Oversized JSON payload (32KiB + 1) -> 413 with ok:false
		const oversizedRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "Huge",
					email: "huge@example.com",
					message: "a".repeat(35 * 1024),
				}),
			}),
			stubBindings,
		);
		expect(oversizedRes.status).toBe(413);
		expect(await oversizedRes.json()).toMatchObject({ ok: false });

		// Oversized Content-Length header (32KiB + 1) -> 413 with ok:false
		const oversizedHeaderRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Content-Length": String(32 * 1024 + 1),
					Origin: "https://kyosuke.dev",
				},
				body: "{}",
			}),
			stubBindings,
		);
		expect(oversizedHeaderRes.status).toBe(413);
		expect(await oversizedHeaderRes.json()).toMatchObject({ ok: false });

		// Oversized form submission (> 32KiB) -> 413 with ok:false
		const hugeForm = new URLSearchParams({
			name: "HugeForm",
			email: "huge@example.com",
			message: "x".repeat(33 * 1024),
		});
		const oversizedFormRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Origin: "https://kyosuke.dev",
				},
				body: hugeForm.toString(),
			}),
			stubBindings,
		);
		expect(oversizedFormRes.status).toBe(413);
		expect(await oversizedFormRes.json()).toMatchObject({ ok: false });

		// Malformed multipart payload -> 400 with ok:false
		const badMultipartRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "multipart/form-data; boundary=broken",
					Origin: "https://kyosuke.dev",
				},
				body: "not valid multipart body",
			}),
			stubBindings,
		);
		expect(badMultipartRes.status).toBe(400);
		expect(await badMultipartRes.json()).toMatchObject({ ok: false });

		// Multipart file upload -> 400 with ok:false
		const multipartWithFile = new FormData();
		multipartWithFile.set("name", "Uploader");
		multipartWithFile.set(
			"file",
			new File(["hello"], "test.txt", { type: "text/plain" }),
		);
		const fileUploadRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: { Origin: "https://kyosuke.dev" },
				body: multipartWithFile,
			}),
			stubBindings,
		);
		expect(fileUploadRes.status).toBe(400);
		expect(await fileUploadRes.json()).toMatchObject({ ok: false });

		// Validation error -> 400 with fieldErrors
		const invalidFieldsRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "",
					email: "invalid-email",
					phone: "abc",
					message: "short",
				}),
			}),
			stubBindings,
		);
		expect(invalidFieldsRes.status).toBe(400);
		const invalidJson = (await invalidFieldsRes.json()) as {
			ok: boolean;
			fieldErrors?: Record<string, string>;
		};
		expect(invalidJson.ok).toBe(false);
		expect(invalidJson.fieldErrors?.name).toBeTruthy();
		expect(invalidJson.fieldErrors?.email).toBeTruthy();
		expect(invalidJson.fieldErrors?.phone).toBeTruthy();
		expect(invalidJson.fieldErrors?.message).toBeTruthy();

		// Honeypot spam trap -> 200 silently, zero EMAIL.send calls
		const honeypotRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "Spam Bot",
					email: "bot@spam.example",
					message: "Buy cheap links now from our automated bot!",
					website: "https://spam.example",
				}),
			}),
			stubBindings,
		);
		expect(honeypotRes.status).toBe(200);
		expect(await honeypotRes.json()).toMatchObject({ ok: true });

		// Duplicate trailing empty honeypot value must not erase earlier trap value
		const dupHoneypot = new URLSearchParams();
		dupHoneypot.append("name", "Bot");
		dupHoneypot.append("email", "bot@example.com");
		dupHoneypot.append(
			"message",
			"Trying to overwrite honeypot with duplicate empty field.",
		);
		dupHoneypot.append("website", "https://spam.example");
		dupHoneypot.append("website", "");
		const dupHoneypotRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Origin: "https://kyosuke.dev",
				},
				body: dupHoneypot.toString(),
			}),
			stubBindings,
		);
		expect(dupHoneypotRes.status).toBe(200);
		expect(await dupHoneypotRes.json()).toMatchObject({ ok: true });

		// Chunked stream without Content-Length stops reading and returns 413 once > 32 KiB
		let chunksRead = 0;
		const oversizedStream = new ReadableStream<Uint8Array>({
			pull(controller) {
				chunksRead++;
				if (chunksRead <= 10) {
					controller.enqueue(new Uint8Array(8 * 1024).fill(0x61));
				} else {
					controller.close();
				}
			},
		});
		const chunkedRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: oversizedStream,
			}),
			stubBindings,
		);
		expect(chunkedRes.status).toBe(413);
		expect(await chunkedRes.json()).toMatchObject({ ok: false });
		expect(chunksRead).toBeLessThan(10);

		// Turnstile fail-closed over HTTP when TURNSTILE_SECRET_KEY is configured without token
		const turnstileRequiredRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "Human",
					email: "human@example.com",
					message: "Submitting without a Turnstile token when secret is set.",
					lang: "en",
				}),
			}),
			{
				...stubBindings,
				TURNSTILE_SECRET_KEY: "0x4AAAAA_SECRET",
			},
		);
		expect(turnstileRequiredRes.status).toBe(400);
		expect(await turnstileRequiredRes.json()).toMatchObject({
			ok: false,
			fieldErrors: { turnstileToken: expect.any(String) },
		});

		// Accept-Language: en-US localizes 403 cross-origin error message
		const enCrossOriginRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Accept-Language": "en-US,en;q=0.9",
					Origin: "https://evil.example",
				},
				body: "{}",
			}),
			stubBindings,
		);
		expect(enCrossOriginRes.status).toBe(403);
		expect(await enCrossOriginRes.json()).toMatchObject({
			ok: false,
			message: expect.stringContaining("invalid origin"),
		});

		// Missing EMAIL binding -> 503 with ok:false
		const noBindingRes = await app.fetch(
			new Request("https://kyosuke.dev/api/contact", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://kyosuke.dev",
				},
				body: JSON.stringify({
					name: "No Binding",
					email: "user@example.com",
					message: "Testing graceful 503 when EMAIL binding is unavailable.",
				}),
			}),
			{ SITE_URL: "https://kyosuke.dev" },
		);
		expect(noBindingRes.status).toBe(503);
		expect(await noBindingRes.json()).toMatchObject({ ok: false });

		expect(sentPayloads.length).toBe(countBeforeRejections);

		// Open-redirect guard on 303 form fallback: malicious pagePath falls back to /work?contact=sent#contact
		for (const badPath of ["https://evil.example", "//evil.example/phish"]) {
			const openRedirectBody = new URLSearchParams({
				name: "Safe User",
				email: "safe@example.com",
				message: "Testing 303 open-redirect defense on non-JS form submit.",
				pagePath: badPath,
				lang: "ja",
			});
			const redirectRes = await app.fetch(
				new Request("https://kyosuke.dev/api/contact", {
					method: "POST",
					headers: {
						"Content-Type": "application/x-www-form-urlencoded",
						Accept: "text/html",
						Origin: "https://kyosuke.dev",
					},
					body: openRedirectBody.toString(),
				}),
				stubBindings,
			);
			expect(redirectRes.status).toBe(303);
			expect(redirectRes.headers.get("location")).toBe(
				"/work?contact=sent#contact",
			);
		}
	});
});

describe("Web scenario: legacy redirects, asset caching, and Worker env overrides", () => {
	test("legacy GitHub Pages, playbook, contact, setup, and product URLs issue 301 redirects and reject unknown/mismatched targets", async () => {
		const redirectCases: Array<[string, string]> = [
			["/contact", "/work#contact"],
			["/contact?lang=en", "/work?lang=en#contact"],
			["/contact?lang=invalid", "/work#contact"],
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
		expect(cssBody).toContain(".vim-search-bar");
		expect(cssBody).toContain(".vim-whichkey");
		expect(cssBody).toContain(".vim-flash-label");
		expect(cssBody).toContain(".reader-outline");
		expect(cssBody).toContain("@view-transition");
		expect(cssBody).toContain("@keyframes theme-ripple");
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

		const staticAssetSpecs: Array<{
			path: string;
			version: string;
			contentType: string;
			body: string;
		}> = [
			{
				path: "/boot.js",
				version: BOOT_JS_VERSION,
				contentType: "text/javascript",
				body: BOOT_JS,
			},
			{
				path: "/vim-app.js",
				version: VIM_APP_JS_VERSION,
				contentType: "text/javascript",
				body: VIM_APP_JS,
			},
			{
				path: "/vim-index.json",
				version: VIM_INDEX_VERSION,
				contentType: "application/json",
				body: VIM_INDEX_JSON,
			},
			{
				path: "/hero-spotlight.js",
				version: HERO_SPOTLIGHT_JS_VERSION,
				contentType: "text/javascript",
				body: HERO_SPOTLIGHT_JS,
			},
			{
				path: "/contact-form.js",
				version: CONTACT_FORM_JS_VERSION,
				contentType: "text/javascript",
				body: CONTACT_FORM_JS,
			},
		];

		for (const asset of staticAssetSpecs) {
			const unversioned = await app.fetch(
				new Request(`http://localhost${asset.path}`),
			);
			expect(unversioned.status).toBe(200);
			expect(unversioned.headers.get("content-type")).toContain(
				asset.contentType,
			);
			expect(unversioned.headers.get("x-content-type-options")).toBe("nosniff");
			expect(unversioned.headers.get("cache-control")).toBe(
				"public, max-age=300, must-revalidate",
			);
			expect(await unversioned.text()).toBe(asset.body);

			const versioned = await app.fetch(
				new Request(`http://localhost${asset.path}?v=${asset.version}`),
			);
			expect(versioned.status).toBe(200);
			expect(versioned.headers.get("cache-control")).toBe(
				"public, max-age=31536000, immutable",
			);

			const staleVersioned = await app.fetch(
				new Request(`http://localhost${asset.path}?v=stale`),
			);
			expect(staleVersioned.status).toBe(200);
			expect(staleVersioned.headers.get("cache-control")).toBe(
				"public, max-age=300, must-revalidate",
			);
		}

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
		expect(customHtml).toContain(
			'<link rel="canonical" href="https://staging.kyosuke.dev/" />',
		);
	});

	test("serves SEO/OGP/hreflang/JSON-LD, /robots.txt, /sitemap.xml, /llms.txt, /og.svg, playful 404, and 500 fallback", async () => {
		// Home SEO + Person/WebSite JSON-LD + bilingual hreflang
		const homeHtml = await (
			await app.fetch(new Request("http://localhost/"))
		).text();
		expect(homeHtml).toContain(
			'<link rel="canonical" href="https://kyosuke.dev/" />',
		);
		expect(homeHtml).toContain(
			'<link rel="alternate" hreflang="ja" href="https://kyosuke.dev/" />',
		);
		expect(homeHtml).toContain(
			'<link rel="alternate" hreflang="en" href="https://kyosuke.dev/?lang=en" />',
		);
		expect(homeHtml).toContain('<meta property="og:type" content="website" />');
		expect(homeHtml).toContain(
			'<meta name="twitter:card" content="summary_large_image" />',
		);
		expect(homeHtml).toContain('"@type":"Person"');
		expect(homeHtml).toContain('"@type":"WebSite"');

		// English home uses self-referencing canonical ?lang=en
		const homeEnHtml = await (
			await app.fetch(new Request("http://localhost/?lang=en"))
		).text();
		expect(homeEnHtml).toContain(
			'<link rel="canonical" href="https://kyosuke.dev/?lang=en" />',
		);

		// About (profile), Work (ProfessionalService), Product detail (SoftwareApplication), Docs (TechArticle)
		const aboutHtml = await (
			await app.fetch(new Request("http://localhost/about"))
		).text();
		expect(aboutHtml).toContain(
			'<meta property="og:type" content="profile" />',
		);

		const workHtml = await (
			await app.fetch(new Request("http://localhost/work"))
		).text();
		expect(workHtml).toContain('"@type":"ProfessionalService"');

		const usagiHtml = await (
			await app.fetch(new Request("http://localhost/products/usagi"))
		).text();
		expect(usagiHtml).toContain(
			'<link rel="canonical" href="https://kyosuke.dev/products/usagi" />',
		);
		expect(usagiHtml).toContain('"@type":"SoftwareApplication"');

		const workflowHtml = await (
			await app.fetch(new Request("http://localhost/docs/ja/workflow"))
		).text();
		expect(workflowHtml).toContain(
			'<meta property="og:type" content="article" />',
		);
		expect(workflowHtml).toContain('"@type":"TechArticle"');
		expect(workflowHtml).toContain(
			'<link rel="alternate" hreflang="en" href="https://kyosuke.dev/docs/en/workflow" />',
		);

		// /robots.txt, /sitemap.xml, /llms.txt with custom SITE_URL & MCP_URL bindings
		const customEnv = {
			SITE_URL: "https://preview.kyosuke.dev",
			MCP_URL: "https://preview-mcp.kyosuke.dev",
		};
		const robotsRes = await app.fetch(
			new Request("http://localhost/robots.txt"),
			customEnv,
		);
		expect(robotsRes.status).toBe(200);
		expect(robotsRes.headers.get("content-type")).toContain("text/plain");
		expect(robotsRes.headers.get("cache-control")).toBe("public, max-age=3600");
		const robotsTxt = await robotsRes.text();
		expect(robotsTxt).toContain(
			"Sitemap: https://preview.kyosuke.dev/sitemap.xml",
		);
		expect(robotsTxt).toContain("https://preview.kyosuke.dev/llms.txt");

		const sitemapRes = await app.fetch(
			new Request("http://localhost/sitemap.xml"),
			customEnv,
		);
		expect(sitemapRes.status).toBe(200);
		expect(sitemapRes.headers.get("content-type")).toContain("application/xml");
		expect(sitemapRes.headers.get("cache-control")).toBe(
			"public, max-age=3600",
		);
		const sitemapXml = await sitemapRes.text();
		for (const product of PRODUCTS) {
			expect(sitemapXml).toContain(
				`https://preview.kyosuke.dev/products/${product.slug}`,
			);
		}
		for (const doc of GUIDELINE_CATALOG) {
			expect(sitemapXml).toContain(
				`https://preview.kyosuke.dev/docs/ja/${doc.topic}`,
			);
			expect(sitemapXml).toContain(
				`https://preview.kyosuke.dev/docs/en/${doc.topic}`,
			);
		}
		for (const guide of SETUP_CATALOG) {
			expect(sitemapXml).toContain(
				`https://preview.kyosuke.dev/docs/setup/${guide.topic}`,
			);
		}

		// Verify hreflang reciprocity: every xhtml:link alternate href has a matching <loc>
		const sitemapLocs = new Set(
			[...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
		);
		const sitemapAlternates = [
			...sitemapXml.matchAll(/xhtml:link[^>]+href="([^"]+)"/g),
		].map((m) => m[1]);
		expect(sitemapAlternates.length).toBeGreaterThan(0);
		for (const altHref of sitemapAlternates) {
			expect(sitemapLocs.has(altHref)).toBe(true);
		}

		const llmsRes = await app.fetch(
			new Request("http://localhost/llms.txt"),
			customEnv,
		);
		expect(llmsRes.status).toBe(200);
		expect(llmsRes.headers.get("content-type")).toContain("text/markdown");
		expect(llmsRes.headers.get("cache-control")).toBe("public, max-age=3600");
		const llmsTxt = await llmsRes.text();
		expect(llmsTxt).toContain("https://preview.kyosuke.dev/work");
		expect(llmsTxt).toContain("https://preview-mcp.kyosuke.dev/mcp");
		expect(llmsTxt).toContain("https://preview-mcp.kyosuke.dev/install.sh");

		// Dynamic /og.svg card, sandbox CSP & XSS safety
		const ogRes = await app.fetch(
			new Request(
				"http://localhost/og.svg?title=%3Cscript%3Ebad%3C%2Fscript%3E&badge=WORK&path=%2Fwork",
			),
		);
		expect(ogRes.status).toBe(200);
		expect(ogRes.headers.get("content-type")).toContain("image/svg+xml");
		expect(ogRes.headers.get("x-content-type-options")).toBe("nosniff");
		expect(ogRes.headers.get("content-security-policy")).toBe(
			"default-src 'none'; sandbox",
		);
		expect(ogRes.headers.get("cache-control")).toBe("public, max-age=86400");
		const ogSvg = await ogRes.text();
		expect(ogSvg).not.toContain("<script>bad</script>");
		expect(ogSvg).toContain("&lt;script&gt;bad&lt;/script&gt;");
		expect(ogSvg).toContain("WORK");

		// /not-found.js static asset caching
		const nfJsUnversioned = await app.fetch(
			new Request("http://localhost/not-found.js"),
		);
		expect(nfJsUnversioned.status).toBe(200);
		expect(nfJsUnversioned.headers.get("content-type")).toContain(
			"text/javascript",
		);
		expect(nfJsUnversioned.headers.get("cache-control")).toBe(
			"public, max-age=300, must-revalidate",
		);
		expect(await nfJsUnversioned.text()).toBe(NOT_FOUND_JS);

		const nfJsVersioned = await app.fetch(
			new Request(`http://localhost/not-found.js?v=${NOT_FOUND_JS_VERSION}`),
		);
		expect(nfJsVersioned.status).toBe(200);
		expect(nfJsVersioned.headers.get("cache-control")).toBe(
			"public, max-age=31536000, immutable",
		);

		// Playful 404 on unmatched path, English doc typo, and explicit context.notFound() route
		const typo404 = await app.fetch(
			new Request("http://localhost/prodcuts/usagi"),
		);
		expect(typo404.status).toBe(404);
		expect(typo404.headers.get("cache-control")).toBe("no-store");
		const typo404Csp = typo404.headers.get("content-security-policy") ?? "";
		expect(typo404Csp).toContain("script-src 'self'");
		expect(typo404Csp).not.toContain("script-src 'self' 'unsafe-inline'");
		const typo404Html = await typo404.text();
		expect(typo404Html).toContain('content="noindex, follow"');
		expect(typo404Html).not.toContain('rel="canonical"');
		expect(typo404Html).toContain('href="/products/usagi"');
		expect(typo404Html.match(/id="arcade-canvas"/g)).toHaveLength(1);
		expect(typo404Html).toContain('aria-controls="arcade-backdrop"');
		expect(typo404Html).toContain('data-nf-cmd="arcade"');
		expect(typo404Html).toContain('data-nf-cmd="play"');
		expect(typo404Html).toContain(
			`<script defer src="${VIM_APP_JS_HREF}"></script>`,
		);
		expect(typo404Html).not.toContain("nf-game-");
		expect(NOT_FOUND_JS).not.toContain("kyosuke-404-usagi-best");
		expect(NOT_FOUND_JS).not.toContain("requestAnimationFrame");
		expect(typo404Html).toContain(
			`<script defer src="${NOT_FOUND_JS_HREF}"></script>`,
		);
		expect(typo404Html).not.toMatch(
			/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>[\s\S]*?<\/script>/i,
		);

		const enDocTypo404 = await app.fetch(
			new Request("http://localhost/docs/en/workflwo"),
		);
		expect(enDocTypo404.status).toBe(404);
		expect(await enDocTypo404.text()).toContain('href="/docs/en/workflow"');

		const missingProduct404 = await app.fetch(
			new Request("http://localhost/products/usagii?lang=en"),
		);
		expect(missingProduct404.status).toBe(404);
		expect(missingProduct404.headers.get("cache-control")).toBe("no-store");
		const missingProductHtml = await missingProduct404.text();
		expect(missingProductHtml).toContain('href="/products/usagi"');
		expect(missingProductHtml).toContain("404 Not Found — kyosuke");

		// API paths and JSON Accept headers negotiate structured JSON 404
		const api404 = await app.fetch(new Request("http://localhost/api/unknown"));
		expect(api404.status).toBe(404);
		expect(api404.headers.get("cache-control")).toBe("no-store");
		expect(api404.headers.get("content-type")).toContain("application/json");
		expect(await api404.json()).toEqual({ ok: false, message: "Not Found" });

		const jsonAccept404 = await app.fetch(
			new Request("http://localhost/missing-json", {
				headers: { Accept: "application/json" },
			}),
		);
		expect(jsonAccept404.status).toBe(404);
		expect(jsonAccept404.headers.get("content-type")).toContain(
			"application/json",
		);

		// XSS payload in unknown path is safely escaped in 404 HTML
		const xss404 = await app.fetch(
			new Request("http://localhost/%3Cimg%20src=x%20onerror=alert(1)%3E"),
		);
		expect(xss404.status).toBe(404);
		const xss404Html = await xss404.text();
		expect(xss404Html).not.toContain("<img src=x onerror=alert(1)>");

		// prefers-reduced-motion override for .nf-code must appear AFTER .nf-code animation rule
		const nfAnimIndex = STYLES_CSS.indexOf("animation: nf-glitch");
		const nfReducedIndex = STYLES_CSS.lastIndexOf(".nf-code {");
		expect(nfAnimIndex).toBeGreaterThan(-1);
		expect(nfReducedIndex).toBeGreaterThan(nfAnimIndex);

		// Real Hono app.onError wiring returns HTML 500 for pages and JSON 500 for /api/*
		const { Hono } = await import("hono");
		const errorApp = new Hono();
		errorApp.onError(handleServerError as never);
		errorApp.get("/boom", () => {
			throw new Error("boom");
		});
		errorApp.get("/api/boom", () => {
			throw new Error("api boom");
		});
		const htmlErrorRes = await errorApp.fetch(
			new Request("http://localhost/boom?lang=en"),
		);
		expect(htmlErrorRes.status).toBe(500);
		expect(htmlErrorRes.headers.get("cache-control")).toBe("no-store");
		expect(await htmlErrorRes.text()).toContain("500 Internal Server Error");

		const apiErrorRes = await errorApp.fetch(
			new Request("http://localhost/api/boom"),
		);
		expect(apiErrorRes.status).toBe(500);
		expect(apiErrorRes.headers.get("cache-control")).toBe("no-store");
		expect(await apiErrorRes.json()).toEqual({
			ok: false,
			message: "Internal Server Error",
		});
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

describe("Web scenario: Agent Skills well-known discovery and /docs panel", () => {
	test("serves /.well-known/agent-skills/* (v0.2.0) and /.well-known/skills/* (v0.1.0) without colliding with legacy catch-all redirects", async () => {
		const v2Res = await app.fetch(
			new Request("http://localhost/.well-known/agent-skills/index.json"),
		);
		expect(v2Res.status).toBe(200);
		expect(v2Res.headers.get("content-type")).toBe(
			"application/json; charset=utf-8",
		);
		expect(v2Res.headers.get("access-control-allow-origin")).toBe("*");
		const v2Body = (await v2Res.json()) as {
			$schema: string;
			skills: Array<{
				name: string;
				type: string;
				url: string;
				digest: string;
			}>;
		};
		expect(v2Body.$schema).toBe(
			"https://schemas.agentskills.io/discovery/0.2.0/schema.json",
		);
		expect(v2Body.skills.map((s) => s.name)).toEqual([
			"kk-dev-workflow",
			"kk-git-workflow",
			"kk-code-review",
			"kk-write-doc",
		]);

		const archiveRes = await app.fetch(
			new Request(
				"http://localhost/.well-known/agent-skills/kk-dev-workflow.tar.gz",
			),
		);
		expect(archiveRes.status).toBe(200);
		expect(archiveRes.headers.get("content-type")).toBe("application/gzip");
		expect((await archiveRes.arrayBuffer()).byteLength).toBeGreaterThan(1000);

		const v1Res = await app.fetch(
			new Request("http://localhost/.well-known/skills/index.json"),
		);
		expect(v1Res.status).toBe(200);
		const v1Body = (await v1Res.json()) as {
			skills: Array<{ name: string; files: string[] }>;
		};
		expect(v1Body.skills.length).toBe(4);

		const skillMdRes = await app.fetch(
			new Request("http://localhost/.well-known/skills/kk-write-doc/SKILL.md"),
		);
		expect(skillMdRes.status).toBe(200);
		expect(await skillMdRes.text()).toContain("name: kk-write-doc");

		const headRes = await app.fetch(
			new Request("http://localhost/.well-known/agent-skills/index.json", {
				method: "HEAD",
			}),
		);
		expect(headRes.status).toBe(200);
		expect(await headRes.text()).toBe("");

		const postRes = await app.fetch(
			new Request("http://localhost/.well-known/agent-skills/index.json", {
				method: "POST",
			}),
		);
		expect(postRes.status).toBe(405);

		const notFoundRes = await app.fetch(
			new Request("http://localhost/.well-known/agent-skills/unknown.tar.gz"),
		);
		expect(notFoundRes.status).toBe(404);

		const docsHtml = await (
			await app.fetch(new Request("http://localhost/docs"))
		).text();
		expect(docsHtml).toContain("npx skills add kkyosuke/KKyosuke");
		expect(docsHtml).toContain("--skills-only");
		expect(docsHtml).toContain("skill: kk-dev-workflow");
		expect(docsHtml).toContain("skill: kk-git-workflow");
		expect(docsHtml).toContain("skill: kk-code-review");
		expect(docsHtml).toContain("skill: kk-write-doc");
	});
});

describe("Web scenario: Terminal Craft UI polish & discoverable playful core", () => {
	test("delivers UI bug fixes, 5 Neovim colorschemes, Hero shell, branch status, arcade, and free-roaming usagi with valid JS and strict CSP", async () => {
		// All externalized client scripts parse cleanly with zero syntax errors
		expect(() => new Function(BOOT_JS)).not.toThrow();
		expect(() => new Function(VIM_APP_JS)).not.toThrow();
		expect(() => new Function(HERO_SPOTLIGHT_JS)).not.toThrow();

		// Reading progress bar bug fixed, OSS badge / sticky aside fixed, and review regressions guarded
		expect(STYLES_CSS).toContain(
			".header-progress-bar {\n\theight: 100%;\n\twidth: 100%;",
		);
		expect(STYLES_CSS).toContain("minmax(96px, 132px)");
		expect(STYLES_CSS).toContain("position: sticky;\n\ttop: 82px;");
		expect(STYLES_CSS).toContain(".doc-card[hidden] {\n\tdisplay: none;\n}");
		expect(STYLES_CSS).toContain(".term-tabs .smear-pill {");
		expect(STYLES_CSS).toContain(
			".usagi-carrot-el[hidden] {\n\tdisplay: none;\n}",
		);
		expect(STYLES_CSS).toContain(
			".usagi-track {\n\tposition: fixed;\n\tinset: 0;\n\tpointer-events: none;\n\toverflow: hidden;\n\tz-index: 45;\n}",
		);

		// All 5 Neovim colorschemes present in CSS and restored in boot.js
		for (const scheme of ["everforest", "kanagawa", "amber-crt"]) {
			expect(STYLES_CSS).toContain(`:root[data-colorscheme="${scheme}"]`);
			expect(BOOT_JS).toContain(`"${scheme}"`);
		}
		expect(BOOT_JS).toContain("kyosuke-colorscheme");

		// Ordered-list marker spacing fix in Jiku bridge CSS
		expect(JIKU_CSS).toContain(".spec-document.jiku-embedded ol > li::marker");

		// Home HTML renders interactive shell tab, docs category filter, branch popover, and playful overlays under size budget
		const homeHtml = await (
			await app.fetch(new Request("http://localhost/"))
		).text();
		expect(Buffer.byteLength(homeHtml)).toBeLessThan(65_000);
		expect(homeHtml).toContain('id="branch-btn"');
		expect(homeHtml).toContain('id="branch-popover"');
		expect(homeHtml).toContain('id="buf-tab-shell"');
		expect(homeHtml).toContain('id="hero-shell-form"');
		expect(homeHtml).toContain("data-doc-filter-group");
		expect(homeHtml).toContain('data-doc-filter="playbook"');
		expect(homeHtml).toContain('id="arcade-backdrop"');
		expect(homeHtml).toContain('class="arcade-dialog" tabindex="-1"');
		expect(homeHtml).toContain('id="arcade-duck-btn"');
		expect(homeHtml).toContain('id="usagi-track"');
		expect(homeHtml).toContain(
			'id="usagi-pet-btn" aria-label="Free-roaming Usagi companion"',
		);
		expect(homeHtml).toContain('width="56" height="52" aria-hidden="true"');
		expect(homeHtml).toContain('data-wk-action="arcade"');
		expect(homeHtml).toContain('data-wk-action="usagi"');
		expect(homeHtml).toContain('data-wk-action="colorscheme"');
		expect(homeHtml).toContain('data-wk-action="sound"');

		// Client script supports 4 pixel-art arcade obstacle types, exact command ranking, :usagi-cli, and review-hardened lifecycle guards
		expect(VIM_APP_JS).toContain('kind: "mountain"');
		expect(VIM_APP_JS).toContain('kind: "spikes"');
		expect(VIM_APP_JS).toContain('kind: "bug"');
		expect(VIM_APP_JS).toContain('kind: "pylon"');
		expect(VIM_APP_JS).toContain("function rankCommand");
		expect(VIM_APP_JS).toContain('name: "usagi-cli"');
		expect(VIM_APP_JS).toContain("pointercancel");
		expect(VIM_APP_JS).toContain('window.addEventListener("pageshow"');
		expect(VIM_APP_JS).toContain("if (!e.repeat) arcadeApi.jump();");
		expect(VIM_APP_JS).toContain("hasOwn.call(SCHEME_THEME");
		expect(VIM_APP_JS).not.toContain("carrotCooldown");
	});

	test("BOOT_JS safely restores valid colorschemes, rejects Object.prototype keys, and survives throwing localStorage", () => {
		const runBoot = (options: {
			storage?: Record<string, string>;
			throwStorage?: boolean;
			search?: string;
			docRoute?: boolean;
		}) => {
			const attrs = new Map<string, string>([
				["data-lang", "ja"],
				["lang", "ja"],
				...(options.docRoute ? [["data-doc-route", "true"] as const] : []),
			]);
			const classes = new Set<string>();
			const mockDoc = {
				documentElement: {
					classList: {
						add: (name: string) => {
							classes.add(name);
						},
					},
					getAttribute: (name: string) => attrs.get(name) ?? null,
					setAttribute: (name: string, value: string) => {
						attrs.set(name, value);
					},
				},
			};
			const mockStorage = {
				getItem: (key: string) => {
					if (options.throwStorage) {
						throw new Error("SecurityError: storage blocked");
					}
					return options.storage?.[key] ?? null;
				},
			};
			const mockWindow = {
				location: { search: options.search ?? "" },
			};
			const fn = new Function(
				"document",
				"localStorage",
				"window",
				"URLSearchParams",
				BOOT_JS,
			);
			fn(mockDoc, mockStorage, mockWindow, URLSearchParams);
			return { attrs, classes };
		};

		const everforest = runBoot({
			storage: { "kyosuke-colorscheme": "everforest" },
		});
		expect(everforest.classes.has("js-ready")).toBe(true);
		expect(everforest.attrs.get("data-colorscheme")).toBe("everforest");
		expect(everforest.attrs.get("data-theme")).toBe("dark");

		const paper = runBoot({
			storage: { "kyosuke-colorscheme": "terminal-paper" },
		});
		expect(paper.attrs.get("data-colorscheme")).toBe("terminal-paper");
		expect(paper.attrs.get("data-theme")).toBe("light");

		const legacyLight = runBoot({ storage: { "kyosuke-theme": "light" } });
		expect(legacyLight.attrs.get("data-colorscheme")).toBe("terminal-paper");
		expect(legacyLight.attrs.get("data-theme")).toBe("light");

		for (const protoKey of [
			"toString",
			"constructor",
			"__proto__",
			"valueOf",
		]) {
			const res = runBoot({
				storage: { "kyosuke-colorscheme": protoKey },
			});
			expect(res.attrs.get("data-colorscheme")).toBe("graphite-dark");
			expect(res.attrs.get("data-theme")).toBe("dark");
		}

		const blocked = runBoot({
			throwStorage: true,
			search: "?lang=en",
		});
		expect(blocked.attrs.get("data-colorscheme")).toBe("graphite-dark");
		expect(blocked.attrs.get("data-theme")).toBe("dark");
		expect(blocked.attrs.get("data-lang")).toBe("en");
		expect(blocked.attrs.get("lang")).toBe("en");
	});

	test("playful runtime recovers usagi across bfcache pagehide/pageshow, repaints static reduced-motion sprite on theme change, and sanitizes arcade best score & focus", () => {
		const createRuntime = (options: {
			reducedMotion?: boolean;
			storedBest?: string;
		}) => {
			const winListeners = new Map<string, Array<(e?: unknown) => void>>();
			const rafQueue = new Map<number, (ts: number) => void>();
			let nextRaf = 1;
			let focusedId: string | null = null;
			let usagiDrawCount = 0;

			const makeCtx = (onDraw?: () => void) => ({
				fillStyle: "",
				strokeStyle: "",
				globalAlpha: 1,
				font: "",
				clearRect: () => {
					if (onDraw) onDraw();
				},
				fillRect: () => {},
				fillText: () => {},
				save: () => {},
				restore: () => {},
				translate: () => {},
				scale: () => {},
				beginPath: () => {},
				moveTo: () => {},
				lineTo: () => {},
				closePath: () => {},
				fill: () => {},
			});

			const makeEl = (id: string, ctx?: ReturnType<typeof makeCtx>) => {
				const attrs = new Map<string, string>();
				const classes = new Set<string>();
				const el = {
					id,
					width: 740,
					height: 200,
					textContent: "",
					offsetWidth: 100,
					style: { transform: "", setProperty: () => {} },
					classList: {
						add: (c: string) => classes.add(c),
						remove: (c: string) => classes.delete(c),
						contains: (c: string) => classes.has(c),
					},
					getAttribute: (k: string) => attrs.get(k) ?? null,
					setAttribute: (k: string, v: string) => attrs.set(k, v),
					removeAttribute: (k: string) => attrs.delete(k),
					hasAttribute: (k: string) => attrs.has(k),
					addEventListener: () => {},
					querySelector: (_sel: string): unknown => null,
					getContext: () => ctx ?? null,
					focus: () => {
						focusedId = id;
					},
				};
				return el;
			};

			const rootAttrs = new Map<string, string>([
				["data-theme", "dark"],
				["data-colorscheme", "graphite-dark"],
			]);
			const dialogEl = makeEl("arcade-dialog");
			const closeBtn = makeEl("arcade-close");
			const backdropEl = makeEl("arcade-backdrop");
			backdropEl.querySelector = (sel: string) =>
				sel === ".arcade-dialog" ? dialogEl : null;
			const bestEl = makeEl("arcade-best");
			const elements = new Map<string, ReturnType<typeof makeEl>>([
				["usagi-track", makeEl("usagi-track")],
				["usagi-pet-btn", makeEl("usagi-pet-btn")],
				[
					"usagi-pet-canvas",
					makeEl(
						"usagi-pet-canvas",
						makeCtx(() => {
							usagiDrawCount += 1;
						}),
					),
				],
				["usagi-carrot-el", makeEl("usagi-carrot-el", makeCtx())],
				["arcade-backdrop", backdropEl],
				["arcade-canvas", makeEl("arcade-canvas", makeCtx())],
				["arcade-best", bestEl],
				["arcade-close", closeBtn],
			]);

			const mockDoc = Object.assign(new EventTarget(), {
				activeElement: null,
				documentElement: {
					classList: { contains: () => false },
					style: { setProperty: () => {} },
					getAttribute: (k: string) => rootAttrs.get(k) ?? null,
					setAttribute: (k: string, v: string) => rootAttrs.set(k, v),
					removeAttribute: (k: string) => rootAttrs.delete(k),
				},
				getElementById: (id: string) => elements.get(id) ?? null,
				querySelectorAll: () => [],
			});
			const mockWin = {
				innerWidth: 1280,
				innerHeight: 800,
				addEventListener: (type: string, fn: (e?: unknown) => void) => {
					const list = winListeners.get(type) ?? [];
					list.push(fn);
					winListeners.set(type, list);
				},
			};
			const store = new Map<string, string>(
				options.storedBest ? [["kyosuke-arcade-best", options.storedBest]] : [],
			);
			const mockStorage = {
				getItem: (k: string) => store.get(k) ?? null,
				setItem: (k: string, v: string) => store.set(k, v),
			};

			const factory = new Function(
				"window",
				"document",
				"localStorage",
				"getComputedStyle",
				"requestAnimationFrame",
				"cancelAnimationFrame",
				"prefersReducedMotion",
				"showVimEcho",
				"setStatusMode",
				"defaultModeLabel",
				"getCurrentLang",
				`${renderPlayfulClientJs()}\nreturn { initUsagiCompanion, initArcadeGame, applyColorScheme };`,
			);

			const api = factory(
				mockWin,
				mockDoc,
				mockStorage,
				() => ({ getPropertyValue: () => "" }),
				(cb: (ts: number) => void) => {
					const id = nextRaf++;
					rafQueue.set(id, cb);
					return id;
				},
				(id: number) => {
					rafQueue.delete(id);
				},
				Boolean(options.reducedMotion),
				() => {},
				() => {},
				"NORMAL",
				() => "en",
			) as {
				initUsagiCompanion: (isBlocked: () => boolean) => {
					isActive: () => boolean;
					toggle: (force?: boolean) => void;
				};
				initArcadeGame: () => { open: () => void; close: () => void };
				applyColorScheme: (name: string, announce?: boolean) => void;
			};

			const emitWin = (type: string) => {
				for (const fn of winListeners.get(type) ?? []) fn({});
			};
			return {
				api,
				mockDoc,
				emitWin,
				bestEl,
				getPendingRaf: () => rafQueue.size,
				getFocusedId: () => focusedId,
				getUsagiDrawCount: () => usagiDrawCount,
			};
		};

		// 1. bfcache pagehide -> pageshow stops then cleanly resumes :usagi rAF loop
		const bfcache = createRuntime({ reducedMotion: false });
		const usagi = bfcache.api.initUsagiCompanion(() => false);
		usagi.toggle(true);
		expect(usagi.isActive()).toBe(true);
		expect(bfcache.getPendingRaf()).toBe(1);
		bfcache.emitWin("pagehide");
		expect(bfcache.getPendingRaf()).toBe(0);
		bfcache.emitWin("pageshow");
		expect(bfcache.getPendingRaf()).toBe(1);

		// 2. Reduced-motion perched :usagi repaints immediately when theme changes
		const reduced = createRuntime({ reducedMotion: true });
		const staticUsagi = reduced.api.initUsagiCompanion(() => false);
		staticUsagi.toggle(true);
		expect(reduced.getPendingRaf()).toBe(0);
		const drawsBeforeTheme = reduced.getUsagiDrawCount();
		expect(drawsBeforeTheme).toBe(1);
		reduced.api.applyColorScheme("terminal-paper", false);
		expect(reduced.getUsagiDrawCount()).toBe(drawsBeforeTheme + 1);

		// 3. Corrupted stored best score sanitizes to 000 and open() focuses dialog (not closeBtn)
		for (const badBest of ["NaN", "-42", "Infinity"]) {
			const arcadeRt = createRuntime({ storedBest: badBest });
			const arcade = arcadeRt.api.initArcadeGame();
			expect(arcadeRt.bestEl.textContent).toBe("000");
			arcade.open();
			expect(arcadeRt.getFocusedId()).toBe("arcade-dialog");
		}

		// 4. The 404 shell opens the same dialog, score and animation loop as :arcade.
		const recovery = createRuntime({ storedBest: "42" });
		const arcade = recovery.api.initArcadeGame();
		recovery.mockDoc.dispatchEvent(new Event("kyosuke:open-arcade"));
		expect(recovery.getFocusedId()).toBe("arcade-dialog");
		expect(recovery.bestEl.textContent).toBe("042");
		expect(recovery.getPendingRaf()).toBe(1);
		arcade.close();
		expect(recovery.getPendingRaf()).toBe(0);
	});
});

describe("Web scenario: KYOSUKE FACTORY trade name, legal/terms/privacy/security pages, and RFC 9116 security.txt", () => {
	test("serves /legal, /terms, /privacy, and /security in JA/EN with KYOSUKE FACTORY branding, AccelHack distinction, strict CSP, and discovery endpoints", async () => {
		const legalRoutes = [
			{
				path: "/legal",
				jaMarker: "利用規約・ポリシー・運営情報",
				enMarker: "Legal, Policies &amp; Security",
				mode: ">LEGAL<",
			},
			{
				path: "/terms",
				jaMarker: "各種サービス利用規約",
				enMarker: "Terms of Service",
				mode: ">LEGAL<",
			},
			{
				path: "/privacy",
				jaMarker: "プライバシーポリシー",
				enMarker: "Privacy Policy",
				mode: ">LEGAL<",
			},
			{
				path: "/security",
				jaMarker: "セキュリティ・脆弱性報告ポリシー",
				enMarker: "Security &amp; Vulnerability Disclosure Policy",
				mode: ">SECURITY<",
			},
		] as const;

		for (const route of legalRoutes) {
			const jaRes = await app.fetch(
				new Request(`http://localhost${route.path}`),
			);
			expect(jaRes.status).toBe(200);
			expect(jaRes.headers.get("cache-control")).toBe(
				"public, max-age=60, s-maxage=300, stale-while-revalidate=600",
			);
			const csp = jaRes.headers.get("content-security-policy") ?? "";
			expect(csp).toContain("script-src 'self'");
			expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");

			const jaHtml = await jaRes.text();
			expect(jaHtml).toContain("KYOSUKE FACTORY");
			expect(jaHtml).toContain("株式会社AccelHack");
			expect(jaHtml).toContain(route.jaMarker);
			expect(jaHtml).toContain(route.mode);
			expect(jaHtml).toContain('"@type":"WebPage"');
			expect(jaHtml).toContain('"name":"KYOSUKE FACTORY"');
			expect(jaHtml).toContain(
				`<link rel="canonical" href="https://kyosuke.dev${route.path}" />`,
			);
			expect(jaHtml).toContain(
				`<link rel="alternate" hreflang="en" href="https://kyosuke.dev${route.path}?lang=en" />`,
			);
			expect(jaHtml).not.toMatch(
				/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>[\s\S]*?<\/script>/i,
			);

			const enRes = await app.fetch(
				new Request(`http://localhost${route.path}?lang=en`),
			);
			expect(enRes.status).toBe(200);
			const enHtml = await enRes.text();
			expect(enHtml).toContain('<html lang="en" data-lang="en"');
			expect(enHtml).toContain(route.enMarker);
			expect(enHtml).toContain(
				`<link rel="canonical" href="https://kyosuke.dev${route.path}?lang=en" />`,
			);
			expect(enHtml).toContain('href="/about?lang=en#contact"');
			expect(enHtml).toContain('href="/terms?lang=en"');
		}

		// Legal hub keeps personal addenda notice inside PERSONAL card, not CORPORATE card
		const legalHubHtml = await (
			await app.fetch(new Request("http://localhost/legal"))
		).text();
		const personalIdx = legalHubHtml.indexOf("PERSONAL // KYOSUKE FACTORY");
		const corporateIdx = legalHubHtml.indexOf("CORPORATE // ACCELHACK INC.");
		const addendaIdx = legalHubHtml.indexOf("サービス別特約セクションに掲載");
		expect(personalIdx).toBeGreaterThan(-1);
		expect(corporateIdx).toBeGreaterThan(personalIdx);
		expect(addendaIdx).toBeGreaterThan(personalIdx);
		expect(addendaIdx).toBeLessThan(corporateIdx);

		// Terms & Privacy include governing-language notice, section anchors, service addenda slot, and accurate liability wording
		for (const path of ["/terms", "/privacy"]) {
			const html = await (
				await app.fetch(new Request(`http://localhost${path}`))
			).text();
			expect(html).toContain("日本語版を正本");
			expect(html).toContain('id="scope"');
			expect(html).toContain('id="service-addenda"');
			expect(html).toContain("ON THIS PAGE");
			expect(html).toContain('aria-label="Policy pagination"');
		}
		const termsHtml = await (
			await app.fetch(new Request("http://localhost/terms"))
		).text();
		expect(termsHtml).toContain("当方の責任を制限する");
		expect(termsHtml).not.toContain("最大限の範囲において責任を負う");

		// Security page embeds /.well-known/security.txt preview & arch-panel copy highlight
		const securityHtml = await (
			await app.fetch(new Request("http://localhost/security"))
		).text();
		expect(securityHtml).toContain('id="security-txt"');
		expect(securityHtml).toContain('class="panel arch-panel"');
		expect(securityHtml).toContain('href="/.well-known/security.txt"');
		expect(securityHtml).toContain(
			"Canonical: https://kyosuke.dev/.well-known/security.txt",
		);

		// /.well-known/security.txt & /security.txt redirect
		const customEnv = { SITE_URL: "https://preview.kyosuke.dev" };
		const secTxtRes = await app.fetch(
			new Request("http://localhost/.well-known/security.txt"),
			customEnv,
		);
		expect(secTxtRes.status).toBe(200);
		expect(secTxtRes.headers.get("content-type")).toBe(
			"text/plain; charset=utf-8",
		);
		expect(secTxtRes.headers.get("cache-control")).toBe("public, max-age=3600");
		const secTxt = await secTxtRes.text();
		expect(secTxt).toContain("Contact: mailto:contact@kyosuke.dev");
		expect(secTxt).toContain(
			"Canonical: https://preview.kyosuke.dev/.well-known/security.txt",
		);
		expect(secTxt).toContain("Policy: https://preview.kyosuke.dev/security");

		const legacySecTxt = await app.fetch(
			new Request("http://localhost/security.txt"),
		);
		expect(legacySecTxt.status).toBe(301);
		expect(legacySecTxt.headers.get("location")).toBe(
			"/.well-known/security.txt",
		);

		// Footer, home, about, products, work, and contact form integrate KYOSUKE FACTORY & policy links
		const [homeHtml, aboutHtml, productsHtml, workHtml] = await Promise.all(
			["/", "/about", "/products", "/work"].map(async (path) =>
				(await app.fetch(new Request(`http://localhost${path}`))).text(),
			),
		);
		for (const html of [homeHtml, aboutHtml, productsHtml, workHtml]) {
			expect(html).toContain("KYOSUKE FACTORY");
			expect(html).toContain('href="/legal"');
			expect(html).toContain('href="/terms"');
			expect(html).toContain('href="/privacy"');
			expect(html).toContain('href="/security"');
		}
		expect(homeHtml).toContain("trade_name</span>");
		expect(aboutHtml).toContain("プライバシーポリシー</a>および");
		expect(workHtml).toContain("利用規約</a>に同意");
		expect(productsHtml).toContain("個人開発（KYOSUKE FACTORY）");

		// Sitemap, llms.txt, Vim commands, and 404 typo recovery cover legal pages
		const sitemapXml = await (
			await app.fetch(new Request("http://localhost/sitemap.xml"), customEnv)
		).text();
		for (const path of ["/legal", "/terms", "/privacy", "/security"]) {
			expect(sitemapXml).toContain(`https://preview.kyosuke.dev${path}`);
			expect(sitemapXml).toContain(
				`https://preview.kyosuke.dev${path}?lang=en`,
			);
		}
		const llmsTxt = await (
			await app.fetch(new Request("http://localhost/llms.txt"), customEnv)
		).text();
		expect(llmsTxt).toContain("Operator / Trade Name: KYOSUKE FACTORY");
		expect(llmsTxt).toContain("https://preview.kyosuke.dev/terms");
		expect(llmsTxt).toContain("https://preview.kyosuke.dev/privacy");
		expect(llmsTxt).toContain(
			"https://preview.kyosuke.dev/.well-known/security.txt",
		);

		for (const cmd of ["legal", "terms", "privacy", "security"]) {
			expect(VIM_APP_JS).toContain(`name: "${cmd}"`);
		}

		const privacyTypo = await app.fetch(new Request("http://localhost/privcy"));
		expect(privacyTypo.status).toBe(404);
		expect(await privacyTypo.text()).toContain('href="/privacy"');
	});
});
