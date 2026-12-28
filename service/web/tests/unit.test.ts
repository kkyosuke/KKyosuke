import {
	CONTACT_EMAIL,
	CONTACT_EMAIL_HREF,
	DEFAULT_MCP_URL,
	DEFAULT_SITE_URL,
	PERSONAL_BRAND_NAME,
	SECURITY_TXT_EXPIRES,
} from "../src/config/constants";
import {
	type ContactEmailPayload,
	resolveContactEnv,
	resolvePublicTurnstileSiteKey,
	resolveWebEnv,
} from "../src/config/env";
import {
	findGuidelineDoc,
	findSetupDoc,
	GUIDELINE_CATALOG,
	loadGuidelineHtml,
	loadSetupHtml,
	SETUP_CATALOG,
} from "../src/data/docs";
import {
	getServiceAddendaFor,
	LEGAL_DOCUMENTS,
	LEGAL_OPERATOR,
	PRIVACY_DOC,
	SERVICE_ADDENDA,
	TERMS_DOC,
} from "../src/data/legal";
import {
	findProductBySlug,
	getProductsByGroup,
	LEGACY_PRODUCT_SLUGS,
	PRODUCT_GROUPS,
	PRODUCTS,
} from "../src/data/products";
import { PROFILE } from "../src/data/profile";
import { extractClientIp } from "../src/handlers/contact";
import {
	buildContactEmailPayload,
	buildForbiddenOriginOutcome,
	isAllowedContactOrigin,
	isValidEmailAddress,
	isValidOptionalPhone,
	submitContactInquiry,
	validateContactInput,
	verifyTurnstileToken,
} from "../src/lib/contact";
import {
	renderLlmsTxt,
	renderRobotsTxt,
	renderSecurityTxt,
	renderSitemapXml,
} from "../src/lib/discovery";
import {
	estimateReadingMetaFromHtml,
	extractJikuSections,
	formatArchitectureDiagram,
} from "../src/lib/doc-index";
import {
	EXTERNAL_LINK_ATTRS,
	escapeHtml,
	renderExternalAttrs,
} from "../src/lib/html";
import {
	computeLevenshteinDistance,
	computePathSimilarity,
	normalizePathForMatch,
	suggestClosestRoute,
} from "../src/lib/route-suggest";
import {
	BASE_SECURITY_HEADERS,
	buildContentSecurityPolicy,
	resolveHtmlCacheControl,
} from "../src/lib/security-headers";
import {
	buildOgImagePath,
	renderOgSvgCard,
	renderSeoHeadTags,
	serializeJsonLd,
	wrapSvgText,
} from "../src/lib/seo";
import {
	BOOT_JS,
	BOOT_JS_HREF,
	BOOT_JS_VERSION,
	CONTACT_FORM_JS,
	CONTACT_FORM_JS_HREF,
	CONTACT_FORM_JS_VERSION,
	FAVICON_DATA_URI,
	FAVICON_SVG,
	HERO_SPOTLIGHT_JS,
	HERO_SPOTLIGHT_JS_HREF,
	HERO_SPOTLIGHT_JS_VERSION,
	hashContent,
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
	STYLES_HREF,
	STYLES_VERSION,
	VIM_APP_JS,
	VIM_APP_JS_HREF,
	VIM_APP_JS_VERSION,
	VIM_INDEX_HREF,
	VIM_INDEX_JSON,
	VIM_INDEX_VERSION,
} from "../src/views/assets";
import { extractDocumentTocItems } from "../src/views/doc-reader";
import { renderLegalDocumentPage } from "../src/views/legal";
import {
	renderNotFoundPage,
	renderServerErrorPage,
} from "../src/views/not-found";
import {
	buildVimGrepEntries,
	buildVimIndexJson,
	buildVimPaletteEntries,
	renderVimPaletteHtml,
} from "../src/views/vim-palette";
import { describe, expect, test } from "bun:test";

describe("Web unit: html utilities", () => {
	test("escapeHtml escapes all five HTML special characters safely", () => {
		expect(escapeHtml(`<script>alert("x" & 'y')</script>`)).toBe(
			"&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;",
		);
		expect(escapeHtml("plain text 123")).toBe("plain text 123");
	});

	test("renderExternalAttrs returns target/rel only for external links", () => {
		expect(renderExternalAttrs(true)).toBe(EXTERNAL_LINK_ATTRS);
		expect(renderExternalAttrs(false)).toBe("");
		expect(renderExternalAttrs(undefined)).toBe("");
	});
});

