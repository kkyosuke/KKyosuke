import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { SKILL_NAMES } from "../../../shared/skills-catalog";
import { joinUrlPath } from "../../../shared/url";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import {
	type GuidelineMetadata,
	getGuidelinesByCategory,
	loadGuidelineHtml,
	loadSetupHtml,
	SETUP_CATALOG,
	type SetupGuideMetadata,
} from "../data/docs";
import { PROFILE } from "../data/profile";
import {
	estimateReadingMetaFromHtml,
	extractJikuSections,
	type JikuSection,
} from "../lib/doc-index";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "../lib/html";
import { renderBilingual, renderGuidelineCards } from "./components";
import { renderLayout } from "./layout";
import {
	buildBilingualAlternates,
	buildTechArticleJsonLd,
} from "./seo-schemas";

export interface DocumentTocItem {
	href: string;
	num: string;
	label: string;
}

function decodeBasicHtmlEntities(value: string): string {
	return value
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#(?:39|x27);/g, "'");
}

export function extractDocumentTocItems(
	articleHtml: string,
): DocumentTocItem[] {
	const tocMatch = articleHtml.match(
		/<nav\s+class="jiku-doc-toc"[^>]*>([\s\S]*?)<\/nav>/,
	);
	if (!tocMatch?.[1]) return [];

	const items: DocumentTocItem[] = [];
	const itemPattern =
		/<a\s+href="(#[^"]+)"[^>]*><span\s+class="jiku-toc-num">([^<]*)<\/span><span>([\s\S]*?)<\/span><\/a>/g;
	for (const match of tocMatch[1].matchAll(itemPattern)) {
		const href = match[1]?.trim();
		const num = decodeBasicHtmlEntities((match[2] ?? "").trim());
		const label = decodeBasicHtmlEntities(
			(match[3] ?? "").replace(/<[^>]+>/g, "").trim(),
		);
		if (href && label) {
			items.push({ href, num, label });
		}
	}
	return items;
}

function renderSidebarGroup(
	title: string,
	items: readonly { href: string; label: string }[],
	activePath: string,
): string {
	const links = items
		.map((item) => {
			const current = activePath === item.href ? ' aria-current="page"' : "";
			return `<li><a href="${escapeHtml(item.href)}"${current}>${escapeHtml(item.label)}</a></li>`;
		})
		.join("\n");

	return `
		<div>
			<p class="sidebar-group-title">${escapeHtml(title)}</p>
			<ul class="sidebar-nav">
				${links}
			</ul>
		</div>`;
}

function renderSidebarTabs(
	lang: SupportedLang,
	totalDocsCount: number,
	tocCount: number,
): string {
	if (tocCount === 0) {
		return "";
	}
	return `
			<div class="reader-sidebar-tabs" role="tablist" aria-label="${lang === "en" ? "Navigation view" : "目次切替"}">
				<button
					type="button"
					class="reader-sidebar-tab"
					role="tab"
					id="reader-tab-docs"
					data-reader-tab="docs"
					aria-selected="true"
					aria-controls="reader-panel-docs"
				>${lang === "en" ? `All Docs (${totalDocsCount})` : `ドキュメント (${totalDocsCount})`}</button>
				<button
					type="button"
					class="reader-sidebar-tab"
					role="tab"
					id="reader-tab-sections"
					data-reader-tab="sections"
					aria-selected="false"
					aria-controls="reader-panel-sections"
				>${lang === "en" ? `On This Page (${tocCount})` : `ページ内目次 (${tocCount})`}</button>
			</div>`;
}

function renderSidebarSectionsPanel(
	tocItems: readonly DocumentTocItem[],
): string {
	if (tocItems.length === 0) {
		return "";
	}
	const itemsHtml = tocItems
		.map(
			(item) =>
				`<li><a href="${escapeHtml(item.href)}"><span class="sidebar-toc-num">${escapeHtml(item.num)}</span><span>${escapeHtml(item.label)}</span></a></li>`,
		)
		.join("\n");
	return `
			<div
				class="reader-sidebar-sections"
				id="reader-panel-sections"
				role="tabpanel"
				aria-labelledby="reader-tab-sections"
				hidden
			>
				<ul class="sidebar-nav sidebar-toc-list">
					${itemsHtml}
				</ul>
			</div>`;
}

