import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { joinUrlPath } from "../../../shared/url";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import {
	type GuidelineMetadata,
	getGuidelinesByCategory,
	loadGuidelineMarkdown,
	loadSetupMarkdown,
	SETUP_CATALOG,
	type SetupGuideMetadata,
} from "../data/docs";
import { PROFILE } from "../data/profile";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "../lib/html";
import { renderMarkdown } from "../lib/markdown";
import { renderBilingual, renderGuidelineCards } from "./components";
import { renderLayout } from "./layout";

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

function renderMcpSyncPanel(env: ResolvedWebEnv): string {
	const oneLiner = `curl -fsSL ${joinUrlPath(env.MCP_URL, "/install.sh")} | sh`;
	const mcpEndpoint = joinUrlPath(env.MCP_URL, "/mcp");

	return `
		<div class="mcp-sync-panel" id="mcp-sync">
			<div class="panel-bar">
				<span class="mono">${escapeHtml(PROFILE.mcpDomain)} — Universal AI Sync</span>
				<span class="term-badge">● Streamable HTTP</span>
			</div>
			<div class="mcp-sync-body">
				<p class="mcp-sync-lead">
					<span data-i18n="ja">同じプレイブックと標準ディレクトリ構成を <strong>Personal MCP（${escapeHtml(PROFILE.mcpDomain)}）</strong> から配信しています。Antigravity・Claude Code・Codex CLI はワンライナー 1 発で導入でき、Cursor や Claude Desktop など任意の MCP クライアントからも同じ進め方・ディレクトリ構成を自動適用できます。</span>
					<span data-i18n="en">The exact same playbook and directory blueprints are served live via <strong>Personal MCP (${escapeHtml(PROFILE.mcpDomain)})</strong>. Install in one command for Antigravity, Claude Code, and Codex CLI, or connect any Streamable HTTP MCP client (Cursor, Windsurf, Claude Desktop).</span>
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

function renderDocumentReaderShell(options: {
	lang: SupportedLang;
	activePath: string;
	sourcePath: string;
	articleHtml: string;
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
		title,
		description,
		modeLabel,
		langUrls,
		env,
	} = options;
	const docsHref = lang === "en" ? "/docs?lang=en" : "/docs";
	const githubUrl = `${PROFILE.links.repo}/blob/main/${sourcePath}`;

	const bodyHtml = `
		<div class="container reader-layout">
			${renderSidebar(lang, activePath)}
			<article class="reader-article">
				<div class="reader-toolbar">
					<span>${escapeHtml(sourcePath)}</span>
					<div class="reader-toolbar-links">
						<a href="${docsHref}">${lang === "en" ? "← All Docs" : "← ドキュメント一覧"}</a>
						<a href="${escapeHtml(githubUrl)}"${EXTERNAL_LINK_ATTRS}>GitHub ↗</a>
					</div>
				</div>
				<div class="prose">
					${articleHtml}
				</div>
			</article>
		</div>
	`;

	return renderLayout({
		title,
		description,
		lang,
		activeNav: "docs",
		modeLabel,
		bufferName: sourcePath,
		mcpUrl: env.MCP_URL,
		bodyHtml,
		langUrls,
	});
}

export function renderDocsIndexPage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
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

	const bodyHtml = `
		<section class="page-hero">
			<div class="container">
				<p class="section-cmd"><span class="section-cmd-dim">$</span> tree ./docs/playbook ./docs/rules ./docs/code ./setup</p>
				<h1 class="page-title">
					<span data-i18n="ja">Engineering Handbook &amp; Playbook</span>
					<span data-i18n="en">Engineering Handbook &amp; Playbook</span>
				</h1>
				<p class="page-lead">
					<span data-i18n="ja">Web SaaS・業務アプリ・CLI・OSS 開発の実戦から抽出した kyosuke 標準の「開発の進め方」「ディレクトリ構成」「品質保証」「CI/CD」と開発規約を公開しています。すべて Personal MCP（${escapeHtml(PROFILE.mcpDomain)}）と単一ソースで同期されています。</span>
					<span data-i18n="en">kyosuke's engineering playbook, standard directory blueprints, QA/CI rules, and Git conventions distilled from production systems — synced from the same Markdown source as ${escapeHtml(PROFILE.mcpDomain)}.</span>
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

	return renderLayout({
		title:
			lang === "en"
				? "Engineering Handbook & Playbook — kyosuke"
				: "開発プレイブック・開発規約 — kyosuke",
		description:
			lang === "en"
				? "kyosuke's development playbook (workflow, directory blueprints, testing, CI/CD), coding rules, and Git conventions synced with mcp.kyosuke.dev."
				: "開発の進め方・標準ディレクトリ構成・品質保証・CI/CD プレイブックおよび開発規約（mcp.kyosuke.dev と単一ソース同期）。",
		lang,
		activeNav: "docs",
		modeLabel: "DOCS",
		bufferName: "kyosuke/docs",
		mcpUrl: env.MCP_URL,
		bodyHtml,
	});
}

export function renderGuidelineReaderPage(
	guideline: GuidelineMetadata,
	lang: SupportedLang,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const markdown = loadGuidelineMarkdown(guideline, lang);
	return renderDocumentReaderShell({
		lang,
		activePath: `/docs/${lang}/${guideline.topic}`,
		sourcePath: guideline.sourcePath[lang],
		articleHtml: renderMarkdown(markdown, { docLang: lang }),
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
	const markdown = loadSetupMarkdown(setupGuide);
	return renderDocumentReaderShell({
		lang,
		activePath: `/docs/setup/${setupGuide.topic}${setupLangQuery}`,
		sourcePath: setupGuide.sourcePath,
		articleHtml: renderMarkdown(markdown),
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