describe("Web unit: env, assets, and data lookups", () => {
	test("resolveWebEnv prioritizes bindings, strips trailing slashes, and falls back to defaults", () => {
		const prevSite = process.env.SITE_URL;
		const prevMcp = process.env.MCP_URL;
		try {
			delete process.env.SITE_URL;
			delete process.env.MCP_URL;

			for (const source of [{}, undefined, null, "invalid", 99]) {
				expect(resolveWebEnv(source)).toEqual({
					SITE_URL: DEFAULT_SITE_URL,
					MCP_URL: DEFAULT_MCP_URL,
				});
			}

			expect(
				resolveWebEnv({
					SITE_URL: "https://preview.kyosuke.dev///",
					MCP_URL: "https://preview-mcp.kyosuke.dev/",
				}),
			).toEqual({
				SITE_URL: "https://preview.kyosuke.dev",
				MCP_URL: "https://preview-mcp.kyosuke.dev",
			});

			expect(resolveWebEnv({ SITE_URL: 123, MCP_URL: "" })).toEqual({
				SITE_URL: DEFAULT_SITE_URL,
				MCP_URL: DEFAULT_MCP_URL,
			});

			process.env.SITE_URL = "https://env.kyosuke.dev/";
			process.env.MCP_URL = "https://env-mcp.kyosuke.dev/";
			expect(resolveWebEnv({})).toEqual({
				SITE_URL: "https://env.kyosuke.dev",
				MCP_URL: "https://env-mcp.kyosuke.dev",
			});
		} finally {
			if (prevSite === undefined) delete process.env.SITE_URL;
			else process.env.SITE_URL = prevSite;
			if (prevMcp === undefined) delete process.env.MCP_URL;
			else process.env.MCP_URL = prevMcp;
		}
	});

	test("assets hash deterministically and keep favicon, styles, JS, JSON, and Jiku assets in sync", () => {
		expect(hashContent("abc")).toBe(hashContent("abc"));
		expect(hashContent("abc")).not.toBe(hashContent("abd"));
		expect(STYLES_VERSION).toBe(hashContent(STYLES_CSS));
		expect(STYLES_HREF).toBe(`/styles.css?v=${STYLES_VERSION}`);
		expect(JIKU_CSS_VERSION).toBe(hashContent(JIKU_CSS));
		expect(JIKU_CSS_HREF).toBe(`/jiku.css?v=${JIKU_CSS_VERSION}`);
		expect(JIKU_CSS).toContain(".spec-document");
		expect(JIKU_CSS).toContain(".reader-article-jiku");
		expect(JIKU_RUNTIME_VERSION).toBe(hashContent(JIKU_RUNTIME_JS));
		expect(JIKU_RUNTIME_HREF).toBe(
			`/jiku-runtime.js?v=${JIKU_RUNTIME_VERSION}`,
		);
		expect(JIKU_RUNTIME_JS.length).toBeGreaterThan(1000);
		expect(BOOT_JS_VERSION).toBe(hashContent(BOOT_JS));
		expect(BOOT_JS_HREF).toBe(`/boot.js?v=${BOOT_JS_VERSION}`);
		expect(VIM_APP_JS_VERSION).toBe(hashContent(VIM_APP_JS));
		expect(VIM_APP_JS_HREF).toBe(`/vim-app.js?v=${VIM_APP_JS_VERSION}`);
		expect(VIM_INDEX_VERSION).toBe(hashContent(VIM_INDEX_JSON));
		expect(VIM_INDEX_HREF).toBe(`/vim-index.json?v=${VIM_INDEX_VERSION}`);
		expect(HERO_SPOTLIGHT_JS_VERSION).toBe(hashContent(HERO_SPOTLIGHT_JS));
		expect(HERO_SPOTLIGHT_JS_HREF).toBe(
			`/hero-spotlight.js?v=${HERO_SPOTLIGHT_JS_VERSION}`,
		);
		expect(CONTACT_FORM_JS_VERSION).toBe(hashContent(CONTACT_FORM_JS));
		expect(CONTACT_FORM_JS_HREF).toBe(
			`/contact-form.js?v=${CONTACT_FORM_JS_VERSION}`,
		);
		for (const jsBody of [
			BOOT_JS,
			VIM_APP_JS,
			HERO_SPOTLIGHT_JS,
			CONTACT_FORM_JS,
		]) {
			expect(() => new Function(jsBody)).not.toThrow();
		}
		expect(FAVICON_DATA_URI).toBe(
			`data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`,
		);
	});

	test("security-headers builds strict CSP without unsafe-inline scripts and resolves HTML cache-control", () => {
		expect(BASE_SECURITY_HEADERS["X-Content-Type-Options"]).toBe("nosniff");
		expect(BASE_SECURITY_HEADERS["X-Frame-Options"]).toBe("DENY");
		expect(BASE_SECURITY_HEADERS["Referrer-Policy"]).toBe(
			"strict-origin-when-cross-origin",
		);
		expect(BASE_SECURITY_HEADERS["Permissions-Policy"]).toContain("camera=()");

		const defaultCsp = buildContentSecurityPolicy();
		expect(defaultCsp).toContain("script-src 'self'");
		expect(defaultCsp).not.toContain("script-src 'self' 'unsafe-inline'");
		expect(defaultCsp).not.toContain("challenges.cloudflare.com");
		expect(defaultCsp).toContain("connect-src 'self'");
		expect(defaultCsp).toContain("frame-src 'none'");
		expect(defaultCsp).toContain("object-src 'none'");
		expect(defaultCsp).toContain("frame-ancestors 'none'");

		const turnstileCsp = buildContentSecurityPolicy({ allowTurnstile: true });
		expect(turnstileCsp).toContain(
			"script-src 'self' https://challenges.cloudflare.com",
		);
		expect(turnstileCsp).toContain(
			"connect-src 'self' https://challenges.cloudflare.com",
		);
		expect(turnstileCsp).toContain(
			"frame-src https://challenges.cloudflare.com",
		);

		expect(resolveHtmlCacheControl(false)).toBe(
			"public, max-age=60, s-maxage=300, stale-while-revalidate=600",
		);
		expect(resolveHtmlCacheControl(true)).toBe("private, no-store");
		expect(VIM_APP_JS).toContain("data-vim-index-url");
		expect(VIM_APP_JS).toContain("ensureIndexLoaded");
	});

	test("BOOT_JS applies saved theme, resolves ?lang=/localStorage priority, preserves doc routes, and survives storage errors", () => {
		const runBoot = (options: {
			search?: string;
			docRoute?: boolean;
			defaultLang?: string;
			storage?: Record<string, string> | "throw";
		}) => {
			const attrs = new Map<string, string>([
				["data-lang", options.defaultLang ?? "ja"],
				["lang", options.defaultLang ?? "ja"],
				["data-theme", "dark"],
			]);
			if (options.docRoute) attrs.set("data-doc-route", "true");
			const classes = new Set<string>();
			const mockDocument = {
				documentElement: {
					classList: {
						add: (name: string) => classes.add(name),
					},
					getAttribute: (name: string) => attrs.get(name) ?? null,
					setAttribute: (name: string, value: string) => attrs.set(name, value),
				},
			};
			const mockStorage = {
				getItem: (key: string) => {
					if (options.storage === "throw") {
						throw new Error("storage blocked");
					}
					return options.storage?.[key] ?? null;
				},
			};
			const mockWindow = {
				location: { search: options.search ?? "" },
			};
			new Function("document", "window", "localStorage", BOOT_JS)(
				mockDocument,
				mockWindow,
				mockStorage,
			);
			return { attrs, classes };
		};

		// Saved theme + saved lang apply on regular routes
		const saved = runBoot({
			storage: { "kyosuke-theme": "light", "kyosuke-lang": "en" },
		});
		expect(saved.classes.has("js-ready")).toBe(true);
		expect(saved.attrs.get("data-theme")).toBe("light");
		expect(saved.attrs.get("data-lang")).toBe("en");
		expect(saved.attrs.get("lang")).toBe("en");

		// Explicit ?lang= overrides localStorage
		const queryWin = runBoot({
			search: "?lang=ja",
			storage: { "kyosuke-theme": "dark", "kyosuke-lang": "en" },
		});
		expect(queryWin.attrs.get("data-lang")).toBe("ja");

		// Doc routes preserve SSR data-lang even when localStorage has another language
		const docRoute = runBoot({
			docRoute: true,
			defaultLang: "en",
			storage: { "kyosuke-theme": "light", "kyosuke-lang": "ja" },
		});
		expect(docRoute.attrs.get("data-theme")).toBe("light");
		expect(docRoute.attrs.get("data-lang")).toBe("en");

		// Storage errors do not throw and still mark js-ready
		const blocked = runBoot({ storage: "throw" });
		expect(blocked.classes.has("js-ready")).toBe(true);
		expect(blocked.attrs.get("data-theme")).toBe("dark");
	});

	test("product and Jiku doc lookups resolve all registered items, groups, and legacy slugs", () => {
		expect(PRODUCTS.length).toBe(6);
		for (const product of PRODUCTS) {
			expect(findProductBySlug(product.slug)).toBe(product);
		}
		expect(findProductBySlug("unknown-product")).toBeUndefined();

		expect(PRODUCT_GROUPS.map((group) => group.id)).toEqual([
			"accelhack",
			"personal",
		]);
		expect(
			getProductsByGroup("accelhack").map((product) => product.name),
		).toEqual(["ADeT X", "Tenpla", "AI Pal"]);
		expect(
			getProductsByGroup("personal").map((product) => product.name),
		).toEqual(["usagi", "tora", "gutara arcade"]);
		expect(LEGACY_PRODUCT_SLUGS["gutara-games"]).toBe("gutara-arcade");

		expect(GUIDELINE_CATALOG.length).toBe(10);
		for (const guideline of GUIDELINE_CATALOG) {
			expect(findGuidelineDoc(guideline.topic)).toBe(guideline);
			for (const lang of ["ja", "en"] as const) {
				const html = loadGuidelineHtml(guideline, lang);
				expect(html).toContain('class="spec-document jiku-embedded"');
				expect(html).toContain(`data-spec-key="${guideline.specKey[lang]}"`);
				expect(html).not.toContain('href="spec://');
			}
		}
		expect(findGuidelineDoc("unknown-doc")).toBeUndefined();

		expect(SETUP_CATALOG.length).toBe(4);
		for (const setupGuide of SETUP_CATALOG) {
			expect(findSetupDoc(setupGuide.topic)).toBe(setupGuide);
			const html = loadSetupHtml(setupGuide);
			expect(html).toContain('class="spec-document jiku-embedded"');
			expect(html).toContain(`data-spec-key="${setupGuide.specKey}"`);
			expect(html).not.toContain('href="spec://');
		}
		expect(findSetupDoc("unknown-setup")).toBeUndefined();
	});

	test("buildVimPaletteEntries and buildVimIndexJson expose lazy palette/grep corpus without inline JSON bloat", () => {
		const entries = buildVimPaletteEntries();
		expect(entries.length).toBe(
			5 +
				1 +
				LEGAL_DOCUMENTS.length +
				PRODUCTS.length +
				GUIDELINE_CATALOG.length +
				SETUP_CATALOG.length +
				2,
		);
		expect(entries.some((entry) => entry.id === "page-legal")).toBe(true);
		expect(entries.some((entry) => entry.id === "legal-terms")).toBe(true);
		expect(entries.some((entry) => entry.id === "legal-privacy")).toBe(true);
		expect(entries.some((entry) => entry.id === "legal-security")).toBe(true);
		const workflowEntry = entries.find((entry) => entry.id === "doc-workflow");
		expect(workflowEntry?.badge).toEqual({
			ja: "プレイブック",
			en: "Playbook",
		});
		expect(workflowEntry?.docSlug).toBe("workflow");

		const commitEntry = entries.find((entry) => entry.id === "doc-commit");
		expect(commitEntry?.badge).toEqual({ ja: "開発規約", en: "Guideline" });
		expect(commitEntry?.docSlug).toBe("commit");

		const html = renderVimPaletteHtml(VIM_INDEX_HREF);
		expect(html).toContain(`data-vim-index-url="${VIM_INDEX_HREF}"`);
		expect(html).not.toContain('id="vim-palette-data"');
		expect(html).not.toContain('id="vim-grep-data"');
		expect(html).toContain('id="vim-search-bar"');
		expect(html).toContain('id="vim-whichkey"');
		expect(html).toContain('id="vim-flash-layer"');
		expect(html).toContain('id="vim-showcmd"');
		expect(html).toContain('id="vim-zen-exit"');
		expect(html).toContain('id="vim-mode-grep"');

		const parsedIndex = JSON.parse(buildVimIndexJson()) as {
			entries: Array<{ id: string }>;
			grep: Array<{ href: string }>;
		};
		expect(parsedIndex.entries.some((e) => e.id === "product-usagi")).toBe(
			true,
		);
		expect(parsedIndex.entries.some((e) => e.id === "setup-neovim")).toBe(true);
		expect(parsedIndex.grep.length).toBeGreaterThan(40);
	});

	test("doc-index formats architecture diagrams safely and extracts Jiku sections and reading metadata", () => {
		const formatted = formatArchitectureDiagram(
			"[Client <Browser>] ──▶ [Edge Worker] # SSoT & cache",
		);
		expect(formatted).toContain(
			'<span class="arch-node">[Client &lt;Browser&gt;]</span>',
		);
		expect(formatted).toContain('<span class="arch-arrow">──▶</span>');
		expect(formatted).toContain('<span class="arch-node">[Edge Worker]</span>');
		expect(formatted).toContain(
			'<span class="syn-cm"># SSoT &amp; cache</span>',
		);

		const workflowDoc = findGuidelineDoc("workflow");
		expect(workflowDoc).toBeDefined();
		if (workflowDoc) {
			const jikuHtml = loadGuidelineHtml(workflowDoc, "ja");
			const sections = extractJikuSections(jikuHtml);
			expect(sections.length).toBeGreaterThanOrEqual(2);
			expect(sections[0]?.id.length).toBeGreaterThan(0);
			expect(sections[0]?.title.length).toBeGreaterThan(0);
			expect(sections[0]?.snippet.length).toBeGreaterThan(0);

			const readingMeta = estimateReadingMetaFromHtml(jikuHtml);
			expect(readingMeta.sections).toBe(sections.length);
			expect(readingMeta.minutes).toBeGreaterThanOrEqual(1);
		}

		const syntheticHtml = `<section id="sec-intro"><h2 class="section-heading"><span class="section-number">01</span>Intro &amp; Overview</h2><p>Hello <code>world</code> &amp; friends.</p></section>`;
		const syntheticSections = extractJikuSections(syntheticHtml, 20);
		expect(syntheticSections).toEqual([
			{
				id: "sec-intro",
				num: "01",
				title: "Intro & Overview",
				snippet: "Hello world & frien…",
			},
		]);
		expect(estimateReadingMetaFromHtml(syntheticHtml)).toEqual({
			minutes: 1,
			sections: 1,
		});
	});

	test("buildVimGrepEntries indexes products, JA/EN guidelines, and setup guides from Jiku HTML SSoT", () => {
		const grepEntries = buildVimGrepEntries();
		expect(grepEntries.length).toBeGreaterThan(40);
		expect(
			grepEntries.some(
				(entry) => entry.lang === "ja" && entry.href === "/products/adet-x",
			),
		).toBe(true);
		expect(
			grepEntries.some(
				(entry) =>
					entry.lang === "en" && entry.href === "/products/adet-x?lang=en",
			),
		).toBe(true);
		expect(
			grepEntries.some(
				(entry) =>
					entry.lang === "ja" &&
					entry.badge === "Playbook" &&
					entry.href.startsWith("/docs/ja/workflow#"),
			),
		).toBe(true);
		expect(
			grepEntries.some(
				(entry) =>
					entry.badge === "Setup" &&
					entry.href.startsWith("/docs/setup/neovim#"),
			),
		).toBe(true);
		for (const entry of grepEntries) {
			expect(entry.path.length).toBeGreaterThan(0);
			expect(entry.section.length).toBeGreaterThan(0);
			expect(entry.title.length).toBeGreaterThan(0);
			expect(entry.snippet.length).toBeGreaterThan(0);
			expect(entry.href.startsWith("/")).toBe(true);
		}
	});

	test("contact email constants and PROFILE contact channel stay in sync without placeholder text", () => {
		expect(CONTACT_EMAIL).toBe("contact@kyosuke.dev");
		expect(CONTACT_EMAIL_HREF).toBe("mailto:contact@kyosuke.dev");
		expect(PROFILE.contactEmail).toBe(CONTACT_EMAIL);
		expect(PROFILE.links.email).toBe(CONTACT_EMAIL_HREF);

		const emailChannel = PROFILE.contactChannels.find(
			(channel) => channel.id === "email",
		);
		expect(emailChannel).toBeDefined();
		expect(emailChannel?.label).toEqual({ ja: "Email", en: "Email" });
		expect(emailChannel?.value).toBe(CONTACT_EMAIL);
		expect(emailChannel?.href).toBe(CONTACT_EMAIL_HREF);
		expect(emailChannel?.copyable).toBe(true);
		expect(emailChannel?.external).toBeUndefined();
		expect(emailChannel?.note.ja.trim().length).toBeGreaterThan(0);
		expect(emailChannel?.note.en.trim().length).toBeGreaterThan(0);
		expect(emailChannel?.note.ja).toContain("構想整理");
		expect(emailChannel?.note.en).toContain("project framing");
		expect(emailChannel?.note.ja).not.toContain("差し替え");
		expect(emailChannel?.note.ja).not.toContain("実アドレス");
		expect(emailChannel?.note.en).not.toContain("placeholder");
		expect(emailChannel?.note.en).not.toContain("editable in profile.ts");
	});

	test("extractDocumentTocItems extracts numbered section anchors and decodes HTML entities", () => {
		const workflowDoc = findGuidelineDoc("workflow");
		expect(workflowDoc).toBeDefined();
		if (!workflowDoc) return;

		const jaItems = extractDocumentTocItems(
			loadGuidelineHtml(workflowDoc, "ja"),
		);
		expect(jaItems.length).toBeGreaterThanOrEqual(6);
		expect(jaItems[0]).toEqual({
			href: "#principles",
			num: "01",
			label: "開発の 5 原則",
		});

		const enItems = extractDocumentTocItems(
			loadGuidelineHtml(workflowDoc, "en"),
		);
		expect(enItems.some((item) => item.label.includes("&"))).toBe(true);
		expect(enItems.some((item) => item.label.includes("&amp;"))).toBe(false);

		const synthetic = `<nav class="jiku-doc-toc"><ol><li><a href="#rules"><span class="jiku-toc-num">01</span><span>Do &amp; Don&#x27;t &lt;tag&gt;</span></a></li></ol></nav>`;
		expect(extractDocumentTocItems(synthetic)).toEqual([
			{ href: "#rules", num: "01", label: "Do & Don't <tag>" },
		]);
		expect(extractDocumentTocItems("<div>no toc here</div>")).toEqual([]);
	});
});

