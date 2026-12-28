import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { joinUrlPath } from "../../../shared/url";
import { LEGAL_PATH } from "../config/constants";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import { GUIDELINE_CATALOG } from "../data/docs";
import {
	getProductsByGroup,
	PRODUCT_GROUPS,
	type ProductEntry,
} from "../data/products";
import { PROFILE } from "../data/profile";
import { WORK_DATA } from "../data/work";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "../lib/html";
import { HERO_SPOTLIGHT_JS_HREF } from "./assets";
import {
	renderBilingual,
	renderBilingualLines,
	renderGuidelineCards,
	renderTagRow,
} from "./components";
import {
	renderHeroSpotlightScript,
	renderHeroWordmark,
} from "./hero-spotlight";
import { renderLayout } from "./layout";
import {
	buildBilingualAlternates,
	buildPersonJsonLd,
	buildWebSiteJsonLd,
} from "./seo-schemas";

interface BufferLineSpec {
	html: string;
	yank?: string;
}

function renderNumberedLines(
	lines: readonly (string | BufferLineSpec)[],
): string {
	return lines
		.map((entry, idx) => {
			const html = typeof entry === "string" ? entry : entry.html;
			const yankAttr =
				typeof entry !== "string" && entry.yank
					? ` data-yank="${escapeHtml(entry.yank)}"`
					: "";
			return `<div class="buffer-line"${yankAttr}><span class="ln">${String(idx + 1).padStart(2, "0")}</span><span>${html}</span></div>`;
		})
		.join("\n");
}

function renderProfileTomlBuffer(): string {
	return renderNumberedLines([
		{ html: '<span class="syn-sec">[identity]</span>', yank: "[identity]" },
		{
			html: `<span class="syn-key">handle</span>       = <span class="syn-str">"${escapeHtml(PROFILE.handle)}"</span>`,
			yank: `handle = "${PROFILE.handle}"`,
		},
		{
			html: `<span class="syn-key">trade_name</span>   = <span class="syn-str">"${escapeHtml(PROFILE.tradeName)}"</span>`,
			yank: `trade_name = "${PROFILE.tradeName}"`,
		},
		{
			html: `<span class="syn-key">role</span>         = <span class="syn-str">"${escapeHtml(PROFILE.role.en)}"</span>`,
			yank: `role = "${PROFILE.role.en}"`,
		},
		{
			html: `<span class="syn-key">company</span>      = <a class="syn-link" href="${escapeHtml(PROFILE.links.accelhack)}"${EXTERNAL_LINK_ATTRS}>"${renderBilingual(PROFILE.affiliation)}"</a>`,
			yank: `company = "${PROFILE.affiliation.en}"`,
		},
		{
			html: `<span class="syn-key">location</span>     = <span class="syn-str">"${renderBilingual(PROFILE.location)}"</span>`,
			yank: `location = "${PROFILE.location.en}"`,
		},
		{
			html: `<span class="syn-key">availability</span> = <span class="syn-val">"${escapeHtml(PROFILE.availability.code)}"</span>`,
			yank: `availability = "${PROFILE.availability.code}"`,
		},
		"",
		{ html: '<span class="syn-sec">[mission]</span>', yank: "[mission]" },
		{
			html: '<span class="syn-key">provide</span>      = [<span class="syn-val">"Ease"</span>, <span class="syn-val">"Freedom"</span>, <span class="syn-val">"Dreams"</span>]',
			yank: 'provide = ["Ease", "Freedom", "Dreams"]',
		},
		{
			html: '<span class="syn-key">style</span>        = <span class="syn-str">"Optimal Framing → Delivery"</span>',
			yank: 'style = "Optimal Framing → Delivery"',
		},
		{
			html: '<span class="syn-key">work</span>         = [<span class="syn-val">"Dev"</span>, <span class="syn-val">"IT Advisory"</span>, <span class="syn-val">"AI Workshops"</span>]',
			yank: 'work = ["Dev", "IT Advisory", "AI Workshops"]',
		},
	]);
}