function renderSidebar(
	lang: SupportedLang,
	activePath: string,
	tocItems: readonly DocumentTocItem[],
): string {
	const playbookItems = getGuidelinesByCategory("playbook").map((doc) => ({
		href: `/docs/${lang}/${doc.topic}`,
		label: doc.title[lang],
	}));
	const rulesItems = getGuidelinesByCategory("rules").map((doc) => ({
		href: `/docs/${lang}/${doc.topic}`,
		label: doc.title[lang],
	}));
	const codeItems = getGuidelinesByCategory("code").map((doc) => ({
		href: `/docs/${lang}/${doc.topic}`,
		label: doc.title[lang],
	}));
	const setupLangQuery = lang === "en" ? "?lang=en" : "";
	const setupItems = SETUP_CATALOG.map((setupGuide) => ({
		href: `/docs/setup/${setupGuide.topic}${setupLangQuery}`,
		label: setupGuide.title,
	}));
	const totalDocsCount =
		playbookItems.length +
		rulesItems.length +
		codeItems.length +
		setupItems.length;
	const docsPanelRoleAttrs =
		tocItems.length > 0
			? ' role="tabpanel" aria-labelledby="reader-tab-docs"'
			: "";

	return `
		<aside class="reader-sidebar" id="reader-sidebar" aria-label="Document navigation">
			${renderSidebarTabs(lang, totalDocsCount, tocItems.length)}
			<div class="reader-sidebar-docs" id="reader-panel-docs"${docsPanelRoleAttrs}>
				${renderSidebarGroup(
					lang === "en" ? "Development Playbook" : "開発プレイブック",
					playbookItems,
					activePath,
				)}
				${renderSidebarGroup(
					lang === "en" ? "Implementation & Docs" : "実装・文書ルール",
					rulesItems,
					activePath,
				)}
				${renderSidebarGroup(
					lang === "en" ? "Git / GitHub Process" : "Git / GitHub 規約",
					codeItems,
					activePath,
				)}
				${renderSidebarGroup(
					lang === "en" ? "Personal Setup Notes" : "環境構築メモ（個人）",
					setupItems,
					activePath,
				)}
			</div>
			${renderSidebarSectionsPanel(tocItems)}
		</aside>
	`;
}

function renderReaderTocBar(
	lang: SupportedLang,
	docTitle: string,
	hasSections: boolean,
): string {
	const toggleLabel =
		lang === "en"
			? hasSections
				? "TOC / Docs"
				: "Docs"
			: hasSections
				? "目次・ドキュメント"
				: "ドキュメント一覧";

	return `
		<div class="reader-toc-bar" id="reader-toc-bar">
			<div class="container reader-toc-bar-inner">
				<button
					type="button"
					class="reader-toc-toggle"
					id="reader-toc-toggle"
					aria-expanded="false"
					aria-controls="reader-sidebar"
				>
					<span class="reader-toc-icon" aria-hidden="true">☰</span>
					<span>${escapeHtml(toggleLabel)}</span>
					<span class="reader-toc-chevron" aria-hidden="true">▾</span>
				</button>
				<span class="reader-toc-current">${escapeHtml(docTitle)}</span>
			</div>
		</div>
		<div class="reader-toc-backdrop" id="reader-toc-backdrop" hidden></div>`;
}

function renderOutlineSidebar(sections: readonly JikuSection[]): string {
	if (sections.length < 2) {
		return "";
	}
	const itemsHtml = sections
		.map((section) => {
			const prefix = section.num
				? `<span class="outline-num">${escapeHtml(section.num)}</span> `
				: "";
			return `<li><a href="#${escapeHtml(section.id)}" class="outline-link" data-outline-id="${escapeHtml(section.id)}">${prefix}${escapeHtml(section.title)}</a></li>`;
		})
		.join("\n");

	return `
		<aside class="reader-outline" aria-label="Document outline">
			<div class="outline-head">
				<span class="outline-title">Outline · aerial</span>
				<span class="outline-dot" aria-hidden="true">●</span>
			</div>
			<div class="outline-track">
				<span id="outline-smear" class="outline-smear" aria-hidden="true"></span>
				<ul class="outline-list">
					${itemsHtml}
				</ul>
			</div>
		</aside>`;
}

