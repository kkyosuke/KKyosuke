import {
	type GuidelineDocEntry,
	getGuidelinesByCategory,
	SETUP_DOCS,
	type SetupDocEntry,
} from "../../data/docs";
import { PROFILE, type SupportedLang } from "../../data/profile";
import { escapeHtml } from "../../lib/html";
import { renderBilingual, renderLayout } from "./layout";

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

function renderSidebar(lang: SupportedLang, activePath: string): string {
	const playbookItems = getGuidelinesByCategory("playbook").map((doc) => ({
		href: `/docs/${lang}/${doc.slug}`,
		label: doc.title[lang],
	}));
	const rulesItems = getGuidelinesByCategory("rules").map((doc) => ({
		href: `/docs/${lang}/${doc.slug}`,
		label: doc.title[lang],
	}));
	const codeItems = getGuidelinesByCategory("code").map((doc) => ({
		href: `/docs/${lang}/${doc.slug}`,
		label: doc.title[lang],
	}));
	const setupLangQuery = lang === "en" ? "?lang=en" : "";
	const setupItems = SETUP_DOCS.map((setup) => ({
		href: `/docs/setup/${setup.slug}${setupLangQuery}`,
		label: setup.title,
	}));

	return `
		<aside class="reader-sidebar" aria-label="Document navigation">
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
		</aside>
	`;
}

function renderDocCard(
	doc: GuidelineDocEntry,
	lang: SupportedLang,
	featured = false,
): string {
	const cls = featured ? "doc-card doc-card-featured" : "doc-card";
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
}

function renderMcpSyncPanel(): string {
	const oneLiner = `curl -fsSL ${PROFILE.links.mcp}/install.sh | sh`;
	const mcpEndpoint = PROFILE.links.mcpEndpoint;

	return `
		<div class="mcp-sync-panel" id="mcp-sync">
			<div class="panel-bar">
				<span class="mono">mcp.kyosuke.dev — Universal AI Sync</span>
				<span class="term-badge">● Streamable HTTP</span>
			</div>
			<div class="mcp-sync-body">
				<p class="mcp-sync-lead">
					<span data-i18n="ja">同じプレイブックと標準ディレクトリ構成を <strong>Personal MCP（mcp.kyosuke.dev）</strong> から配信しています。Antigravity・Claude Code・Codex CLI はワンライナー 1 発で導入でき、Cursor や Claude Desktop など任意の MCP クライアントからも同じ進め方・ディレクトリ構成を自動適用できます。</span>
					<span data-i18n="en">The exact same playbook and directory blueprints are served live via <strong>Personal MCP (mcp.kyosuke.dev)</strong>. Install in one command for Antigravity, Claude Code, and Codex CLI, or connect any Streamable HTTP MCP client (Cursor, Windsurf, Claude Desktop).</span>
				</p>

				<div class="mcp-cmd-grid">
					<div class="mcp-cmd-box">
						<div class="mcp-cmd-head">
							<span class="meta-label">ONE-LINER (AGY / CLAUDE CODE / CODEX)</span>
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
				</div>

				<div class="mcp-tool-chips" aria-label="MCP Tools and Prompts">
					<span class="tag">tool: get_development_playbook</span>
					<span class="tag">tool: get_project_blueprint</span>
					<span class="tag">prompt: bootstrap-project</span>
					<span class="tag">prompt: plan-feature</span>
					<span class="tag">resource: kyosuke://playbook/{ja,en}</span>
					<span class="tag">resource: kyosuke://blueprints/*</span>
				</div>
			</div>
		</div>`;
}

