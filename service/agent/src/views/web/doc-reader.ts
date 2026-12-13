import {
	GUIDELINE_DOCS,
	type GuidelineDocEntry,
	SETUP_DOCS,
	type SetupDocEntry,
} from "../../data/docs";
import { PROFILE, type SupportedLang } from "../../data/profile";
import { escapeHtml, renderMarkdown } from "../../lib/markdown";
import { renderLayout } from "./layout";

function renderSidebar(lang: SupportedLang, activePath: string): string {
	const guidelineLinks = GUIDELINE_DOCS.map((doc) => {
		const href = `/docs/${lang}/${doc.slug}`;
		const current = activePath === href ? ' aria-current="page"' : "";
		return `<li><a href="${escapeHtml(href)}"${current}>${escapeHtml(doc.title[lang])}</a></li>`;
	}).join("\n");

	const setupLinks = SETUP_DOCS.map((setup) => {
		const href = `/setup/${setup.slug}`;
		const current = activePath === href ? ' aria-current="page"' : "";
		return `<li><a href="${escapeHtml(href)}"${current}>${escapeHtml(setup.title)}</a></li>`;
	}).join("\n");

	return `
		<aside class="reader-sidebar" aria-label="Document navigation">
			<div>
				<p class="sidebar-group-title">${lang === "en" ? "Guidelines" : "開発規約"}</p>
				<ul class="sidebar-nav">
					${guidelineLinks}
				</ul>
			</div>
			<div>
				<p class="sidebar-group-title">${lang === "en" ? "Setup Memos" : "環境構築メモ"}</p>
				<ul class="sidebar-nav">
					${setupLinks}
				</ul>
			</div>
		</aside>
	`;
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
						<a href="/#docs">${lang === "en" ? "← Back to Home" : "← トップへ戻る"}</a>
						<a href="${escapeHtml(doc.pagesUrl[lang])}" target="_blank" rel="noopener noreferrer">kyosuke.dev ↗</a>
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
	const activePath = `/setup/${setup.slug}`;
	const githubUrl = `${PROFILE.links.repo}/blob/main/${setup.githubPath}`;
	const articleHtml = renderMarkdown(setup.content);

	const bodyHtml = `
		<div class="container reader-layout">
			${renderSidebar(lang, activePath)}
			<article class="reader-article">
				<div class="reader-toolbar">
					<span>${escapeHtml(setup.githubPath)}</span>
					<div class="reader-toolbar-links">
						<a href="/#docs">${lang === "en" ? "← Back to Home" : "← トップへ戻る"}</a>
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
		modeLabel: "SETUP",
		bufferName: setup.githubPath,
		bodyHtml,
		langUrls: {
			ja: `/setup/${setup.slug}?lang=ja`,
			en: `/setup/${setup.slug}?lang=en`,
		},
	});
}