function renderMcpSyncPanel(env: ResolvedWebEnv): string {
	const oneLiner = `curl -fsSL ${joinUrlPath(env.MCP_URL, "/install.sh")} | sh`;
	const mcpEndpoint = joinUrlPath(env.MCP_URL, "/mcp");
	const npxSkillsCmd = "npx skills add kkyosuke/KKyosuke";
	const skillsOnlyCmd = `curl -fsSL ${joinUrlPath(env.MCP_URL, "/install.sh")} | sh -s -- --skills-only`;
	const skillChipsHtml = SKILL_NAMES.map(
		(skillName) => `<span class="tag">skill: ${escapeHtml(skillName)}</span>`,
	).join("\n\t\t\t\t\t");

	return `
		<div class="mcp-sync-panel" id="mcp-sync">
			<div class="panel-bar">
				<span class="mono">${escapeHtml(PROFILE.mcpDomain)} — Universal AI Sync</span>
				<span class="term-badge">● Streamable HTTP &amp; Agent Skills</span>
			</div>
			<div class="mcp-sync-body">
				<p class="mcp-sync-lead">
					<span data-i18n="ja">同じプレイブックと標準ディレクトリ構成を <strong>Remote Dev MCP（${escapeHtml(PROFILE.mcpDomain)}）</strong> と <strong>Agent Skills（<code>kk-*</code>）</strong> から配信しています。Antigravity・Claude Code・Codex CLI へワンライナーや <code>npx skills</code> で導入でき、MCP 未接続環境でもオフライン完結で同じ規約を適用できます。</span>
					<span data-i18n="en">The exact same playbook and directory blueprints are served live via <strong>Remote Dev MCP (${escapeHtml(PROFILE.mcpDomain)})</strong> and <strong>Agent Skills (<code>kk-*</code>)</strong>. Install in one command for Antigravity, Claude Code, and Codex CLI, or use <code>npx skills</code> / well-known discovery in offline-friendly setups.</span>
				</p>

				<div class="mcp-cmd-grid">
					<div class="mcp-cmd-box">
						<div class="mcp-cmd-head">
							<span class="meta-label">ONE-LINER (MCP + HOOKS: AGY / CLAUDE / CODEX)</span>
							<button type="button" class="copy-btn" data-copy-text="${escapeHtml(oneLiner)}">copy</button>
						</div>
						<pre class="mcp-cmd-pre"><code>${escapeHtml(oneLiner)}</code></pre>
					</div>
					<div class="mcp-cmd-box">
						<div class="mcp-cmd-head">
							<span class="meta-label">STREAMABLE HTTP MCP ENDPOINT (ANY CLIENT)</span>
							<button type="button" class="copy-btn" data-copy-text="${escapeHtml(mcpEndpoint)}">copy</button>
						</div>
						<pre class="mcp-cmd-pre"><code>${escapeHtml(mcpEndpoint)}</code></pre>
					</div>
					<div class="mcp-cmd-box">
						<div class="mcp-cmd-head">
							<span class="meta-label">AGENT SKILLS (NPX SKILLS / WELL-KNOWN)</span>
							<button type="button" class="copy-btn" data-copy-text="${escapeHtml(npxSkillsCmd)}">copy</button>
						</div>
						<pre class="mcp-cmd-pre"><code>${escapeHtml(npxSkillsCmd)}</code></pre>
					</div>
					<div class="mcp-cmd-box">
						<div class="mcp-cmd-head">
							<span class="meta-label">SKILLS-ONLY INSTALLER (NO MCP / NO HOOKS)</span>
							<button type="button" class="copy-btn" data-copy-text="${escapeHtml(skillsOnlyCmd)}">copy</button>
						</div>
						<pre class="mcp-cmd-pre"><code>${escapeHtml(skillsOnlyCmd)}</code></pre>
					</div>
				</div>

				<div class="mcp-tool-chips" aria-label="MCP Tools, Prompts, and Agent Skills">
					<span class="tag">tool: get_development_playbook</span>
					<span class="tag">tool: get_project_blueprint</span>
					<span class="tag">prompt: bootstrap-project</span>
					<span class="tag">prompt: plan-feature</span>
					${skillChipsHtml}
				</div>
			</div>
		</div>`;
}

