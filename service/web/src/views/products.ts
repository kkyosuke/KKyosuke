import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import {
	getProductsByGroup,
	OTHER_REPOSITORIES,
	PRODUCT_GROUPS,
	PRODUCTS,
	type ProductEntry,
} from "../data/products";
import { PROFILE } from "../data/profile";
import { formatArchitectureDiagram } from "../lib/doc-index";
import {
	EXTERNAL_LINK_ATTRS,
	escapeHtml,
	renderExternalAttrs,
} from "../lib/html";
import { renderBilingual, renderTagRow } from "./components";
import { renderLayout } from "./layout";
import {
	buildBilingualAlternates,
	buildProductsCollectionJsonLd,
	buildSoftwareApplicationJsonLd,
} from "./seo-schemas";

function renderProductCard(product: ProductEntry): string {
	return `
		<article class="service-card product-list-card" data-category="${escapeHtml(product.category)}">
			<div class="service-chrome">
				<span class="service-eyebrow">${renderBilingual(product.categoryLabel)}</span>
				<span class="service-status">${renderBilingual(product.status)}</span>
			</div>
			<div class="service-body">
				<h3 class="service-title" style="view-transition-name: product-${escapeHtml(product.slug)}">${escapeHtml(product.name)}</h3>
				<p class="service-desc">${renderBilingual(product.tagline)}</p>
				<ul class="service-highlights">
					${product.highlights
						.slice(0, 2)
						.map((item) => `<li>${renderBilingual(item)}</li>`)
						.join("")}
				</ul>
				<div class="service-footer">
					${renderTagRow(product.stack.slice(0, 3))}
					<a class="service-link" href="/products/${escapeHtml(product.slug)}">
						<span data-i18n="ja">詳細を見る →</span>
						<span data-i18n="en">Case study →</span>
					</a>
				</div>
			</div>
		</article>`;
}

function renderProductsHeroSection(): string {
	const filterButtonsHtml = PRODUCT_GROUPS.map((group) => {
		const count = getProductsByGroup(group.id).length;
		return `
			<button type="button" class="filter-btn" data-filter="${escapeHtml(group.id)}" aria-pressed="false">
				<span data-i18n="ja">${escapeHtml(group.shortLabel.ja)} (${count})</span>
				<span data-i18n="en">${escapeHtml(group.shortLabel.en)} (${count})</span>
			</button>`;
	}).join("\n");

	return `
		<section class="page-hero" data-blame="kkyosuke · AccelHack + Personal OSS catalog">
			<div class="container">
				<p class="section-cmd"><span class="section-cmd-dim">$</span> ls -la ./products ./oss</p>
				<h1 class="page-title">
					<span data-i18n="ja">サービス・制作物一覧</span>
					<span data-i18n="en">Services &amp; Products</span>
				</h1>
				<p class="page-lead">
					<span data-i18n="ja">自社（株式会社AccelHack）で手がけているプロダクトと、個人開発の Rust 製ツール・インディーゲームをまとめています。</span>
					<span data-i18n="en">A catalog of in-house products built at AccelHack Inc. alongside personal Rust developer tools, indie games, and supporting open-source infrastructure.</span>
				</p>

				<div class="filter-bar" role="group" aria-label="Filter products by group" data-filter-group>
					<button type="button" class="filter-btn" data-filter="all" aria-pressed="true">
						<span data-i18n="ja">すべて (${PRODUCTS.length})</span>
						<span data-i18n="en">All (${PRODUCTS.length})</span>
					</button>
					${filterButtonsHtml}
				</div>
			</div>
		</section>`;
}