function renderLinksJsonBuffer(env: ResolvedWebEnv): string {
	const productsUrl = joinUrlPath(env.SITE_URL, "/products");
	const workUrl = joinUrlPath(env.SITE_URL, "/work");
	const docsUrl = joinUrlPath(env.SITE_URL, "/docs");
	const legalUrl = joinUrlPath(env.SITE_URL, LEGAL_PATH);

	return renderNumberedLines([
		"{",
		{
			html: `  <span class="syn-key">"home"</span>:     <a class="syn-link" href="/">"${escapeHtml(env.SITE_URL)}"</a>,`,
			yank: env.SITE_URL,
		},
		{
			html: `  <span class="syn-key">"products"</span>: <a class="syn-link" href="/products">"${escapeHtml(productsUrl)}"</a>,`,
			yank: productsUrl,
		},
		{
			html: `  <span class="syn-key">"work"</span>:     <a class="syn-link" href="/work">"${escapeHtml(workUrl)}"</a>,`,
			yank: workUrl,
		},
		{
			html: `  <span class="syn-key">"docs"</span>:     <a class="syn-link" href="/docs">"${escapeHtml(docsUrl)}"</a>,`,
			yank: docsUrl,
		},
		{
			html: `  <span class="syn-key">"legal"</span>:    <a class="syn-link" href="${LEGAL_PATH}">"${escapeHtml(legalUrl)}"</a>,`,
			yank: legalUrl,
		},
		{
			html: `  <span class="syn-key">"mcp"</span>:      <a class="syn-link" href="${escapeHtml(env.MCP_URL)}"${EXTERNAL_LINK_ATTRS}>"${escapeHtml(env.MCP_URL)}"</a>,`,
			yank: env.MCP_URL,
		},
		{
			html: `  <span class="syn-key">"github"</span>:   <a class="syn-link" href="${escapeHtml(PROFILE.links.github)}"${EXTERNAL_LINK_ATTRS}>"${escapeHtml(PROFILE.links.github)}"</a>,`,
			yank: PROFILE.links.github,
		},
		{
			html: `  <span class="syn-key">"email"</span>:    <a class="syn-link" href="${escapeHtml(PROFILE.links.email)}">"${escapeHtml(PROFILE.contactEmail)}"</a>`,
			yank: PROFILE.contactEmail,
		},
		"}",
	]);
}

function renderHeroShellPanel(): string {
	return `
				<div role="tabpanel" id="buf-panel-shell" aria-labelledby="buf-tab-shell" hidden>
					<div class="hero-shell-wrap">
						<div class="hero-shell-out" id="hero-shell-out" aria-live="polite">
							<div class="shell-line-muted"># kyosuke-sh v3 — try neofetch, fortune, usagi, arcade, or help</div>
						</div>
						<div class="hero-shell-chips">
							<button type="button" class="shell-chip" data-shell-cmd="neofetch">neofetch</button>
							<button type="button" class="shell-chip" data-shell-cmd="fortune">fortune</button>
							<button type="button" class="shell-chip" data-shell-cmd="usagi">usagi 🐇</button>
							<button type="button" class="shell-chip" data-shell-cmd="arcade">arcade 🕹️</button>
						</div>
						<form class="hero-shell-form" id="hero-shell-form" autocomplete="off">
							<label for="hero-shell-input" class="hero-shell-prompt" aria-label="Shell command prompt">~$</label>
							<input
								id="hero-shell-input"
								class="hero-shell-input"
								type="text"
								spellcheck="false"
								placeholder="help, neofetch, arcade, usagi, cs..."
							/>
						</form>
					</div>
				</div>`;
}

function renderHeroBuffers(env: ResolvedWebEnv): string {
	const profileTomlHtml = renderProfileTomlBuffer();
	const linksJsonHtml = renderLinksJsonBuffer(env);

	return `
		<aside class="term-window" aria-label="Profile buffer" tabindex="0" data-tabs data-interactive-buffer>
			<div class="term-bar">
				<div class="term-tabs" role="tablist" aria-label="Terminal buffers">
					<button type="button" class="term-tab" role="tab" id="buf-tab-profile" aria-controls="buf-panel-profile" aria-selected="true" data-buffer-cmd="cat profile.toml">profile.toml</button>
					<button type="button" class="term-tab" role="tab" id="buf-tab-links" aria-controls="buf-panel-links" aria-selected="false" data-buffer-cmd="cat links.json">links.json</button>
					<button type="button" class="term-tab" role="tab" id="buf-tab-shell" aria-controls="buf-panel-shell" aria-selected="false" data-buffer-cmd="kyosuke-sh">shell</button>
				</div>
				<span class="term-badge">● open_for_work</span>
			</div>

			<div class="buffer-body">
				<div role="tabpanel" id="buf-panel-profile" aria-labelledby="buf-tab-profile" class="buffer-animate">
					${profileTomlHtml}
				</div>
				<div role="tabpanel" id="buf-panel-links" aria-labelledby="buf-tab-links" hidden>
					${linksJsonHtml}
				</div>
				${renderHeroShellPanel()}
			</div>

			<div class="term-footer-bar">
				<span id="term-cursor-pos">utf-8 · unix</span>
				<span>${escapeHtml(PROFILE.domain)}</span>
			</div>
		</aside>`;
}