function renderDocumentReaderShell(options: {
	lang: SupportedLang;
	activePath: string;
	sourcePath: string;
	articleHtml: string;
	docTitle: string;
	title: string;
	description: string;
	modeLabel: "PLAYBOOK" | "DOCS" | "SETUP";
	langUrls: { ja: string; en: string };
	env: ResolvedWebEnv;
}): string {
	const {
		lang,
		activePath,
		sourcePath,
		articleHtml,
		docTitle,
		title,
		description,
		modeLabel,
		langUrls,
		env,
	} = options;
	const docsHref = lang === "en" ? "/docs?lang=en" : "/docs";
	const githubUrl = `${PROFILE.links.repo}/blob/main/${sourcePath}`;
	const tocItems = extractDocumentTocItems(articleHtml);
	const sections = extractJikuSections(articleHtml);
	const readingMeta = estimateReadingMetaFromHtml(articleHtml);
	const outlineHtml = renderOutlineSidebar(sections);
	const layoutOpenTag = outlineHtml
		? '<div class="container reader-layout has-outline">'
		: '<div class="container reader-layout">';

	const bodyHtml = `
		${renderReaderTocBar(lang, docTitle, tocItems.length > 0)}
		${layoutOpenTag}
			${renderSidebar(lang, activePath, tocItems)}
			<article class="reader-article reader-article-jiku" data-blame="kkyosuke · Jiku SSoT synced with ${escapeHtml(PROFILE.mcpDomain)}">
				<div class="reader-toolbar">
					<div class="reader-toolbar-meta">
						<span>${escapeHtml(sourcePath)}</span>
						<span class="reader-reading-meta">~${readingMeta.minutes} min · ${readingMeta.sections} sections</span>
					</div>
					<div class="reader-toolbar-links">
						<button type="button" class="reader-tool-btn" data-open-inpage-search="true">/ search</button>
						<button type="button" class="reader-tool-btn" data-toggle-zen="true">:zen</button>
						<a href="${docsHref}">${lang === "en" ? "← All Docs" : "← ドキュメント一覧"}</a>
						<a href="${escapeHtml(githubUrl)}"${EXTERNAL_LINK_ATTRS}>GitHub (.jiku) ↗</a>
					</div>
				</div>
				${articleHtml}
			</article>
			${outlineHtml}
		</div>
	`;

	return renderLayout({
		title,
		description,
		lang,
		activeNav: "docs",
		modeLabel,
		bufferName: sourcePath,
		siteUrl: env.SITE_URL,
		canonicalPath: activePath,
		alternatePaths: {
			ja: langUrls.ja.replace(/\?lang=ja$/, ""),
			en: langUrls.en,
			xDefault: langUrls.ja.replace(/\?lang=ja$/, ""),
		},
		ogType: "article",
		jsonLd: buildTechArticleJsonLd({
			title: docTitle,
			description,
			path: activePath,
			lang,
			siteUrl: env.SITE_URL,
		}),
		mcpUrl: env.MCP_URL,
		bodyHtml,
		includeJikuAssets: true,
		langUrls,
	});
}