describe("Web unit: contact form validation, origin guard, and email submission", () => {
	test("resolveContactEnv and resolvePublicTurnstileSiteKey isolate secrets and apply defaults", () => {
		const prevRecipient = process.env.CONTACT_RECIPIENT_EMAIL;
		const prevSender = process.env.CONTACT_SENDER_EMAIL;
		const prevSiteKey = process.env.TURNSTILE_SITE_KEY;
		const prevSecretKey = process.env.TURNSTILE_SECRET_KEY;
		try {
			delete process.env.CONTACT_RECIPIENT_EMAIL;
			delete process.env.CONTACT_SENDER_EMAIL;
			delete process.env.TURNSTILE_SITE_KEY;
			delete process.env.TURNSTILE_SECRET_KEY;

			expect(resolveContactEnv({})).toEqual({
				SITE_URL: DEFAULT_SITE_URL,
				CONTACT_RECIPIENT_EMAIL: CONTACT_EMAIL,
				CONTACT_SENDER_EMAIL: CONTACT_EMAIL,
				TURNSTILE_SITE_KEY: undefined,
				TURNSTILE_SECRET_KEY: undefined,
				EMAIL: undefined,
			});
			expect(resolvePublicTurnstileSiteKey({})).toBeUndefined();
			expect(
				resolvePublicTurnstileSiteKey({ TURNSTILE_SITE_KEY: "site-only" }),
			).toBeUndefined();
			expect(
				resolvePublicTurnstileSiteKey({ TURNSTILE_SECRET_KEY: "secret-only" }),
			).toBeUndefined();
			expect(
				resolvePublicTurnstileSiteKey({
					TURNSTILE_SITE_KEY: "  site-key  ",
					TURNSTILE_SECRET_KEY: "secret-key",
				}),
			).toBe("site-key");

			const sendFn = async () => ({ messageId: "ok" });
			const resolved = resolveContactEnv({
				SITE_URL: "https://preview.kyosuke.dev/",
				CONTACT_RECIPIENT_EMAIL: "  inbox@example.com  ",
				CONTACT_SENDER_EMAIL: "  noreply@kyosuke.dev  ",
				EMAIL: { send: sendFn },
			});
			expect(resolved.SITE_URL).toBe("https://preview.kyosuke.dev");
			expect(resolved.CONTACT_RECIPIENT_EMAIL).toBe("inbox@example.com");
			expect(resolved.CONTACT_SENDER_EMAIL).toBe("noreply@kyosuke.dev");
			expect(resolved.EMAIL?.send).toBe(sendFn);

			expect(
				resolveContactEnv({ EMAIL: { send: "not-a-function" } }).EMAIL,
			).toBeUndefined();
			expect(resolveContactEnv({ EMAIL: null }).EMAIL).toBeUndefined();
		} finally {
			if (prevRecipient === undefined)
				delete process.env.CONTACT_RECIPIENT_EMAIL;
			else process.env.CONTACT_RECIPIENT_EMAIL = prevRecipient;
			if (prevSender === undefined) delete process.env.CONTACT_SENDER_EMAIL;
			else process.env.CONTACT_SENDER_EMAIL = prevSender;
			if (prevSiteKey === undefined) delete process.env.TURNSTILE_SITE_KEY;
			else process.env.TURNSTILE_SITE_KEY = prevSiteKey;
			if (prevSecretKey === undefined) delete process.env.TURNSTILE_SECRET_KEY;
			else process.env.TURNSTILE_SECRET_KEY = prevSecretKey;
		}
	});

	test("isValidEmailAddress and isValidOptionalPhone enforce format, length, and header-injection boundaries", () => {
		expect(isValidEmailAddress("user+tag@example.co.jp")).toBe(true);
		expect(isValidEmailAddress("a@b.io")).toBe(true);
		expect(isValidEmailAddress("ab")).toBe(false);
		expect(isValidEmailAddress(`${"a".repeat(65)}@example.com`)).toBe(false);
		expect(isValidEmailAddress(`${"a".repeat(64)}@example.com`)).toBe(true);
		const domain200 = `${"a".repeat(60)}.${"b".repeat(60)}.${"c".repeat(60)}.example.com`;
		const exact254 = `${"u".repeat(254 - 1 - domain200.length)}@${domain200}`;
		expect(exact254.length).toBe(254);
		expect(isValidEmailAddress(exact254)).toBe(true);
		expect(isValidEmailAddress(`x${exact254}`)).toBe(false);
		expect(isValidEmailAddress("user@example.com\r\nBcc:evil@x.com")).toBe(
			false,
		);
		expect(isValidEmailAddress("user\u001f@example.com")).toBe(false);
		expect(isValidEmailAddress("user\u007f@example.com")).toBe(false);
		expect(isValidEmailAddress("user\t@example.com")).toBe(false);
		expect(isValidEmailAddress("user name@example.com")).toBe(false);
		expect(isValidEmailAddress("@example.com")).toBe(false);
		expect(isValidEmailAddress("a@b@example.com")).toBe(false);
		expect(isValidEmailAddress(".user@example.com")).toBe(false);
		expect(isValidEmailAddress("user.@example.com")).toBe(false);
		expect(isValidEmailAddress("us..er@example.com")).toBe(false);
		expect(isValidEmailAddress("user@localhost")).toBe(false);
		expect(isValidEmailAddress("user@example.c")).toBe(false);
		expect(isValidEmailAddress("user@example.123")).toBe(false);
		expect(isValidEmailAddress("user@-example.com")).toBe(false);

		expect(isValidOptionalPhone("")).toBe(true);
		expect(isValidOptionalPhone("090-1234-5678")).toBe(true);
		expect(isValidOptionalPhone("+81 (03) 1234-5678")).toBe(true);
		expect(isValidOptionalPhone("123456")).toBe(true);
		expect(isValidOptionalPhone("12345")).toBe(false);
		expect(isValidOptionalPhone("1".repeat(20))).toBe(true);
		expect(isValidOptionalPhone("1".repeat(21))).toBe(false);
		const exact40Phone = `${"1".repeat(20)}${"-".repeat(20)}`;
		expect(exact40Phone.length).toBe(40);
		expect(isValidOptionalPhone(exact40Phone)).toBe(true);
		expect(isValidOptionalPhone(`${exact40Phone}-`)).toBe(false);
		expect(isValidOptionalPhone("090-abcd-5678")).toBe(false);
		expect(isValidOptionalPhone("090-1234\n5678")).toBe(false);
		expect(isValidOptionalPhone("090-1234\u007f5678")).toBe(false);
	});

	test("validateContactInput handles valid inputs, optional phone, honeypot trap, and boundary failures", () => {
		const valid = validateContactInput({
			name: "  山田 太郎  ",
			email: "  taro@example.com  ",
			phone: "",
			message:
				"  AI 活用と業務改善の伴走について相談したいです。\r\nよろしくお願いします。\t詳細あり  ",
			pagePath: "/about",
			lang: "ja",
		});
		expect(valid).toEqual({
			ok: true,
			isSpamTrap: false,
			data: {
				name: "山田 太郎",
				email: "taro@example.com",
				phone: "",
				message:
					"AI 活用と業務改善の伴走について相談したいです。\nよろしくお願いします。\t詳細あり",
				pagePath: "/about",
				lang: "ja",
			},
		});

		expect(
			validateContactInput({
				name: "a".repeat(100),
				email: "ok@example.com",
				message: "1234567890",
			}).ok,
		).toBe(true);
		expect(
			validateContactInput({
				name: "Ok",
				email: "ok@example.com",
				message: "b".repeat(4000),
			}).ok,
		).toBe(true);

		// Unsafe pagePath falls back to /work
		const fallbackPath = validateContactInput({
			name: "Jane",
			email: "jane@example.com",
			message: "Hello from an English inquiry form submission.",
			pagePath: "https://evil.example/phish",
			lang: "en",
		});
		expect(
			fallbackPath.ok && !fallbackPath.isSpamTrap && fallbackPath.data.pagePath,
		).toBe("/work");

		// Honeypot triggers spam trap immediately without validation errors
		const trap = validateContactInput({
			name: "",
			email: "",
			message: "",
			website: "https://spam.example",
			lang: "en",
		});
		expect(trap).toEqual({ ok: true, isSpamTrap: true, lang: "en" });

		// Boundary validation errors (distinct required vs invalid messages)
		const emptyRes = validateContactInput({
			name: "   ",
			email: "",
			phone: "bad!",
			message: "",
		});
		expect(emptyRes.ok).toBe(false);
		if (!emptyRes.ok) {
			expect(emptyRes.fieldErrors.name?.ja).toBe("お名前を入力してください。");
			expect(emptyRes.fieldErrors.email?.ja).toBe(
				"メールアドレスを入力してください。",
			);
			expect(emptyRes.fieldErrors.phone?.ja).toContain("電話番号");
			expect(emptyRes.fieldErrors.message?.ja).toBe("要件を入力してください。");
		}

		const controlAndLengthRes = validateContactInput({
			name: "Line1\nLine2",
			email: "not-an-email",
			message: "123456789",
		});
		expect(controlAndLengthRes.ok).toBe(false);
		if (!controlAndLengthRes.ok) {
			expect(controlAndLengthRes.fieldErrors.name?.ja).toContain("100");
			expect(controlAndLengthRes.fieldErrors.email?.ja).toContain("形式");
			expect(controlAndLengthRes.fieldErrors.message?.ja).toContain("10");
		}

		const tooLongRes = validateContactInput({
			name: "a".repeat(101),
			email: "ok@example.com",
			message: "a".repeat(4001),
		});
		expect(tooLongRes.ok).toBe(false);
		if (!tooLongRes.ok) {
			expect(tooLongRes.fieldErrors.name).toBeDefined();
			expect(tooLongRes.fieldErrors.message?.ja).toContain("4000");
		}

		const nullByteMessage = validateContactInput({
			name: "Ok",
			email: "ok@example.com",
			message: "hello world\u0000injected",
		});
		expect(nullByteMessage.ok).toBe(false);

		const delByteMessage = validateContactInput({
			name: "Ok",
			email: "ok@example.com",
			message: "hello world\u007finjected",
		});
		expect(delByteMessage.ok).toBe(false);
	});

	test("isAllowedContactOrigin enforces Sec-Fetch-Site, Origin, and Referer rules", () => {
		const req = (
			headers: Record<string, string>,
			url = "https://kyosuke.dev/api/contact",
		) =>
			new Request(url, {
				method: "POST",
				headers,
			});

		// Matches configured siteUrl origin even when request URL differs
		expect(
			isAllowedContactOrigin(
				req({ Origin: "https://kyosuke.dev" }, "http://localhost/api/contact"),
				"https://kyosuke.dev",
			),
		).toBe(true);
		// Matches request URL origin even when siteUrl differs (e.g. preview host)
		expect(
			isAllowedContactOrigin(
				req(
					{ Origin: "https://preview.workers.dev" },
					"https://preview.workers.dev/api/contact",
				),
				"https://kyosuke.dev",
			),
		).toBe(true);
		// Invalid siteUrl falls back safely to request URL origin
		expect(
			isAllowedContactOrigin(
				req({ Origin: "https://kyosuke.dev" }),
				"not-a-valid-site-url",
			),
		).toBe(true);
		expect(
			isAllowedContactOrigin(
				req({ Origin: "https://evil.example" }),
				"https://kyosuke.dev",
			),
		).toBe(false);
		expect(
			isAllowedContactOrigin(req({ Origin: "null" }), "https://kyosuke.dev"),
		).toBe(false);
		expect(
			isAllowedContactOrigin(
				req({ Origin: "not-a-url" }),
				"https://kyosuke.dev",
			),
		).toBe(false);
		expect(
			isAllowedContactOrigin(
				req({ "Sec-Fetch-Site": "cross-site", Origin: "https://kyosuke.dev" }),
				"https://kyosuke.dev",
			),
		).toBe(false);
		expect(
			isAllowedContactOrigin(
				req({ "Sec-Fetch-Site": "  SAME-SITE  " }),
				"https://kyosuke.dev",
			),
		).toBe(false);
		expect(
			isAllowedContactOrigin(
				req({ "Sec-Fetch-Site": "same-origin" }),
				"https://kyosuke.dev",
			),
		).toBe(true);
		expect(
			isAllowedContactOrigin(
				req({ "Sec-Fetch-Site": "none" }),
				"https://kyosuke.dev",
			),
		).toBe(true);
		expect(
			isAllowedContactOrigin(
				req({ Referer: "https://kyosuke.dev/work#contact" }),
				"https://kyosuke.dev",
			),
		).toBe(true);
		expect(
			isAllowedContactOrigin(
				req({ Referer: "https://evil.example/form" }),
				"https://kyosuke.dev",
			),
		).toBe(false);
		expect(
			isAllowedContactOrigin(
				req({ Referer: "invalid" }),
				"https://kyosuke.dev",
			),
		).toBe(false);
		expect(isAllowedContactOrigin(req({}), "https://kyosuke.dev")).toBe(true);

		// extractClientIp prefers cf-connecting-ip and picks only the first X-Forwarded-For IP
		expect(
			extractClientIp(
				req({
					"cf-connecting-ip": "198.51.100.1",
					"x-forwarded-for": "203.0.113.10, 10.0.0.1",
				}),
			),
		).toBe("198.51.100.1");
		expect(
			extractClientIp(req({ "x-forwarded-for": " 203.0.113.10 , 10.0.0.1" })),
		).toBe("203.0.113.10");
		expect(extractClientIp(req({}))).toBeNull();
	});

	test("buildContactEmailPayload escapes HTML/XSS, encodes mailto query params, and truncates subject code-point-safely", () => {
		const exact80Name = "N".repeat(80);
		const exact80Payload = buildContactEmailPayload(
			{
				name: exact80Name,
				email: "a?subject=phish&body=evil@example.com",
				phone: "090-1234-5678",
				message: "Exact 80-character name must not be truncated.",
				pagePath: "/work",
				lang: "en",
			},
			{
				senderEmail: "contact@kyosuke.dev",
				recipientEmail: "inbox@example.com",
				sentAt: new Date("2026-12-13T12:00:00.000Z"),
			},
		);
		expect(exact80Payload.subject).toBe(
			`[kyosuke.dev] お問い合わせ: ${exact80Name}`,
		);
		expect(exact80Payload.subject.endsWith("...")).toBe(false);
		expect(exact80Payload.html).toContain(
			'href="mailto:a%3Fsubject%3Dphish%26body%3Devil@example.com"',
		);

		// Surrogate-pair emoji truncation must never split UTF-16 pairs
		const emojiLongName = `${"A".repeat(79)}😀😀`;
		const emojiPayload = buildContactEmailPayload(
			{
				name: emojiLongName,
				email: "emoji@example.com",
				phone: "",
				message: "Testing surrogate-pair safe subject truncation.",
				pagePath: "/work",
				lang: "ja",
			},
			{
				senderEmail: "contact@kyosuke.dev",
				recipientEmail: "inbox@example.com",
			},
		);
		expect(emojiPayload.subject).toBe(
			`[kyosuke.dev] お問い合わせ: ${"A".repeat(79)}😀...`,
		);

		const longName = `<script>"${"A".repeat(90)}"</script>`;
		const payload = buildContactEmailPayload(
			{
				name: longName,
				email: "alice@example.com",
				phone: "",
				message: "Line 1 <img onerror=alert(1)>\nLine 2 & 'quote'",
				pagePath: "/work",
				lang: "ja",
			},
			{
				senderEmail: "contact@kyosuke.dev",
				recipientEmail: "inbox@example.com",
				sentAt: new Date("2026-12-13T12:00:00.000Z"),
			},
		);

		expect(payload.from).toEqual({
			name: "kyosuke.dev Contact Form",
			email: "contact@kyosuke.dev",
		});
		expect(payload.to).toBe("inbox@example.com");
		expect(payload.replyTo).toBe("alice@example.com");
		expect(payload.subject.endsWith("...")).toBe(true);
		expect(payload.text).toContain("未入力 / Not provided");
		expect(payload.text).toContain("2026-12-13T12:00:00.000Z");
		expect(payload.html).not.toContain("<script>");
		expect(payload.html).not.toContain("<img");
		expect(payload.html).toContain("&lt;script&gt;");
		expect(payload.html).toContain(
			"Line 1 &lt;img onerror=alert(1)&gt;<br />Line 2 &amp; &#39;quote&#39;",
		);
	});

	test("verifyTurnstileToken and submitContactInquiry handle Turnstile, rate limits, and delivery errors with zero side effects on rejection", async () => {
		let fetchCalls = 0;
		expect(
			await verifyTurnstileToken({
				token: "   ",
				secretKey: "sec",
				fetchImpl: async () => {
					fetchCalls++;
					return new Response(JSON.stringify({ success: true }));
				},
			}),
		).toBe(false);
		expect(fetchCalls).toBe(0);

		expect(
			await verifyTurnstileToken({
				token: "valid-token",
				secretKey: "sec",
				remoteIp: "203.0.113.10",
				fetchImpl: async (_url, init) => {
					expect(String(init?.body)).toContain("remoteip=203.0.113.10");
					return new Response(JSON.stringify({ success: true }), {
						status: 200,
					});
				},
			}),
		).toBe(true);

		expect(
			await verifyTurnstileToken({
				token: "valid-no-ip",
				secretKey: "sec",
				fetchImpl: async (_url, init) => {
					expect(String(init?.body)).not.toContain("remoteip=");
					return new Response(JSON.stringify({ success: true }), {
						status: 200,
					});
				},
			}),
		).toBe(true);

		expect(
			await verifyTurnstileToken({
				token: "bad-token",
				secretKey: "sec",
				fetchImpl: async () =>
					new Response(JSON.stringify({ success: false }), { status: 200 }),
			}),
		).toBe(false);

		// Non-2xx response must fail even if body claims success:true
		expect(
			await verifyTurnstileToken({
				token: "http-fail",
				secretKey: "sec",
				fetchImpl: async () =>
					new Response(JSON.stringify({ success: true }), { status: 500 }),
			}),
		).toBe(false);

		expect(
			await verifyTurnstileToken({
				token: "network-fail",
				secretKey: "sec",
				fetchImpl: async () => {
					throw new Error("network down");
				},
			}),
		).toBe(false);

		const sent: ContactEmailPayload[] = [];
		const baseEnv = {
			SITE_URL: "https://kyosuke.dev",
			CONTACT_RECIPIENT_EMAIL: "inbox@example.com",
			CONTACT_SENDER_EMAIL: "contact@kyosuke.dev",
			EMAIL: {
				async send(payload: ContactEmailPayload) {
					sent.push(payload);
					return { messageId: "m1" };
				},
			},
		};
		const validRaw = {
			name: "Ken",
			email: "ken@example.com",
			phone: "090-1111-2222",
			message: "Checking Turnstile and delivery error handling behavior.",
			lang: "en",
		};

		// Shared localized 403 origin rejection outcome
		const originFailEn = buildForbiddenOriginOutcome("en");
		expect(originFailEn.status).toBe(403);
		expect(originFailEn.body.ok).toBe(false);
		expect(originFailEn.body.message).toContain("invalid origin");

		const originFailJa = buildForbiddenOriginOutcome("ja");
		expect(originFailJa.status).toBe(403);
		expect(originFailJa.body.ok).toBe(false);
		expect(originFailJa.body.message).toContain("不正な送信元");

		// Honeypot returns ok:true with localized message and zero sends
		const spamOutcome = await submitContactInquiry({
			raw: { ...validRaw, website: "https://spam.example" },
			contactEnv: baseEnv,
		});
		expect(spamOutcome.status).toBe(200);
		expect(spamOutcome.body.ok).toBe(true);
		expect(spamOutcome.body.message).toContain("inquiry has been sent");
		expect(sent.length).toBe(0);

		// Turnstile required when secret configured: missing token -> 400 without calling fetch, zero sends
		let turnstileCalls = 0;
		const missingToken = await submitContactInquiry({
			raw: validRaw,
			contactEnv: { ...baseEnv, TURNSTILE_SECRET_KEY: "sec" },
			fetchImpl: async () => {
				turnstileCalls++;
				return new Response(JSON.stringify({ success: true }));
			},
		});
		expect(missingToken.status).toBe(400);
		expect(missingToken.body.ok).toBe(false);
		expect(missingToken.body.fieldErrors?.turnstileToken).toContain(
			"complete the verification",
		);
		expect(turnstileCalls).toBe(0);
		expect(sent.length).toBe(0);

		// Turnstile verification failed -> 400, zero sends
		const badToken = await submitContactInquiry({
			raw: { ...validRaw, turnstileToken: "invalid" },
			contactEnv: { ...baseEnv, TURNSTILE_SECRET_KEY: "sec" },
			fetchImpl: async () =>
				new Response(JSON.stringify({ success: false }), { status: 200 }),
		});
		expect(badToken.status).toBe(400);
		expect(badToken.body.ok).toBe(false);
		expect(badToken.body.fieldErrors?.turnstileToken).toContain(
			"Verification failed",
		);
		expect(sent.length).toBe(0);

		// Turnstile verification passed -> 200, 1 send
		const turnstileOk = await submitContactInquiry({
			raw: { ...validRaw, turnstileToken: "good" },
			contactEnv: { ...baseEnv, TURNSTILE_SECRET_KEY: "sec" },
			fetchImpl: async () =>
				new Response(JSON.stringify({ success: true }), { status: 200 }),
		});
		expect(turnstileOk.status).toBe(200);
		expect(turnstileOk.body.ok).toBe(true);
		expect(sent.length).toBe(1);

		// Rate limit error -> 429
		const rateLimited = await submitContactInquiry({
			raw: validRaw,
			contactEnv: {
				...baseEnv,
				EMAIL: {
					async send() {
						const err = new Error("quota exceeded") as Error & { code: string };
						err.code = "E_RATE_LIMIT_EXCEEDED";
						throw err;
					},
				},
			},
		});
		expect(rateLimited.status).toBe(429);
		expect(rateLimited.body.ok).toBe(false);
		expect(rateLimited.body.message).not.toContain("inbox@example.com");

		// Daily limit error -> 429
		const dailyLimited = await submitContactInquiry({
			raw: validRaw,
			contactEnv: {
				...baseEnv,
				EMAIL: {
					async send() {
						const err = new Error("daily limit") as Error & { code: string };
						err.code = "E_DAILY_LIMIT_EXCEEDED";
						throw err;
					},
				},
			},
		});
		expect(dailyLimited.status).toBe(429);
		expect(dailyLimited.body.ok).toBe(false);

		// Generic delivery error (Error & non-Error throw) -> 502 without leaking internal message or recipient
		for (const thrown of [
			new Error("internal secret inbox@example.com failure"),
			"raw string error",
		]) {
			const deliveryError = await submitContactInquiry({
				raw: validRaw,
				contactEnv: {
					...baseEnv,
					EMAIL: {
						async send() {
							throw thrown;
						},
					},
				},
			});
			expect(deliveryError.status).toBe(502);
			expect(deliveryError.body.ok).toBe(false);
			expect(deliveryError.body.message).not.toContain("inbox@example.com");
			expect(deliveryError.body.message).not.toContain("internal secret");
		}

		// Invalid sender/recipient env config -> 503 without calling send
		const badConfig = await submitContactInquiry({
			raw: validRaw,
			contactEnv: {
				...baseEnv,
				CONTACT_RECIPIENT_EMAIL: "not-valid-email",
			},
		});
		expect(badConfig.status).toBe(503);
		expect(badConfig.body.ok).toBe(false);
		expect(sent.length).toBe(1);
	});
});