export function renderDocsIndexPage(lang: SupportedLang = "ja"): string {
	const playbookHtml = getGuidelinesByCategory("playbook")
		.map((doc) => renderDocCard(doc, lang, true))
		.join("\n");
	const rulesHtml = getGuidelinesByCategory("rules")
		.map((doc) => renderDocCard(doc, lang))
		.join("\n");
	const codeHtml = getGuidelinesByCategory("code")
		.map((doc) => renderDocCard(doc, lang))
		.join("\n");

	const setupLangQuery = lang === "en" ? "?lang=en" : "";
	const setupHtml = SETUP_DOCS.map(
		(setup) => `
			<a class="setup-card" href="/docs/setup/${escapeHtml(setup.slug)}${setupLangQuery}">
				<span class="setup-card-title">${escapeHtml(setup.title)}</span>
				<p class="setup-card-desc">${renderBilingual(setup.summary)}</p>
			</a>`,
	).join("\n");

	const bodyHtml = `
		<section class="page-hero">
			<div class="container">
				<p class="section-cmd"><span class="section-cmd-dim">$</span> tree ./docs/playbook ./docs/rules ./docs/code ./setup</p>
				<h1 class="page-title">
					<span data-i18n="ja">Engineering Handbook &amp; Playbook</span>
					<span data-i18n="en">Engineering Handbook &amp; Playbook</span>
				</h1>
				<p class="page-lead">
					<span data-i18n="ja">Web SaaS・業務アプリ・CLI・OSS 開発の実戦から抽出した kyosuke 標準の「開発の進め方」「ディレクトリ構成」「品質保証」「CI/CD」と開発規約を <strong>Jiku</strong> で構造化管理し、Jiku 公式レンダラーで公開しています。すべて Personal MCP（mcp.kyosuke.dev）と単一ソースで同期されています。</span>
					<span data-i18n="en">kyosuke's engineering playbook, standard directory blueprints, QA/CI rules, and Git conventions authored in <strong>Jiku</strong> and rendered with Jiku's official renderer — synced from the exact same source as mcp.kyosuke.dev.</span>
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

				${renderMcpSyncPanel()}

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
		bodyHtml,
	});
}

export function renderGuidelineReaderPage(
	doc: GuidelineDocEntry,
	lang: SupportedLang,
): string {
	const activePath = `/docs/${lang}/${doc.slug}`;
	const docsHref = lang === "en" ? "/docs?lang=en" : "/docs";
	const githubUrl = `${PROFILE.links.repo}/blob/main/${doc.githubPath[lang]}`;

	const bodyHtml = `
		<div class="container reader-layout">
			${renderSidebar(lang, activePath)}
			<article class="reader-article reader-article-jiku">
				<div class="reader-toolbar">
					<span>${escapeHtml(doc.githubPath[lang])}</span>
					<div class="reader-toolbar-links">
						<a href="${docsHref}">${lang === "en" ? "← All Docs" : "← ドキュメント一覧"}</a>
						<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub (.jiku) ↗</a>
					</div>
				</div>
				${doc.html[lang]}
			</article>
		</div>
	`;

	return renderLayout({
		title: `${doc.title[lang]} — kyosuke`,
		description: doc.summary[lang],
		lang,
		activeNav: "docs",
		modeLabel: doc.category === "playbook" ? "PLAYBOOK" : "DOCS",
		bufferName: doc.githubPath[lang],
		bodyHtml,
		includeJikuAssets: true,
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
	const setupLangQuery = lang === "en" ? "?lang=en" : "";
	const activePath = `/docs/setup/${setup.slug}${setupLangQuery}`;
	const docsHref = lang === "en" ? "/docs?lang=en" : "/docs";
	const githubUrl = `${PROFILE.links.repo}/blob/main/${setup.githubPath}`;

	const bodyHtml = `
		<div class="container reader-layout">
			${renderSidebar(lang, activePath)}
			<article class="reader-article reader-article-jiku">
				<div class="reader-toolbar">
					<span>${escapeHtml(setup.githubPath)}</span>
					<div class="reader-toolbar-links">
						<a href="${docsHref}">${lang === "en" ? "← All Docs" : "← ドキュメント一覧"}</a>
						<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub (.jiku) ↗</a>
					</div>
				</div>
				${setup.html}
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
		includeJikuAssets: true,
		langUrls: {
			ja: `/docs/setup/${setup.slug}?lang=ja`,
			en: `/docs/setup/${setup.slug}?lang=en`,
		},
	});
}