function renderDocsIndexBody(lang: SupportedLang, env: ResolvedWebEnv): string {
	const playbookHtml = renderGuidelineCards(
		getGuidelinesByCategory("playbook"),
		lang,
		"h3",
	);
	const rulesHtml = renderGuidelineCards(
		getGuidelinesByCategory("rules"),
		lang,
		"h3",
	);
	const codeHtml = renderGuidelineCards(
		getGuidelinesByCategory("code"),
		lang,
		"h3",
	);
	const setupLangQuery = lang === "en" ? "?lang=en" : "";
	const setupHtml = SETUP_CATALOG.map(
		(setupGuide) => `
			<a class="setup-card" href="/docs/setup/${escapeHtml(setupGuide.topic)}${setupLangQuery}">
				<span class="setup-card-title">${escapeHtml(setupGuide.title)}</span>
				<p class="setup-card-desc">${renderBilingual(setupGuide.description)}</p>
			</a>`,
	).join("\n");

	return `
		<section class="page-hero">
			<div class="container">
				<p class="section-cmd"><span class="section-cmd-dim">$</span> tree ./docs/playbook ./docs/rules ./docs/code ./setup</p>
				<h1 class="page-title">
					<span data-i18n="ja">Engineering Handbook &amp; Playbook</span>
					<span data-i18n="en">Engineering Handbook &amp; Playbook</span>
				</h1>
				<p class="page-lead">
					<span data-i18n="ja">Web SaaS・業務アプリ・CLI・OSS 開発の実戦から抽出した kyosuke 標準の「開発の進め方」「ディレクトリ構成」「品質保証」「CI/CD」と開発規約を <strong>Jiku</strong> で構造化管理し、Jiku 公式レンダラーで公開しています。すべて Remote Dev MCP（${escapeHtml(PROFILE.mcpDomain)}）と単一ソースで同期されています。</span>
					<span data-i18n="en">kyosuke's engineering playbook, standard directory blueprints, QA/CI rules, and Git conventions authored in <strong>Jiku</strong> and rendered with Jiku's official renderer — synced from the exact same source as ${escapeHtml(PROFILE.mcpDomain)}.</span>
				</p>
			</div>
		</section>

		<section class="section" id="playbook">
			<div class="container">
				<h2 class="subsection-title">
					<span data-i18n="ja"># 開発プレイブック（進め方・ディレクトリ構成・品質・CI/CD）</span>
					<span data-i18n="en"># Development Playbook (Workflow, Structure, QA &amp; CI/CD)</span>
				</h2>
				<div class="docs-grid">
					${playbookHtml}
				</div>

				${renderMcpSyncPanel(env)}

				<h2 class="subsection-title docs-notes-heading">
					<span data-i18n="ja"># 実装・ドキュメントルール（Rules）</span>
					<span data-i18n="en"># Implementation &amp; Documentation Rules</span>
				</h2>
				<div class="docs-grid">
					${rulesHtml}
				</div>

				<h2 class="subsection-title docs-notes-heading">
					<span data-i18n="ja"># Git / GitHub 開発規約（Code Process）</span>
					<span data-i18n="en"># Git / GitHub Process Conventions</span>
				</h2>
				<div class="docs-grid">
					${codeHtml}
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
}

export function renderDocsIndexPage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const alternatePaths = buildBilingualAlternates("/docs");
	return renderLayout({
		title:
			lang === "en"
				? "Engineering Handbook & Playbook — kyosuke"
				: "開発プレイブック・開発規約 — kyosuke",
		description:
			lang === "en"
				? "kyosuke's development playbook (workflow, directory blueprints, testing, CI/CD), coding rules, and Git conventions authored in Jiku and synced with mcp.kyosuke.dev."
				: "Jiku で記述した開発の進め方・標準ディレクトリ構成・品質保証・CI/CD プレイブックおよび開発規約（mcp.kyosuke.dev と単一ソース同期）。",
		lang,
		activeNav: "docs",
		modeLabel: "DOCS",
		bufferName: "kyosuke/docs",
		siteUrl: env.SITE_URL,
		canonicalPath: lang === "en" ? alternatePaths.en : alternatePaths.ja,
		alternatePaths,
		ogType: "website",
		mcpUrl: env.MCP_URL,
		bodyHtml: renderDocsIndexBody(lang, env),
	});
}

export function renderGuidelineReaderPage(
	guideline: GuidelineMetadata,
	lang: SupportedLang,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	return renderDocumentReaderShell({
		lang,
		activePath: `/docs/${lang}/${guideline.topic}`,
		sourcePath: guideline.sourcePath[lang],
		articleHtml: loadGuidelineHtml(guideline, lang),
		docTitle: guideline.title[lang],
		title: `${guideline.title[lang]} — kyosuke`,
		description: guideline.description[lang],
		modeLabel: guideline.category === "playbook" ? "PLAYBOOK" : "DOCS",
		langUrls: {
			ja: `/docs/ja/${guideline.topic}`,
			en: `/docs/en/${guideline.topic}`,
		},
		env,
	});
}

export function renderSetupReaderPage(
	setupGuide: SetupGuideMetadata,
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const setupLangQuery = lang === "en" ? "?lang=en" : "";
	return renderDocumentReaderShell({
		lang,
		activePath: `/docs/setup/${setupGuide.topic}${setupLangQuery}`,
		sourcePath: setupGuide.sourcePath,
		articleHtml: loadSetupHtml(setupGuide),
		docTitle: setupGuide.title,
		title: `${setupGuide.title} — kyosuke`,
		description: setupGuide.description[lang],
		modeLabel: "SETUP",
		langUrls: {
			ja: `/docs/setup/${setupGuide.topic}?lang=ja`,
			en: `/docs/setup/${setupGuide.topic}?lang=en`,
		},
		env,
	});
}