export function renderProductsPage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const groupsHtml = PRODUCT_GROUPS.map((group) => {
		const groupProducts = getProductsByGroup(group.id);
		const cardsHtml = groupProducts.map(renderProductCard).join("\n");
		return `
			<div class="product-group" data-product-group="${escapeHtml(group.id)}" data-filter-target="${escapeHtml(group.id)}">
				<div class="product-group-header">
					<div>
						<h2 class="product-group-title">${renderBilingual(group.label)}</h2>
						<p class="product-group-desc">${renderBilingual(group.description)}</p>
					</div>
					<span class="product-group-count">${groupProducts.length}</span>
				</div>
				<div class="services-grid services-grid-three">
					${cardsHtml}
				</div>
			</div>`;
	}).join("\n");

	const reposHtml = OTHER_REPOSITORIES.map(
		(repo, idx) => `
			<a class="project-row" href="${escapeHtml(repo.url)}"${EXTERNAL_LINK_ATTRS}>
				<span class="project-ln" aria-hidden="true">${String(idx + 1).padStart(2, "0")}</span>
				<span class="project-name">${escapeHtml(repo.name)}</span>
				<span class="project-lang">${escapeHtml(repo.language)}</span>
				<span class="project-summary">${renderBilingual(repo.summary)}</span>
				<span class="project-arrow" aria-hidden="true">↗</span>
			</a>`,
	).join("\n");

	const bodyHtml = `
		${renderProductsHeroSection()}

		<section class="section">
			<div class="container">
				<div class="product-groups product-groups-page">
					${groupsHtml}
				</div>

				<h2 class="subsection-title">
					<span data-i18n="ja"># Remote Dev MCP &amp; その他リポジトリ</span>
					<span data-i18n="en"># Remote Dev MCP &amp; Other Repositories</span>
				</h2>
				<div class="project-list" data-relnum-list>
					${reposHtml}
				</div>
			</div>
		</section>
	`;

	const alternatePaths = buildBilingualAlternates("/products");
	return renderLayout({
		title:
			lang === "en"
				? "Products & Services — kyosuke"
				: "サービス・制作物一覧 — kyosuke",
		description:
			lang === "en"
				? "AccelHack Inc. products (ADeT X, Tenpla, AI Pal) and personal projects (usagi, tora, gutara arcade) by kyosuke."
				: "自社 AccelHack（ADeT X・Tenpla・AI Pal）と個人開発（usagi・tora・gutara arcade）など kyosuke のサービス・制作物一覧。",
		lang,
		activeNav: "products",
		modeLabel: "PRODUCTS",
		bufferName: "kyosuke/products.ts",
		siteUrl: env.SITE_URL,
		canonicalPath: lang === "en" ? alternatePaths.en : alternatePaths.ja,
		alternatePaths,
		ogType: "website",
		jsonLd: buildProductsCollectionJsonLd(env.SITE_URL, lang),
		mcpUrl: env.MCP_URL,
		bodyHtml,
	});
}

function renderProductDetailHero(product: ProductEntry): string {
	const linksHtml = product.links
		.map((link) => {
			const extAttrs = renderExternalAttrs(link.external);
			const suffix = link.external ? " ↗" : " →";
			return `<a href="${escapeHtml(link.url)}" class="btn btn-secondary"${extAttrs}>${renderBilingual(link.label)}${suffix}</a>`;
		})
		.join("\n");

	return `
		<section class="page-hero" data-blame="kkyosuke · products/${escapeHtml(product.slug)}.md">
			<div class="container">
				<nav class="breadcrumb" aria-label="Breadcrumb">
					<a href="/">home</a>
					<span aria-hidden="true">/</span>
					<a href="/products">products</a>
					<span aria-hidden="true">/</span>
					<span>${escapeHtml(product.slug)}</span>
				</nav>

				<div class="case-header">
					<div>
						<div class="case-badges">
							<span class="product-category">${renderBilingual(product.categoryLabel)}</span>
							<span class="service-status">${renderBilingual(product.status)}</span>
						</div>
						<h1 class="page-title" style="view-transition-name: product-${escapeHtml(product.slug)}">${escapeHtml(product.name)}</h1>
						<p class="page-lead">${renderBilingual(product.tagline)}</p>
					</div>
					<div class="case-actions">
						${linksHtml}
					</div>
				</div>

				<div class="case-meta-grid">
					<div class="meta-cell">
						<span class="meta-label">ROLE</span>
						<span class="meta-value">${renderBilingual(product.role)}</span>
					</div>
					<div class="meta-cell">
						<span class="meta-label">STATUS</span>
						<span class="meta-value">${renderBilingual(product.status)}</span>
					</div>
					<div class="meta-cell meta-cell-wide">
						<span class="meta-label">STACK</span>
						${renderTagRow(product.stack)}
					</div>
				</div>
			</div>
		</section>`;
}

