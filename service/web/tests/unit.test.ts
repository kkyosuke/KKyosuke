import {
	CONTACT_EMAIL,
	CONTACT_EMAIL_HREF,
	DEFAULT_MCP_URL,
	DEFAULT_SITE_URL,
} from "../src/config/constants";
import { resolveWebEnv } from "../src/config/env";
import {
	findGuidelineDoc,
	findSetupDoc,
	GUIDELINE_CATALOG,
	loadGuidelineHtml,
	loadSetupHtml,
	SETUP_CATALOG,
} from "../src/data/docs";
import {
	findProductBySlug,
	getProductsByGroup,
	LEGACY_PRODUCT_SLUGS,
	PRODUCT_GROUPS,
	PRODUCTS,
} from "../src/data/products";
import { PROFILE } from "../src/data/profile";
import {
	EXTERNAL_LINK_ATTRS,
	escapeHtml,
	renderExternalAttrs,
} from "../src/lib/html";
import {
	FAVICON_DATA_URI,
	FAVICON_SVG,
	hashContent,
	JIKU_CSS,
	JIKU_CSS_HREF,
	JIKU_CSS_VERSION,
	JIKU_RUNTIME_HREF,
	JIKU_RUNTIME_JS,
	JIKU_RUNTIME_VERSION,
	STYLES_CSS,
	STYLES_HREF,
	STYLES_VERSION,
} from "../src/views/assets";
import { extractDocumentTocItems } from "../src/views/doc-reader";
import {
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

	test("assets hash deterministically and keep favicon, styles, and Jiku assets in sync", () => {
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
		expect(FAVICON_DATA_URI).toBe(
			`data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`,
		);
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

	test("buildVimPaletteEntries indexes all pages, products, guidelines, setup notes, and external links", () => {
		const entries = buildVimPaletteEntries();
		expect(entries.length).toBe(
			5 + PRODUCTS.length + GUIDELINE_CATALOG.length + SETUP_CATALOG.length + 2,
		);
		const workflowEntry = entries.find((entry) => entry.id === "doc-workflow");
		expect(workflowEntry?.badge).toEqual({
			ja: "プレイブック",
			en: "Playbook",
		});
		expect(workflowEntry?.docSlug).toBe("workflow");

		const commitEntry = entries.find((entry) => entry.id === "doc-commit");
		expect(commitEntry?.badge).toEqual({ ja: "開発規約", en: "Guideline" });
		expect(commitEntry?.docSlug).toBe("commit");

		const html = renderVimPaletteHtml();
		expect(html).toContain('id="vim-palette-data"');
		expect(html).toContain('"id":"product-usagi"');
		expect(html).toContain('"id":"setup-neovim"');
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