function renderProductPreviewCard(product: ProductEntry): string {
	return `
		<a class="product-card" href="/products/${escapeHtml(product.slug)}">
			<div class="product-card-top">
				<span class="product-category">${renderBilingual(product.categoryLabel)}</span>
				<span class="product-status">${renderBilingual(product.status)}</span>
			</div>
			<h4 class="product-card-title" style="view-transition-name: product-${escapeHtml(product.slug)}">${escapeHtml(product.name)}</h4>
			<p class="product-card-desc">${renderBilingual(product.tagline)}</p>
			<div class="product-card-footer">
				${renderTagRow(product.stack.slice(0, 3))}
				<span class="product-card-cta">
					<span data-i18n="ja">詳細 →</span>
					<span data-i18n="en">Details →</span>
				</span>
			</div>
		</a>`;
}

function renderProductsPreview(): string {
	const groupsHtml = PRODUCT_GROUPS.map((group) => {
		const groupProducts = getProductsByGroup(group.id);
		const cardsHtml = groupProducts.map(renderProductPreviewCard).join("\n");
		return `
			<div class="product-group" data-product-group="${escapeHtml(group.id)}">
				<div class="product-group-header">
					<h3 class="product-group-title">${renderBilingual(group.label)}</h3>
					<span class="product-group-count">${groupProducts.length}</span>
				</div>
				<div class="products-grid">
					${cardsHtml}
				</div>
			</div>`;
	}).join("\n");

	return `
		<section class="section reveal" id="products" data-blame="kkyosuke · Terminal Craft · 6 products">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> ls ./products</p>
						<h2 class="section-title">
							<span data-i18n="ja">サービス・制作物</span>
							<span data-i18n="en">Services &amp; Products</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">自社（株式会社AccelHack）で手がけるプロダクトと、個人開発の Rust 製ツール・インディーゲームを紹介しています。</span>
							<span data-i18n="en">In-house products built at AccelHack Inc. alongside personal Rust developer tools and indie games.</span>
						</p>
					</div>
					<a href="/products" class="btn btn-secondary">
						<span data-i18n="ja">一覧・OSS を見る →</span>
						<span data-i18n="en">All Products &amp; OSS →</span>
					</a>
				</div>

				<div class="product-groups">
					${groupsHtml}
				</div>
			</div>
		</section>`;
}

function renderWorkPreview(): string {
	const offeringsHtml = WORK_DATA.offerings
		.map(
			(item) => `
			<article class="pillar-card work-preview-card">
				<div class="pillar-num">${escapeHtml(item.num)}</div>
				<h3 class="pillar-title">${renderBilingual(item.title)}</h3>
				<p class="pillar-desc">${renderBilingual(item.summary)}</p>
				${renderTagRow(item.tags.slice(0, 3), "work-preview-tags")}
			</article>`,
		)
		.join("\n");

	return `
		<section class="section reveal" id="work" data-blame="kkyosuke · Delivery Partner · open_for_work">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="open-badge">
							<span class="open-dot" aria-hidden="true"></span>
							${renderBilingual(PROFILE.availability.badge)}
						</p>
						<h2 class="section-title">${renderBilingual(WORK_DATA.headline)}</h2>
						<p class="section-desc">${renderBilingual(WORK_DATA.lead)}</p>
					</div>
					<a href="/work" class="btn btn-primary">
						<span data-i18n="ja">お仕事の相談・詳細へ →</span>
						<span data-i18n="en">Work With Me →</span>
					</a>
				</div>

				<div class="pillars-grid">
					${offeringsHtml}
				</div>
			</div>
		</section>`;
}