describe("Web unit: SEO, OGP SVG, discovery generators, and fuzzy 404 recovery", () => {
	test("wrapSvgText wraps CJK/ASCII cleanly, preserves surrogate pairs, and enforces line/width limits", () => {
		expect(wrapSvgText("", 20, 2)).toEqual([]);
		expect(wrapSvgText("hello", 0, 2)).toEqual([]);
		expect(wrapSvgText("hello", 20, 0)).toEqual([]);
		expect(wrapSvgText("  hello\n\tworld  ", 20, 2)).toEqual(["hello world"]);
		expect(wrapSvgText("abcdefghij", 4, 2)).toEqual(["abcd", "efg…"]);
		// CJK characters count as 2 display units
		expect(wrapSvgText("システムとAIの力で自由に", 8, 2)).toEqual([
			"システム",
			"とAIの…",
		]);
		expect(wrapSvgText("word1  word2", 5, 3)).toEqual(["word1", "word2"]);
		// Must never split UTF-16 surrogate pairs (e.g. emoji) when truncating with ellipsis
		const emojiWrapped = wrapSvgText(`${"a".repeat(30)}🐇z`, 32, 1);
		expect(emojiWrapped.length).toBe(1);
		expect(emojiWrapped[0]?.endsWith("…")).toBe(true);
		expect(/[\uD800-\uDFFF]/.test(emojiWrapped[0] ?? "")).toBe(false);
	});

	test("serializeJsonLd escapes HTML-sensitive characters and Unicode line separators", () => {
		const serialized = serializeJsonLd({
			name: "</script><img src=x>&\u2028\u2029",
		});
		expect(serialized).not.toContain("<");
		expect(serialized).not.toContain(">");
		expect(serialized).not.toContain("&");
		expect(serialized).toContain("\\u003c/script\\u003e");
		expect(serialized).toContain("\\u0026");
		expect(serialized).toContain("\\u2028");
		expect(serialized).toContain("\\u2029");
	});

	test("buildOgImagePath, renderSeoHeadTags, and renderOgSvgCard build safe metadata and SVG cards", () => {
		expect(buildOgImagePath({ title: "" })).toBe("/og.svg");
		// Exact 84-char title must not be truncated; whitespace-only optional fields are omitted
		const exact84 = "B".repeat(84);
		const exactOgPath = buildOgImagePath({
			title: exact84,
			subtitle: "   ",
			badge: "   ",
			pathLabel: "   ",
		});
		const exactParsed = new URL(`https://kyosuke.dev${exactOgPath}`);
		expect(exactParsed.searchParams.get("title")).toBe(exact84);
		expect(exactParsed.searchParams.has("subtitle")).toBe(false);
		expect(exactParsed.searchParams.has("badge")).toBe(false);
		expect(exactParsed.searchParams.has("path")).toBe(false);

		const ogPath = buildOgImagePath({
			title: `  ${"A".repeat(100)}  `,
			subtitle: "Line 1\nLine 2",
			badge: "PLAYBOOK",
			pathLabel: "/docs/ja/workflow",
		});
		expect(ogPath.startsWith("/og.svg?")).toBe(true);
		const parsed = new URL(`https://kyosuke.dev${ogPath}`);
		expect(Array.from(parsed.searchParams.get("title") ?? "").length).toBe(84);
		expect(parsed.searchParams.get("title")?.endsWith("…")).toBe(true);
		expect(parsed.searchParams.get("subtitle")).toBe("Line 1 Line 2");
		expect(parsed.searchParams.get("badge")).toBe("PLAYBOOK");
		expect(parsed.searchParams.get("path")).toBe("/docs/ja/workflow");

		const jaTags = renderSeoHeadTags({
			title: "Test <Title>",
			description: "Test & Description",
			lang: "ja",
			siteUrl: "https://staging.kyosuke.dev",
			canonicalPath: "/docs/ja/workflow",
			alternatePaths: {
				ja: "/docs/ja/workflow",
				en: "/docs/en/workflow",
			},
			ogType: "article",
			robots: "index, follow",
			jsonLd: { "@type": "TechArticle", headline: "</script>" },
		});
		expect(jaTags).toContain('<meta name="robots" content="index, follow" />');
		expect(jaTags).toContain(
			'<link rel="canonical" href="https://staging.kyosuke.dev/docs/ja/workflow" />',
		);
		expect(jaTags).toContain(
			'<link rel="alternate" hreflang="ja" href="https://staging.kyosuke.dev/docs/ja/workflow" />',
		);
		expect(jaTags).toContain(
			'<link rel="alternate" hreflang="en" href="https://staging.kyosuke.dev/docs/en/workflow" />',
		);
		expect(jaTags).toContain(
			'<link rel="alternate" hreflang="x-default" href="https://staging.kyosuke.dev/docs/ja/workflow" />',
		);
		expect(jaTags).toContain('<meta property="og:type" content="article" />');
		expect(jaTags).toContain('<meta property="og:locale" content="ja_JP" />');
		expect(jaTags).toContain(
			'<meta property="og:locale:alternate" content="en_US" />',
		);
		expect(jaTags).toContain(
			'<meta property="og:url" content="https://staging.kyosuke.dev/docs/ja/workflow" />',
		);
		expect(jaTags).toContain(
			'<meta property="og:image" content="https://staging.kyosuke.dev/og.svg" />',
		);
		expect(jaTags).toContain('<script type="application/ld+json">');
		expect(jaTags).toContain("\\u003c/script\\u003e");

		// Non-indexable 404 omits canonical & og:url and respects explicit en locale
		const enNoIndex = renderSeoHeadTags({
			title: "404",
			description: "Missing",
			lang: "en",
			siteUrl: "https://kyosuke.dev",
			robots: "noindex, follow",
			ogImagePath: "/og.svg?badge=404",
		});
		expect(enNoIndex).toContain(
			'<meta name="robots" content="noindex, follow" />',
		);
		expect(enNoIndex).not.toContain('rel="canonical"');
		expect(enNoIndex).not.toContain('property="og:url"');
		expect(enNoIndex).toContain(
			'<meta property="og:locale" content="en_US" />',
		);
		expect(enNoIndex).toContain(
			'<meta property="og:locale:alternate" content="ja_JP" />',
		);

		// XML control chars stripped; long badge dynamically widens pill and shifts $ open
		const svg = renderOgSvgCard({
			title: "<script>alert(1)</script>\u0000\u0007",
			subtitle: "Safe & sound",
			badge: "LONG-BADGE-LABEL-28CHARS!!",
			pathLabel: "/test",
			domain: "kyosuke.dev",
		});
		expect(svg).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(svg).toContain('width="1200" height="630"');
		expect(svg).not.toContain("<script>");
		expect(svg).not.toContain("\u0000");
		expect(svg).not.toContain("\u0007");
		expect(svg).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
		expect(svg).toContain("Safe &amp; sound");
		expect(svg).toContain('clip-path="url(#og-badge-clip)"');
		expect(svg).toContain('clip-path="url(#og-card-clip)"');

		// Whitespace-only query values fall back cleanly to defaults
		const fallbackSvg = renderOgSvgCard({
			title: "   ",
			subtitle: "   ",
			badge: "   ",
			pathLabel: "   ",
		});
		expect(fallbackSvg).toContain("kyosuke.dev");
		expect(fallbackSvg).toContain("NORMAL");
		expect(fallbackSvg).toContain("$ open /");
	});

	test("route-suggest normalizes paths, guards long URLs, and suggests closest typos", () => {
		expect(normalizePathForMatch("  /Products///Usagi/?lang=en#top ")).toBe(
			"/products/usagi",
		);
		expect(normalizePathForMatch("///")).toBe("/");
		expect(normalizePathForMatch("")).toBe("/");

		expect(computeLevenshteinDistance("abc", "abc")).toBe(0);
		expect(computeLevenshteinDistance("", "abc")).toBe(3);
		expect(computeLevenshteinDistance("abc", "")).toBe(3);
		expect(computeLevenshteinDistance("kitten", "sitting")).toBe(3);

		expect(computePathSimilarity("/products/usagi", "/products/usagi")).toBe(
			100,
		);
		expect(
			computePathSimilarity("/prodcuts/usagi", "/products/usagi"),
		).toBeGreaterThanOrEqual(85);
		expect(computePathSimilarity("/zzzzzzzz", "/about")).toBeLessThan(40);

		const candidates = [
			{ path: "/", label: "Home", category: "page" },
			{ path: "/about", label: "About", category: "page" },
			{ path: "/products/usagi", label: "usagi", category: "product" },
			{ path: "/docs/ja/workflow", label: "Workflow", category: "playbook" },
		];
		expect(suggestClosestRoute("/", candidates)).toBeNull();
		// Extremely long unknown URLs exit immediately without heavy Levenshtein work
		expect(suggestClosestRoute(`/${"a".repeat(5000)}`, candidates)).toBeNull();
		expect(suggestClosestRoute(`/${"a".repeat(161)}`, candidates)).toBeNull();
		// Exact threshold boundary and first-wins tie break
		const exactScore = computePathSimilarity("/ab", "/about");
		expect(
			suggestClosestRoute("/ab", candidates, exactScore)?.candidate.path,
		).toBe("/about");
		expect(
			suggestClosestRoute(
				"/foo",
				[
					{ path: "/foa", label: "First", category: "page" },
					{ path: "/fob", label: "Second", category: "page" },
				],
				50,
			)?.candidate.label,
		).toBe("First");

		const typo = suggestClosestRoute("/prodcuts/usagi", candidates);
		expect(typo?.candidate.path).toBe("/products/usagi");
		expect(typo?.similarity).toBeGreaterThanOrEqual(85);
		expect(
			suggestClosestRoute("/totally-unrelated-xyz", candidates),
		).toBeNull();
		expect(suggestClosestRoute("/abotu", candidates)?.candidate.path).toBe(
			"/about",
		);
	});

	test("discovery generators produce valid robots.txt, sitemap.xml with alternates, and llms.txt", () => {
		const robots = renderRobotsTxt("https://staging.kyosuke.dev");
		expect(robots).toContain("User-agent: *");
		expect(robots).toContain("Allow: /");
		expect(robots).toContain("Disallow: /api/");
		expect(robots).toContain(
			"Sitemap: https://staging.kyosuke.dev/sitemap.xml",
		);
		expect(robots).toContain("https://staging.kyosuke.dev/llms.txt");

		const sitemap = renderSitemapXml("https://kyosuke.dev", [
			{
				path: "/",
				changefreq: "weekly",
				priority: "1.0",
				alternates: { ja: "/", en: "/?lang=en" },
			},
			{
				path: "/custom",
				changefreq: "monthly",
				priority: "0.5",
			},
		]);
		expect(sitemap).toContain('<?xml version="1.0" encoding="UTF-8"?>');
		expect(sitemap).toContain("<loc>https://kyosuke.dev/</loc>");
		expect(sitemap).toContain(
			'hreflang="en" href="https://kyosuke.dev/?lang=en"',
		);
		expect(sitemap).toContain(
			'hreflang="x-default" href="https://kyosuke.dev/"',
		);
		expect(sitemap).toContain("<loc>https://kyosuke.dev/custom</loc>");

		const llms = renderLlmsTxt({
			siteUrl: "https://kyosuke.dev",
			mcpUrl: "https://mcp.kyosuke.dev",
			domain: "kyosuke.dev",
			name: "kyosuke",
			handle: "@kkyosuke",
			roleEn: "Delivery Partner",
			headlineEn: "Freeing people.",
			leadEn: "Systems and AI.",
			contactEmail: "contact@kyosuke.dev",
			offerings: [{ titleEn: "Advisory", summaryEn: "IT Advisory" }],
			products: [
				{
					name: "usagi",
					slug: "usagi",
					groupLabelEn: "Personal",
					taglineEn: "Worktree launcher",
				},
			],
			guidelines: [
				{
					topic: "workflow",
					category: "playbook",
					titleEn: "Workflow",
					descriptionEn: "End-to-end playbook",
				},
			],
			setupGuides: [
				{
					topic: "neovim",
					title: "Neovim",
					descriptionEn: "Neovim setup",
				},
			],
		});
		expect(llms).toContain("# kyosuke.dev — kyosuke (@kkyosuke)");
		expect(llms).toContain("[usagi](https://kyosuke.dev/products/usagi)");
		expect(llms).toContain("[Workflow](https://kyosuke.dev/docs/en/workflow)");
		expect(llms).toContain("[Neovim](https://kyosuke.dev/docs/setup/neovim)");
		expect(llms).toContain("## Legal & Policies");
		expect(llms).toContain("https://kyosuke.dev/terms");
		expect(llms).toContain("https://kyosuke.dev/privacy");
		expect(llms).toContain("https://kyosuke.dev/.well-known/security.txt");
		expect(llms).not.toContain("Operator / Trade Name:");
		expect(llms).toContain("https://mcp.kyosuke.dev/mcp");
		expect(llms).toContain(
			"curl -fsSL https://mcp.kyosuke.dev/install.sh | sh",
		);

		const llmsWithBrand = renderLlmsTxt({
			siteUrl: "https://kyosuke.dev",
			mcpUrl: "https://mcp.kyosuke.dev",
			domain: "kyosuke.dev",
			name: "kyosuke",
			tradeName: PERSONAL_BRAND_NAME,
			handle: "@kkyosuke",
			roleEn: "Delivery Partner",
			headlineEn: "Freeing people.",
			leadEn: "Systems and AI.",
			contactEmail: "contact@kyosuke.dev",
			offerings: [],
			products: [],
			guidelines: [],
			setupGuides: [],
		});
		expect(llmsWithBrand).toContain(
			`- Operator / Trade Name: ${PERSONAL_BRAND_NAME}`,
		);

		const defaultSecurityTxt = renderSecurityTxt(
			"https://kyosuke.dev",
			"contact@kyosuke.dev",
		);
		expect(defaultSecurityTxt).toContain(
			"# KYOSUKE FACTORY Security Policy (RFC 9116)",
		);
		expect(defaultSecurityTxt).toContain("Contact: mailto:contact@kyosuke.dev");
		expect(defaultSecurityTxt).toContain(
			"Contact: https://kyosuke.dev/about#contact",
		);
		expect(defaultSecurityTxt).toContain(`Expires: ${SECURITY_TXT_EXPIRES}`);
		expect(defaultSecurityTxt).toContain("Preferred-Languages: ja, en");
		expect(defaultSecurityTxt).toContain(
			"Canonical: https://kyosuke.dev/.well-known/security.txt",
		);
		expect(defaultSecurityTxt).toContain(
			"Policy: https://kyosuke.dev/security",
		);

		const customSecurityTxt = renderSecurityTxt(
			"https://preview.kyosuke.dev/",
			"sec@example.test",
			"2028-01-01T00:00:00.000Z",
		);
		expect(customSecurityTxt).toContain("Contact: mailto:sec@example.test");
		expect(customSecurityTxt).toContain(
			"Canonical: https://preview.kyosuke.dev/.well-known/security.txt",
		);
		expect(customSecurityTxt).toContain("Expires: 2028-01-01T00:00:00.000Z");
	});

	test("KYOSUKE FACTORY legal SSoT and optional service-specific addenda rendering stay consistent", () => {
		expect(PERSONAL_BRAND_NAME).toBe("KYOSUKE FACTORY");
		expect(LEGAL_OPERATOR.tradeName).toBe(PERSONAL_BRAND_NAME);
		expect(LEGAL_OPERATOR.representative).toBe(
			`${PROFILE.name} (${PROFILE.handle})`,
		);
		expect(LEGAL_OPERATOR.accelhackName).toEqual(PROFILE.affiliation);
		expect(LEGAL_OPERATOR.contactEmail).toBe(CONTACT_EMAIL);
		expect(SERVICE_ADDENDA).toEqual([]);

		// Empty addenda renders nothing so pages stay concise until needed
		expect(renderLegalDocumentPage(TERMS_DOC)).not.toContain(
			'id="service-addenda"',
		);
		expect(renderLegalDocumentPage(PRIVACY_DOC)).not.toContain(
			'id="service-addenda"',
		);

		const syntheticAddenda = [
			{
				serviceId: "taka",
				serviceName: { ja: "TAKA（鷹）", en: "TAKA" },
				appliesTo: ["terms"] as const,
				summary: {
					ja: "TAKA の補足規約 <script>x</script>",
					en: "Supplemental terms for TAKA",
				},
				effectiveDate: "2026-12-28",
				href: "/about?service=taka#contact",
			},
			{
				serviceId: "external-app",
				serviceName: { ja: "外部アプリ", en: "External App" },
				appliesTo: ["terms"] as const,
				summary: { ja: "外部特約リンク", en: "External addendum link" },
				effectiveDate: "2026-12-28",
				href: "https://example.kyosuke.dev/terms",
			},
			{
				serviceId: "unsafe-js",
				serviceName: { ja: "不正スキーム", en: "Unsafe JS" },
				appliesTo: ["terms"] as const,
				summary: { ja: "JS スキーム検証", en: "JS URL check" },
				effectiveDate: "2026-12-28",
				href: "javascript:alert(1)",
			},
			{
				serviceId: "unsafe-proto-rel",
				serviceName: { ja: "プロトコル相対", en: "Proto Relative" },
				appliesTo: ["terms"] as const,
				summary: { ja: "スラッシュ相対検証", en: "Slash relative check" },
				effectiveDate: "2026-12-28",
				href: "//evil.com",
			},
			{
				serviceId: "unsafe-backslash",
				serviceName: { ja: "バックスラッシュ相対", en: "Backslash Relative" },
				appliesTo: ["terms"] as const,
				summary: { ja: "バックスラッシュ検証", en: "Backslash check" },
				effectiveDate: "2026-12-28",
				href: "/\\evil.com",
			},
			{
				serviceId: "unsafe-http",
				serviceName: { ja: "非HTTPS", en: "Plain HTTP" },
				appliesTo: ["terms"] as const,
				summary: { ja: "HTTP 拒否検証", en: "HTTP rejection check" },
				effectiveDate: "2026-12-28",
				href: "http://example.com",
			},
			{
				serviceId: "unsafe-empty-host",
				serviceName: { ja: "ホスト欠落HTTPS", en: "Empty Host HTTPS" },
				appliesTo: ["terms"] as const,
				summary: { ja: "空ホスト検証", en: "Empty host check" },
				effectiveDate: "2026-12-28",
				href: "https://",
			},
			{
				serviceId: "arcade",
				serviceName: { ja: "gutara arcade", en: "gutara arcade" },
				appliesTo: ["privacy"] as const,
				summary: {
					ja: "ローカルスコア保存に関する補足",
					en: "Local score storage note",
				},
				effectiveDate: "2026-12-28",
			},
		];
		expect(
			getServiceAddendaFor("terms", syntheticAddenda).map((a) => a.serviceId),
		).toEqual([
			"taka",
			"external-app",
			"unsafe-js",
			"unsafe-proto-rel",
			"unsafe-backslash",
			"unsafe-http",
			"unsafe-empty-host",
		]);
		expect(
			getServiceAddendaFor("privacy", syntheticAddenda).map((a) => a.serviceId),
		).toEqual(["arcade"]);

		const populatedTermsHtml = renderLegalDocumentPage(
			TERMS_DOC,
			"en",
			undefined,
			syntheticAddenda,
		);
		expect(populatedTermsHtml).toContain('id="service-addenda"');
		expect(populatedTermsHtml).toContain('data-addendum-service="taka"');
		expect(populatedTermsHtml).toContain('href="/about?service=taka#contact"');
		expect(populatedTermsHtml).toContain(
			'href="https://example.kyosuke.dev/terms" target="_blank" rel="noopener noreferrer"',
		);
		expect(populatedTermsHtml).toContain("Details ↗");
		expect(populatedTermsHtml).not.toContain('href="javascript:alert(1)"');
		expect(populatedTermsHtml).not.toContain('href="//evil.com"');
		expect(populatedTermsHtml).not.toContain('href="/\\evil.com"');
		expect(populatedTermsHtml).not.toContain('href="http://example.com"');
		expect(populatedTermsHtml).not.toContain('href="https://"');
		expect(populatedTermsHtml).not.toContain("<script>x</script>");
		expect(populatedTermsHtml).toContain("&lt;script&gt;x&lt;/script&gt;");

		const populatedPrivacyHtml = renderLegalDocumentPage(
			PRIVACY_DOC,
			"ja",
			undefined,
			syntheticAddenda,
		);
		expect(populatedPrivacyHtml).toContain('id="service-addenda"');
		expect(populatedPrivacyHtml).toContain('data-addendum-service="arcade"');
		expect(populatedPrivacyHtml).not.toContain("詳細 →");

		// Live Grep stays focused on products, guidelines, and setup docs without legal clause noise
		const grepEntries = buildVimGrepEntries();
		expect(
			grepEntries.some((entry) =>
				/^\/(?:legal|terms|privacy|security)(?:$|#|\/|\?)/.test(entry.href),
			),
		).toBe(false);
	});

	test("NOT_FOUND_JS is content-hashed valid JS and playful 404/500 views escape unsafe input", () => {
		expect(NOT_FOUND_JS_VERSION).toBe(hashContent(NOT_FOUND_JS));
		expect(NOT_FOUND_JS_HREF).toBe(`/not-found.js?v=${NOT_FOUND_JS_VERSION}`);
		expect(() => new Function(NOT_FOUND_JS)).not.toThrow();

		const notFoundHtml = renderNotFoundPage(
			`/${"x".repeat(90)}<script>alert(1)</script>`,
			"ja",
		);
		expect(notFoundHtml).toContain(
			`<script defer src="${NOT_FOUND_JS_HREF}"></script>`,
		);
		expect(notFoundHtml).not.toContain("<script>alert(1)</script>");
		expect(notFoundHtml).toContain("noindex, follow");
		expect(notFoundHtml).not.toContain('rel="canonical"');
		expect(notFoundHtml).not.toContain('aria-current="page"');

		const errorJa = renderServerErrorPage("ja");
		expect(errorJa).toContain("500 サーバーエラー");
		expect(errorJa).toContain('content="noindex, nofollow"');
		const errorEn = renderServerErrorPage("en");
		expect(errorEn).toContain("500 Internal Server Error");
	});

	test("404 shell sends game commands and buttons to the shared arcade and blocks external redirects", () => {
		const form = new EventTarget();
		const input = { value: "" };
		const log: string[] = [];
		const output = {
			appendChild: (line: { textContent: string }) =>
				log.push(line.textContent),
		};
		const elements = new Map<string, object>([
			["nf-shell-form", form],
			["nf-shell-input", input],
			["nf-shell-output", output],
		]);
		const buttons = ["arcade", "play"].map((cmd) =>
			Object.assign(new EventTarget(), {
				getAttribute: (name: string) => (name === "data-nf-cmd" ? cmd : null),
			}),
		);
		const mockLocation = { href: "/prodcuts/usagi" };
		const mockDocument = Object.assign(new EventTarget(), {
			documentElement: { getAttribute: () => "ja" },
			getElementById: (id: string) => elements.get(id) ?? null,
			querySelectorAll: (sel: string) =>
				sel === "[data-nf-cmd]" ? buttons : [],
			createElement: () => ({ textContent: "", className: "" }),
		});
		let launches = 0;
		mockDocument.addEventListener("kyosuke:open-arcade", () => launches++);
		new Function("document", "window", NOT_FOUND_JS)(mockDocument, {
			location: mockLocation,
		});

		const run = (cmd: string) => {
			input.value = cmd;
			form.dispatchEvent(new Event("submit"));
			expect(input.value).toBe("");
		};

		run("ls");
		run(":q!");
		run("sudo rm -rf /");
		expect(launches).toBe(0);

		for (const cmd of ["play", "arcade", "game", ":arcade"]) {
			const before = launches;
			run(cmd);
			expect(launches).toBe(before + 1);
		}
		for (const button of buttons) {
			const before = launches;
			button.dispatchEvent(new Event("click"));
			expect(launches).toBe(before + 1);
		}

		// Open-redirect attempt must be rejected
		run("open //evil.example");
		expect(mockLocation.href).toBe("/prodcuts/usagi");

		// Valid internal path navigates cleanly
		run("open /products/usagi");
		expect(mockLocation.href).toBe("/products/usagi");

		const logText = log.join("\n");
		expect(logText).toContain("/products");
		expect(logText).toContain("E37");
		expect(logText).toContain("Cloudflare Workers");
		expect(logText).toContain("invalid internal path");
	});
});
