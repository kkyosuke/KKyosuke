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
	loadGuidelineMarkdown,
	loadSetupMarkdown,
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
	parseTableCells,
	renderMarkdown,
	sanitizeHref,
	slugifyHeading,
} from "../src/lib/markdown";
import {
	FAVICON_DATA_URI,
	FAVICON_SVG,
	hashContent,
	STYLES_CSS,
	STYLES_HREF,
	STYLES_VERSION,
} from "../src/views/assets";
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

describe("Web unit: markdown renderer", () => {
	test("slugifyHeading normalizes ASCII, Japanese, punctuation, and whitespace", () => {
		expect(slugifyHeading("Pull Request 作成方針 (PR)")).toBe(
			"pull-request-作成方針-pr",
		);
		expect(slugifyHeading("  `SSoT` & DRY / Naming  ")).toBe("ssot-dry-naming");
		expect(slugifyHeading("【バグ報告の場合】")).toBe("バグ報告の場合");
	});

	test("sanitizeHref rewrites relative guideline/playbook links with fragments, preserves safe URLs, and blocks XSS/protocol-relative URLs", () => {
		expect(sanitizeHref("./commit.md", "ja")).toBe("/docs/ja/commit");
		expect(sanitizeHref("../code/review.md", "en")).toBe("/docs/en/review");
		expect(sanitizeHref("../rules/implementation.md", "ja")).toBe(
			"/docs/ja/implementation",
		);
		expect(sanitizeHref("../playbook/workflow.md#step-1", "ja")).toBe(
			"/docs/ja/workflow#step-1",
		);
		expect(sanitizeHref("./documentation.md", "en")).toBe(
			"/docs/en/documentation",
		);

		// Unknown relative files or missing docLang must not pass through
		expect(sanitizeHref("./unknown.md", "ja")).toBe("#");
		expect(sanitizeHref("./commit.md")).toBe("#");

		// Safe external/internal/anchor links
		expect(sanitizeHref("https://kyosuke.dev/docs?a=1&b=2")).toBe(
			"https://kyosuke.dev/docs?a=1&b=2",
		);
		expect(sanitizeHref("http://example.com")).toBe("http://example.com");
		expect(sanitizeHref("/products/usagi")).toBe("/products/usagi");
		expect(sanitizeHref("#section-1")).toBe("#section-1");

		// Dangerous or protocol-relative schemes must be neutralized
		expect(sanitizeHref("//evil.example/phish")).toBe("#");
		expect(sanitizeHref("javascript:alert(1)")).toBe("#");
		expect(sanitizeHref("data:text/html,<script>alert(1)</script>")).toBe("#");
		expect(sanitizeHref("  vbscript:msgbox(1)  ")).toBe("#");
	});

	test("parseTableCells respects inline code pipes, escaped pipes, and trailing backslash parity", () => {
		expect(parseTableCells("| `a | b` | c \\| d | plain |")).toEqual([
			"`a | b`",
			"c | d",
			"plain",
		]);
		expect(parseTableCells("col1 | col2")).toEqual(["col1", "col2"]);
		expect(parseTableCells("| trailing \\|")).toEqual(["trailing |"]);
		expect(parseTableCells("| literal \\\\|")).toEqual(["literal \\\\"]);
		expect(parseTableCells("|")).toEqual([""]);
	});

	test("renderMarkdown renders headings (h1-h6), GFM tables, code blocks, callouts, quotes, nested ol, tasks, rules, and inline syntax", () => {
		const sample = [
			"# Heading One",
			"",
			"##### Heading Five",
			"",
			"## Sub *Italic* and **Bold** with `code *raw*` and **Entry (`index.ts`)**",
			"",
			"Line A with [Commit](./commit.md) and [Site](https://kyosuke.dev?a=1&b=2) and [XSS](javascript:alert(1))",
			"Line B <script>x</script>",
			"",
			"| Col A | Col B | Col C |",
			"| :--- | :---: | ---: |",
			"| `x | y` | val \\| 2 | **bold** |",
			"",
			"---",
			"",
			"***",
			"",
			"```ts",
			"const tag = '<div />';",
			"```",
			"",
			"```",
			"plain block",
			"```",
			"",
			"> [!WARNING]",
			"> Keep secrets out",
			"",
			"> Plain quote line 1",
			"> Plain quote line 2",
			"",
			"- Item 1",
			"  - Nested item",
			"* [x] Completed task",
			"- [ ] Open task",
			"",
			"1. First step",
			"   - Nested bullet under first",
			"2. Second step",
		].join("\r\n");

		const html = renderMarkdown(sample, { docLang: "ja" });

		expect(html).not.toContain("<p></p>");
		expect(html).toContain('<h1 id="heading-one">Heading One</h1>');
		expect(html).toContain('<h5 id="heading-five">Heading Five</h5>');
		expect(html).toContain(
			"<em>Italic</em> and <strong>Bold</strong> with <code>code *raw*</code> and <strong>Entry (<code>index.ts</code>)</strong>",
		);
		expect(html).toContain(
			'<p>Line A with <a href="/docs/ja/commit">Commit</a> and <a href="https://kyosuke.dev?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">Site</a> and <a href="#">XSS</a>)<br />Line B &lt;script&gt;x&lt;/script&gt;</p>',
		);
		expect(html).not.toContain("&amp;amp;");
		expect(html).toContain(
			'<div class="md-table-wrap"><table class="md-table">',
		);
		expect(html).toContain('<th style="text-align:left">Col A</th>');
		expect(html).toContain('<th style="text-align:center">Col B</th>');
		expect(html).toContain('<th style="text-align:right">Col C</th>');
		expect(html).toContain(
			'<td style="text-align:left"><code>x | y</code></td>',
		);
		expect(html).toContain("val | 2");
		expect(html).toContain("<strong>bold</strong>");
		expect(html.match(/<hr \/>/g)?.length).toBe(2);
		expect(html).toContain(
			'<pre class="md-pre" data-lang="ts"><code>const tag = &#39;&lt;div /&gt;&#39;;</code></pre>',
		);
		expect(html).toContain(
			'<pre class="md-pre"><code>plain block</code></pre>',
		);
		expect(html).toContain(
			'<aside class="md-callout"><span class="md-callout-label">WARNING</span><p>Keep secrets out</p></aside>',
		);
		expect(html).toContain(
			"<blockquote><p>Plain quote line 1<br />Plain quote line 2</p></blockquote>",
		);
		expect(html).toContain("<li>Item 1</li>");
		expect(html).toContain('<li class="md-li-nested">Nested item</li>');
		expect(html).toContain(
			'<span class="md-check" aria-hidden="true">✓</span> Completed task',
		);
		expect(html).toContain(
			'<span class="md-check" aria-hidden="true">☐</span> Open task',
		);
		expect(html).toContain(
			"<ol>\n<li>First step\n<ul>\n<li>Nested bullet under first</li>\n</ul></li>\n<li>Second step</li>\n</ol>",
		);
	});

	test("renderMarkdown rejects malformed pipe tables and terminates paragraphs before block elements", () => {
		const nonTables = [
			"plain header",
			"| --- | --- |",
			"",
			"| pipe header | col2 |",
			"not a separator",
			"",
			"|",
			"| --- |",
			"",
			"| col1 | col2 |",
			"|",
			"",
			"| col1 | col2 |",
			"| --- |",
			"",
			"| col1 | col2 |",
			"| abc | def |",
		].join("\n");
		const nonTableHtml = renderMarkdown(nonTables);
		expect(nonTableHtml).not.toContain("<table");

		const tightMarkdown = [
			"Para before heading",
			"# Tight Heading",
			"Para before table",
			"| H1 | H2 |",
			"| --- | --- |",
			"| A | B |",
			"Para before code",
			"```",
			"x = 1",
			"```",
			"Para before quote",
			"> Tight quote",
			"Para before rule",
			"---",
			"Para before ul",
			"- Tight bullet",
			"Para before ol",
			"3. Start at three",
			"Trailing paragraph after ol",
			"```",
			"unclosed fence line",
		].join("\n");

		const html = renderMarkdown(tightMarkdown);
		expect(html).toContain("<p>Para before heading</p>\n<h1");
		expect(html).toContain(
			'<p>Para before table</p>\n<div class="md-table-wrap">',
		);
		expect(html).toContain("<p>Para before code</p>\n<pre");
		expect(html).toContain("<p>Para before quote</p>\n<blockquote>");
		expect(html).toContain("<p>Para before rule</p>\n<hr />");
		expect(html).toContain("<p>Para before ul</p>\n<ul>");
		expect(html).toContain('<p>Para before ol</p>\n<ol start="3">');
		expect(html).toContain(
			'<ol start="3">\n<li>Start at three</li>\n</ol>\n<p>Trailing paragraph after ol</p>',
		);
		expect(html).toContain(
			'<pre class="md-pre"><code>unclosed fence line</code></pre>',
		);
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

	test("assets hash deterministically and keep favicon SVG/data URI in sync", () => {
		expect(hashContent("abc")).toBe(hashContent("abc"));
		expect(hashContent("abc")).not.toBe(hashContent("abd"));
		expect(STYLES_VERSION).toBe(hashContent(STYLES_CSS));
		expect(STYLES_HREF).toBe(`/styles.css?v=${STYLES_VERSION}`);
		expect(FAVICON_DATA_URI).toBe(
			`data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`,
		);
	});

	test("product and doc lookups resolve all registered items, groups, and legacy slugs", () => {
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
			expect(loadGuidelineMarkdown(guideline, "ja").length).toBeGreaterThan(50);
			expect(loadGuidelineMarkdown(guideline, "en").length).toBeGreaterThan(50);
		}
		expect(findGuidelineDoc("unknown-doc")).toBeUndefined();

		expect(SETUP_CATALOG.length).toBe(4);
		for (const setupGuide of SETUP_CATALOG) {
			expect(findSetupDoc(setupGuide.topic)).toBe(setupGuide);
			expect(loadSetupMarkdown(setupGuide).length).toBeGreaterThan(20);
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
});