function renderDocsPreview(lang: SupportedLang): string {
	const guidelinesHtml = renderGuidelineCards(GUIDELINE_CATALOG, lang, "h3");
	const playbookCount = GUIDELINE_CATALOG.filter(
		(doc) => doc.category === "playbook",
	).length;
	const rulesCount = GUIDELINE_CATALOG.length - playbookCount;

	return `
		<section class="section reveal" id="docs" data-blame="kkyosuke · Jiku SSoT synced with ${escapeHtml(PROFILE.mcpDomain)}">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./docs/playbook ./docs/guidelines</p>
						<h2 class="section-title">
							<span data-i18n="ja">開発プレイブック・ガイドライン</span>
							<span data-i18n="en">Engineering Playbook &amp; Guidelines</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">デリバリーの品質を支える土台として、実プロダクトから抽出した開発の進め方・標準ディレクトリ構成・品質保証と開発規約を公開しています。すべて Remote Dev MCP（${escapeHtml(PROFILE.mcpDomain)}）経由で任意の AI へ自動適用できます。</span>
							<span data-i18n="en">Production-tested development playbook, standard directory blueprints, QA/CI rules, and conventions practiced as the craft foundation behind every delivery — synced live to any AI client via Remote Dev MCP (${escapeHtml(PROFILE.mcpDomain)}).</span>
						</p>
					</div>
					<a href="/docs" class="btn btn-secondary">
						<span data-i18n="ja">ドキュメント・MCP 連携 →</span>
						<span data-i18n="en">Handbook &amp; MCP Sync →</span>
					</a>
				</div>

				<div class="filter-bar docs-filter-bar" role="group" aria-label="Filter docs by category" data-doc-filter-group>
					<button type="button" class="filter-btn" data-doc-filter="all" aria-pressed="true">
						<span data-i18n="ja">すべて (${GUIDELINE_CATALOG.length})</span>
						<span data-i18n="en">All (${GUIDELINE_CATALOG.length})</span>
					</button>
					<button type="button" class="filter-btn" data-doc-filter="playbook" aria-pressed="false">
						<span data-i18n="ja">Playbook (${playbookCount})</span>
						<span data-i18n="en">Playbook (${playbookCount})</span>
					</button>
					<button type="button" class="filter-btn" data-doc-filter="rules" aria-pressed="false">
						<span data-i18n="ja">開発規約 (${rulesCount})</span>
						<span data-i18n="en">Guidelines (${rulesCount})</span>
					</button>
				</div>

				<div class="docs-grid" id="home-docs-grid">
					${guidelinesHtml}
				</div>
			</div>
		</section>`;
}

export function renderHomePage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const bodyHtml = `
		<section class="hero hero-has-spotlight" id="hero-section">
			<canvas class="hero-spotlight-bg" id="hero-spotlight-bg" aria-hidden="true"></canvas>
			<div class="container hero-content">
				${renderHeroWordmark()}
				<div class="hero-grid">
					<div class="hero-stagger">
						<h1 class="hero-title">${renderBilingualLines(PROFILE.heroHeadlineLines)}</h1>
						<p class="hero-lead">${renderBilingual(PROFILE.heroLead)}</p>
						<div class="hero-actions">
							<a href="/work" class="btn btn-primary" id="hero-cta-work">
								<span data-i18n="ja">伴走・お仕事を相談する →</span>
								<span data-i18n="en">Work Together →</span>
							</a>
							<a href="/about" class="btn btn-secondary" id="hero-cta-about">
								<span data-i18n="ja">私について・スタンス</span>
								<span data-i18n="en">About &amp; Philosophy</span>
							</a>
							<a href="/products" class="btn btn-ghost" id="hero-cta-products">
								<span data-i18n="ja">制作物を見る →</span>
								<span data-i18n="en">Products →</span>
							</a>
						</div>
					</div>

					${renderHeroBuffers(env)}
				</div>
			</div>
		</section>

		${renderProductsPreview()}
		${renderWorkPreview()}
		${renderDocsPreview(lang)}
	`;

	const alternatePaths = buildBilingualAlternates("/");
	return renderLayout({
		title:
			lang === "en"
				? "kyosuke — Freeing People Through Systems & AI · Delivery Partner"
				: "kyosuke — システムと AI でヒトを楽に、もっと自由に · 伴走開発・IT顧問・AI勉強会",
		description: lang === "en" ? PROFILE.heroLead.en : PROFILE.heroLead.ja,
		lang,
		activeNav: "home",
		modeLabel: "NORMAL",
		bufferName: PROFILE.domain,
		siteUrl: env.SITE_URL,
		canonicalPath: lang === "en" ? alternatePaths.en : alternatePaths.ja,
		alternatePaths,
		ogType: "website",
		jsonLd: [buildPersonJsonLd(env.SITE_URL), buildWebSiteJsonLd(env.SITE_URL)],
		mcpUrl: env.MCP_URL,
		bodyHtml,
		extraScripts: renderHeroSpotlightScript(HERO_SPOTLIGHT_JS_HREF),
	});
}