function renderProductDetailBody(product: ProductEntry): string {
	const diagramHtml = formatArchitectureDiagram(product.architectureDiagram);
	return `
		<div class="container case-layout">
			<div class="case-body">
				<div class="case-block">
					<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./overview.md</p>
					<h2 class="case-heading">
						<span data-i18n="ja">概要</span>
						<span data-i18n="en">Overview</span>
					</h2>
					<p>${renderBilingual(product.overview)}</p>
				</div>

				<div class="case-block">
					<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./background.md</p>
					<h2 class="case-heading">
						<span data-i18n="ja">背景・解決したい課題</span>
						<span data-i18n="en">Background &amp; Problem</span>
					</h2>
					<p>${renderBilingual(product.background)}</p>
				</div>

				<div class="case-block">
					<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./highlights.md</p>
					<h2 class="case-heading">
						<span data-i18n="ja">主な特徴・工夫</span>
						<span data-i18n="en">Key Highlights</span>
					</h2>
					<ul class="service-highlights case-highlights">
						${product.highlights.map((item) => `<li>${renderBilingual(item)}</li>`).join("")}
					</ul>
				</div>
			</div>

			<aside class="case-aside">
				<div class="panel arch-panel">
					<div class="panel-bar">
						<span class="mono">${escapeHtml(product.architectureTitle)}</span>
						<button type="button" class="copy-btn" data-copy-text="${escapeHtml(product.architectureDiagram)}">yy copy</button>
					</div>
					<div class="code-panel-body">
						<pre class="arch-pre"><code>${diagramHtml}</code></pre>
					</div>
				</div>

				<div class="pillar-card case-cta-card">
					<div class="pillar-num">WORK WITH ME</div>
					<h3 class="pillar-title">
						<span data-i18n="ja">類似の開発・導入のご相談</span>
						<span data-i18n="en">Need something similar?</span>
					</h3>
					<p class="pillar-desc">
						<span data-i18n="ja">${escapeHtml(PROFILE.availability.short.ja)}。お気軽にご相談ください。</span>
						<span data-i18n="en">${escapeHtml(PROFILE.availability.short.en)}. Feel free to reach out.</span>
					</p>
					<a href="/work" class="btn btn-primary case-cta-btn">
						<span data-i18n="ja">お仕事を相談する →</span>
						<span data-i18n="en">Discuss a project →</span>
					</a>
				</div>
			</aside>
		</div>`;
}

function renderProductDetailNav(product: ProductEntry): string {
	const currentIdx = PRODUCTS.findIndex((item) => item.slug === product.slug);
	const prevProduct =
		currentIdx > 0 ? PRODUCTS[currentIdx - 1] : PRODUCTS[PRODUCTS.length - 1];
	const nextProduct =
		currentIdx >= 0 && currentIdx < PRODUCTS.length - 1
			? PRODUCTS[currentIdx + 1]
			: PRODUCTS[0];

	return `
		<div class="container case-nav">
			${
				prevProduct
					? `<a href="/products/${escapeHtml(prevProduct.slug)}" class="case-nav-link">
						<span class="meta-label">← PREV</span>
						<span class="case-nav-title">${escapeHtml(prevProduct.name)}</span>
					</a>`
					: ""
			}
			${
				nextProduct
					? `<a href="/products/${escapeHtml(nextProduct.slug)}" class="case-nav-link case-nav-next">
						<span class="meta-label">NEXT →</span>
						<span class="case-nav-title">${escapeHtml(nextProduct.name)}</span>
					</a>`
					: ""
			}
		</div>`;
}

export function renderProductDetailPage(
	product: ProductEntry,
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const bodyHtml = `
		${renderProductDetailHero(product)}
		<section class="section">
			${renderProductDetailBody(product)}
			${renderProductDetailNav(product)}
		</section>
	`;

	const alternatePaths = buildBilingualAlternates(`/products/${product.slug}`);
	return renderLayout({
		title: `${product.name} — kyosuke`,
		description: lang === "en" ? product.tagline.en : product.tagline.ja,
		lang,
		activeNav: "products",
		modeLabel: "PRODUCTS",
		bufferName: `products/${product.slug}.md`,
		siteUrl: env.SITE_URL,
		canonicalPath: lang === "en" ? alternatePaths.en : alternatePaths.ja,
		alternatePaths,
		ogType: "website",
		jsonLd: buildSoftwareApplicationJsonLd(product, env.SITE_URL, lang),
		mcpUrl: env.MCP_URL,
		bodyHtml,
	});
}
