import { GUIDELINE_DOCS } from "../../data/docs";
import {
	getProductsByGroup,
	PRODUCT_GROUPS,
	type ProductEntry,
} from "../../data/products";
import { PROFILE, type SupportedLang } from "../../data/profile";
import { WORK_DATA } from "../../data/work";
import { escapeHtml } from "../../lib/markdown";
import {
	renderHeroSpotlightScript,
	renderHeroWordmark,
} from "./hero-spotlight";
import { renderBilingual, renderLayout } from "./layout";

function renderNumberedLines(lines: readonly string[]): string {
	return lines
		.map(
			(content, idx) =>
				`<div class="buffer-line"><span class="ln">${String(idx + 1).padStart(2, "0")}</span><span>${content}</span></div>`,
		)
		.join("\n");
}

function renderHeroBuffers(): string {
	const profileTomlHtml = renderNumberedLines([
		'<span class="syn-sec">[identity]</span>',
		`<span class="syn-key">handle</span>       = <span class="syn-str">"${escapeHtml(PROFILE.handle)}"</span>`,
		`<span class="syn-key">role</span>         = <span class="syn-str">"${escapeHtml(PROFILE.role.en)}"</span>`,
		`<span class="syn-key">company</span>      = <a class="syn-link" href="${escapeHtml(PROFILE.links.accelhack)}" target="_blank" rel="noopener noreferrer">"${renderBilingual(PROFILE.affiliation)}"</a>`,
		`<span class="syn-key">location</span>     = <span class="syn-str">"${renderBilingual(PROFILE.location)}"</span>`,
		`<span class="syn-key">availability</span> = <span class="syn-val">"${escapeHtml(PROFILE.availability.code)}"</span>`,
		"",
		'<span class="syn-sec">[mission]</span>',
		'<span class="syn-key">provide</span>      = [<span class="syn-val">"Ease"</span>, <span class="syn-val">"Freedom"</span>, <span class="syn-val">"Dreams"</span>]',
		'<span class="syn-key">style</span>        = <span class="syn-str">"Optimal Framing → Delivery"</span>',
		'<span class="syn-key">work</span>         = [<span class="syn-val">"Dev"</span>, <span class="syn-val">"IT Advisory"</span>, <span class="syn-val">"AI Workshops"</span>]',
	]);

	const linksJsonHtml = renderNumberedLines([
		"{",
		`  <span class="syn-key">"home"</span>:     <a class="syn-link" href="/">"${escapeHtml(PROFILE.links.home)}"</a>,`,
		'  <span class="syn-key">"products"</span>: <a class="syn-link" href="/products">"https://kyosuke.dev/products"</a>,',
		'  <span class="syn-key">"work"</span>:     <a class="syn-link" href="/work">"https://kyosuke.dev/work"</a>,',
		`  <span class="syn-key">"docs"</span>:     <a class="syn-link" href="/docs">"${escapeHtml(PROFILE.links.docs)}"</a>,`,
		`  <span class="syn-key">"mcp"</span>:      <a class="syn-link" href="${escapeHtml(PROFILE.links.mcp)}" target="_blank" rel="noopener noreferrer">"${escapeHtml(PROFILE.links.mcp)}"</a>,`,
		`  <span class="syn-key">"github"</span>:   <a class="syn-link" href="${escapeHtml(PROFILE.links.github)}" target="_blank" rel="noopener noreferrer">"${escapeHtml(PROFILE.links.github)}"</a>`,
		"}",
	]);

	return `
		<aside class="term-window" aria-label="Profile buffer" data-tabs>
			<div class="term-bar">
				<div class="term-tabs" role="tablist" aria-label="Terminal buffers">
					<button type="button" class="term-tab" role="tab" id="buf-tab-profile" aria-controls="buf-panel-profile" aria-selected="true" data-buffer-cmd="cat profile.toml">profile.toml</button>
					<button type="button" class="term-tab" role="tab" id="buf-tab-links" aria-controls="buf-panel-links" aria-selected="false" data-buffer-cmd="cat links.json">links.json</button>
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
			</div>

			<div class="term-footer-bar">
				<span id="term-cursor-pos">utf-8 · unix</span>
				<span>kyosuke.dev</span>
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
			<h4 class="product-card-title">${escapeHtml(product.name)}</h4>
			<p class="product-card-desc">${renderBilingual(product.tagline)}</p>
			<div class="product-card-footer">
				<div class="tag-row">
					${product.stack
						.slice(0, 3)
						.map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`)
						.join("")}
				</div>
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
		<section class="section reveal" id="products">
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
				<div class="tag-row work-preview-tags">
					${item.tags
						.slice(0, 3)
						.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
						.join("")}
				</div>
			</article>`,
		)
		.join("\n");

	return `
		<section class="section reveal" id="work">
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

				<div class="mcp-pillars">
					${offeringsHtml}
				</div>
			</div>
		</section>`;
}

function renderDocsPreview(lang: SupportedLang): string {
	const guidelinesHtml = GUIDELINE_DOCS.map((doc) => {
		const cls =
			doc.category === "playbook" ? "doc-card doc-card-featured" : "doc-card";
		return `
			<a class="${cls}" href="/docs/${lang}/${escapeHtml(doc.slug)}" data-doc-slug="${escapeHtml(doc.slug)}">
				<span class="doc-card-path">
					<span data-i18n="ja">${escapeHtml(doc.githubPath.ja)}</span>
					<span data-i18n="en">${escapeHtml(doc.githubPath.en)}</span>
				</span>
				<h3 class="doc-card-title">${renderBilingual(doc.title)}</h3>
				<p class="doc-card-desc">${renderBilingual(doc.summary)}</p>
				<span class="doc-card-cta">:open →</span>
			</a>`;
	}).join("\n");

	return `
		<section class="section reveal" id="docs">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./docs/playbook ./docs/guidelines</p>
						<h2 class="section-title">
							<span data-i18n="ja">開発プレイブック・ガイドライン</span>
							<span data-i18n="en">Engineering Playbook &amp; Guidelines</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">デリバリーの品質を支える土台として、実プロダクトから抽出した開発の進め方・標準ディレクトリ構成・品質保証と開発規約を公開しています。すべて Personal MCP（mcp.kyosuke.dev）経由で任意の AI へ自動適用できます。</span>
							<span data-i18n="en">Production-tested development playbook, standard directory blueprints, QA/CI rules, and conventions practiced as the craft foundation behind every delivery — synced live to any AI client via Personal MCP (mcp.kyosuke.dev).</span>
						</p>
					</div>
					<a href="/docs" class="btn btn-secondary">
						<span data-i18n="ja">ドキュメント・MCP 連携 →</span>
						<span data-i18n="en">Handbook &amp; MCP Sync →</span>
					</a>
				</div>

				<div class="docs-grid">
					${guidelinesHtml}
				</div>
			</div>
		</section>`;
}

export function renderHomePage(lang: SupportedLang = "ja"): string {
	const bodyHtml = `
		<section class="hero hero-has-spotlight" id="hero-section">
			<canvas class="hero-spotlight-bg" id="hero-spotlight-bg" aria-hidden="true"></canvas>
			<div class="container hero-content">
				${renderHeroWordmark()}
				<div class="hero-grid">
					<div class="hero-stagger">
						<h1 class="hero-title">${renderBilingual(PROFILE.heroHeadline)}</h1>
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

					${renderHeroBuffers()}
				</div>
			</div>
		</section>

		${renderProductsPreview()}
		${renderWorkPreview()}
		${renderDocsPreview(lang)}
	`;

	return renderLayout({
		title:
			lang === "en"
				? "kyosuke — Freeing People Through Systems & AI · Delivery Partner"
				: "kyosuke — システムと AI でヒトを楽に、もっと自由に · 伴走開発・IT顧問・AI勉強会",
		description: lang === "en" ? PROFILE.heroLead.en : PROFILE.heroLead.ja,
		lang,
		activeNav: "home",
		modeLabel: "NORMAL",
		bufferName: "kyosuke.dev",
		bodyHtml,
		extraScripts: renderHeroSpotlightScript(),
	});
}
