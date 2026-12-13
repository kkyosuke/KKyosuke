import {
	GUIDELINE_DOCS,
	type GuidelineDocEntry,
	SETUP_DOCS,
	type SetupDocEntry,
} from "../../data/docs";
import { PROFILE, type SupportedLang } from "../../data/profile";
import { escapeHtml, renderMarkdown } from "../../lib/markdown";
import { renderBilingual, renderLayout } from "./layout";

function renderSidebar(lang: SupportedLang, activePath: string): string {
	const guidelineLinks = GUIDELINE_DOCS.map((doc) => {
		const href = `/docs/${lang}/${doc.slug}`;
		const current = activePath === href ? ' aria-current="page"' : "";
		return `<li><a href="${escapeHtml(href)}"${current}>${escapeHtml(doc.title[lang])}</a></li>`;
	}).join("\n");

	const setupLinks = SETUP_DOCS.map((setup) => {
		const href = `/docs/setup/${setup.slug}`;
		const current = activePath === href ? ' aria-current="page"' : "";
		return `<li><a href="${escapeHtml(href)}"${current}>${escapeHtml(setup.title)}</a></li>`;
	}).join("\n");

	return `
		<aside class="reader-sidebar" aria-label="Document navigation">
			<div>
				<p class="sidebar-group-title">${lang === "en" ? "Guidelines (Public)" : "開発規約（公開）"}</p>
				<ul class="sidebar-nav">
					${guidelineLinks}
				</ul>
			</div>
			<div>
				<p class="sidebar-group-title">${lang === "en" ? "Personal Setup Notes" : "環境構築メモ（個人）"}</p>
				<ul class="sidebar-nav">
					${setupLinks}
				</ul>
			</div>
		</aside>
	`;
}

export function renderDocsIndexPage(lang: SupportedLang = "ja"): string {
	const guidelinesHtml = GUIDELINE_DOCS.map(
		(doc) => `
			<a class="doc-card" href="/docs/${lang}/${escapeHtml(doc.slug)}" data-doc-slug="${escapeHtml(doc.slug)}">
				<span class="doc-card-path">
					<span data-i18n="ja">${escapeHtml(doc.githubPath.ja)}</span>
					<span data-i18n="en">${escapeHtml(doc.githubPath.en)}</span>
				</span>
				<h2 class="doc-card-title">${renderBilingual(doc.title)}</h2>
				<p class="doc-card-desc">${renderBilingual(doc.summary)}</p>
				<span class="doc-card-cta">:open →</span>
			</a>`,
	).join("\n");

	const setupHtml = SETUP_DOCS.map(
		(setup) => `
			<a class="setup-card" href="/docs/setup/${escapeHtml(setup.slug)}">
				<span class="setup-card-title">${escapeHtml(setup.title)}</span>
				<p class="setup-card-desc">${renderBilingual(setup.summary)}</p>
			</a>`,
	).join("\n");

	const bodyHtml = `
		<section class="page-hero">
			<div class="container">
				<p class="section-cmd"><span class="section-cmd-dim">$</span> tree ./docs ./setup</p>
				<h1 class="page-title">
					<span data-i18n="ja">Engineering Handbook</span>
					<span data-i18n="en">Engineering Handbook</span>
				</h1>
				<p class="page-lead">
					<span data-i18n="ja">日々のプロダクト開発・レビュー・技術顧問で実践している開発規約と、個人の環境構築メモを公開しています。これらは Personal MCP（mcp.kyosuke.dev）とも単一ソースで同期されています。</span>
					<span data-i18n="en">Public engineering guidelines practiced across product delivery and advisory work, paired with personal setup notes — synced from the same Markdown source as mcp.kyosuke.dev.</span>
				</p>
			</div>
		</section>

		<section class="section">
			<div class="container">
				<h2 class="subsection-title">
					<span data-i18n="ja"># 開発規約（Public Guidelines）</span>
					<span data-i18n="en"># Public Engineering Guidelines</span>
				</h2>
				<div class="docs-grid">
					${guidelinesHtml}
				</div>

				<h2 class="subsection-title docs-notes-heading">
					<span data-i18n="ja"># 個人用セットアップメモ（Personal Notes）</span>
					<span data-i18n="en"># Personal Environment Setup Notes</span>
				</h2>
				<div class="setup-grid">
					${setupHtml}
				</div>
			</div>
		</section>
	`;

	return renderLayout({
		title:
			lang === "en"
				? "Engineering Handbook & Docs — kyosuke"
				: "開発規約・ドキュメント — kyosuke",
		description:
			lang === "en"
				? "Bilingual engineering guidelines (commit, issue, PR, code review) and personal setup notes."
				: "コミット規約・Issue方針・PR方針・コードレビュー観点および環境構築メモ。",
		lang,
		activeNav: "docs",
		modeLabel: "DOCS",
		bufferName: "kyosuke/docs",
		bodyHtml,
	});
}

export function renderGuidelineReaderPage(
	doc: GuidelineDocEntry,
	lang: SupportedLang,
): string {
	const activePath = `/docs/${lang}/${doc.slug}`;
	const githubUrl = `${PROFILE.links.repo}/blob/main/${doc.githubPath[lang]}`;
	const articleHtml = renderMarkdown(doc.content[lang], { docLang: lang });

	const bodyHtml = `
		<div class="container reader-layout">
			${renderSidebar(lang, activePath)}
			<article class="reader-article">
				<div class="reader-toolbar">
					<span>${escapeHtml(doc.githubPath[lang])}</span>
					<div class="reader-toolbar-links">
						<a href="/docs">${lang === "en" ? "← All Docs" : "← ドキュメント一覧"}</a>
						<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
					</div>
				</div>
				<div class="prose">
					${articleHtml}
				</div>
			</article>
		</div>
	`;

	return renderLayout({
		title: `${doc.title[lang]} — kyosuke`,
		description: doc.summary[lang],
		lang,
		activeNav: "docs",
		modeLabel: "DOCS",
		bufferName: doc.githubPath[lang],
		bodyHtml,
		langUrls: {
			ja: `/docs/ja/${doc.slug}`,
			en: `/docs/en/${doc.slug}`,
		},
	});
}

export function renderSetupReaderPage(
	setup: SetupDocEntry,
	lang: SupportedLang = "ja",
): string {
	const activePath = `/docs/setup/${setup.slug}`;
	const githubUrl = `${PROFILE.links.repo}/blob/main/${setup.githubPath}`;
	const articleHtml = renderMarkdown(setup.content);

	const bodyHtml = `
		<div class="container reader-layout">
			${renderSidebar(lang, activePath)}
			<article class="reader-article">
				<div class="reader-toolbar">
					<span>${escapeHtml(setup.githubPath)}</span>
					<div class="reader-toolbar-links">
						<a href="/docs">${lang === "en" ? "← All Docs" : "← ドキュメント一覧"}</a>
						<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
					</div>
				</div>
				<div class="prose">
					${articleHtml}
				</div>
			</article>
		</div>
	`;

	return renderLayout({
		title: `${setup.title} — kyosuke`,
		description: setup.summary[lang],
		lang,
		activeNav: "docs",
		modeLabel: "SETUP",
		bufferName: setup.githubPath,
		bodyHtml,
		langUrls: {
			ja: `/docs/setup/${setup.slug}?lang=ja`,
			en: `/docs/setup/${setup.slug}?lang=en`,
		},
	});
}
