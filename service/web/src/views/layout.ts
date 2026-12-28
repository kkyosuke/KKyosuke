import type { SupportedLang } from "../../../shared/lang";
import {
	DEFAULT_MCP_URL,
	DEFAULT_SITE_URL,
	LEGAL_PATH,
	PRIVACY_PATH,
	SECURITY_PATH,
	TERMS_PATH,
} from "../config/constants";
import { PROFILE } from "../data/profile";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "../lib/html";
import {
	buildOgImagePath,
	renderSeoHeadTags,
	type SeoAlternatePaths,
	type SeoOgType,
} from "../lib/seo";
import {
	BOOT_JS_HREF,
	FAVICON_DATA_URI,
	JIKU_CSS_HREF,
	JIKU_RUNTIME_HREF,
	STYLES_HREF,
	VIM_APP_JS_HREF,
	VIM_INDEX_HREF,
} from "./assets";
import { renderVimPaletteHtml } from "./vim-palette";

export type ActiveNavSection =
	| "home"
	| "about"
	| "products"
	| "work"
	| "docs"
	| "none";

export interface PageLayoutOptions {
	title: string;
	description: string;
	lang: SupportedLang;
	bodyHtml: string;
	/** Active primary navigation item */
	activeNav?: ActiveNavSection;
	/** Neovim statusline mode badge (e.g. NORMAL, PRODUCTS, WORK, ABOUT, DOCS) */
	modeLabel?: string;
	/** Active buffer filename displayed in the top statusline */
	bufferName?: string;
	/** Optional language-specific URLs so clicking JA/EN navigates directly on doc pages */
	langUrls?: {
		ja: string;
		en: string;
	};
	/** Base URL for canonical, hreflang, and OGP tags */
	siteUrl?: string;
	/** Canonical path (omitted on non-indexable error pages such as 404) */
	canonicalPath?: string;
	/** Optional hreflang alternate paths (ja / en / x-default) */
	alternatePaths?: SeoAlternatePaths;
	/** Open Graph type */
	ogType?: SeoOgType;
	/** Optional custom OGP image path (defaults to dynamic /og.svg card) */
	ogImagePath?: string;
	/** Optional robots meta directive (e.g. "noindex, follow") */
	robots?: string;
	/** Optional Schema.org JSON-LD payload */
	jsonLd?: Record<string, unknown> | readonly Record<string, unknown>[];
	/** Base URL for the Remote Dev MCP server */
	mcpUrl?: string;
	/** Load pre-rendered Jiku renderer CSS and runtime JS (doc reader pages only) */
	includeJikuAssets?: boolean;
	/** Optional page-specific deferred external script tags rendered after shared layout script */
	extraScripts?: string;
}

interface NavItem {
	id: Exclude<ActiveNavSection, "home" | "none">;
	href: string;
	label: string;
	accent?: boolean;
}

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
	{ id: "about", href: "/about", label: "about" },
	{ id: "products", href: "/products", label: "products" },
	{ id: "work", href: "/work", label: "work", accent: true },
	{ id: "docs", href: "/docs", label: "docs" },
] as const;

function renderNavLinks(
	activeNav: ActiveNavSection,
	variant: "desktop" | "mobile",
): string {
	return PRIMARY_NAV_ITEMS.map((item) => {
		const classes = [
			activeNav === item.id ? "is-active" : "",
			item.accent ? "nav-work" : "",
		]
			.filter(Boolean)
			.join(" ");
		const classAttr = classes ? ` class="${classes}"` : "";
		const currentAttr = activeNav === item.id ? ' aria-current="page"' : "";
		const idAttr = variant === "desktop" ? ` id="nav-${item.id}"` : "";
		return `<li><a href="${item.href}"${idAttr}${classAttr}${currentAttr}>${item.label}</a></li>`;
	}).join("\n");
}

function renderBranchPopoverHtml(): string {
	return `
			<div id="branch-popover" class="branch-popover" role="dialog" aria-label="Git repository status" hidden>
				<div class="branch-pop-head">
					<span>On branch main</span>
					<span id="branch-pop-scheme">graphite-dark</span>
				</div>
				<div class="branch-pop-meta">
					<span>nothing to commit, working tree clean</span>
					<span>status: ● open_for_work · Tokyo</span>
					<span id="branch-pop-sound">sound: OFF (:sound)</span>
				</div>
				<div class="branch-pop-actions">
					<button type="button" class="branch-pop-btn" data-playful-action="arcade">:arcade 🕹️</button>
					<button type="button" class="branch-pop-btn" data-playful-action="usagi">:usagi 🐇</button>
					<button type="button" class="branch-pop-btn" data-playful-action="colorscheme">:cs ◐</button>
					<button type="button" class="branch-pop-btn" data-playful-action="sound">:sound ♫</button>
				</div>
			</div>`;
}

function renderSiteHeader(options: {
	activeNav: ActiveNavSection;
	modeLabel: string;
	bufferName: string;
	lang: SupportedLang;
	jaUrlAttr: string;
	enUrlAttr: string;
}): string {
	const { activeNav, modeLabel, bufferName, lang, jaUrlAttr, enUrlAttr } =
		options;
	return `
	<header class="site-header">
		<div class="container header-inner">
			<div class="brand-wrap">
				<a href="/" class="brand" id="nav-brand">
					<span class="mode-badge" id="status-mode">${escapeHtml(modeLabel)}</span>
					<span class="brand-file">${escapeHtml(bufferName)}</span>
				</a>
				<button
					type="button"
					class="brand-branch"
					id="branch-btn"
					aria-haspopup="dialog"
					aria-expanded="false"
					aria-controls="branch-popover"
					title="git status &amp; playful shortcuts"
				>main</button>
				${renderBranchPopoverHtml()}
			</div>

			<nav aria-label="Primary">
				<ul class="nav-links">
					${renderNavLinks(activeNav, "desktop")}
				</ul>
			</nav>

			<div class="header-controls">
				<span class="scroll-percent" id="scroll-percent" aria-hidden="true">Top</span>

				<div class="lang-switch" role="group" aria-label="Language switch">
					<button
						type="button"
						class="lang-btn"
						id="lang-ja"
						data-set-lang="ja"${jaUrlAttr}
						aria-pressed="${lang === "ja" ? "true" : "false"}"
					>JA</button>
					<button
						type="button"
						class="lang-btn"
						id="lang-en"
						data-set-lang="en"${enUrlAttr}
						aria-pressed="${lang === "en" ? "true" : "false"}"
					>EN</button>
				</div>

				<button
					type="button"
					class="theme-btn"
					id="theme-toggle"
					aria-label="Toggle color theme"
					title="Toggle dark / light (t) · Shift+Click to cycle 5 Neovim colorschemes (:cs)"
				>◐</button>

				<button
					type="button"
					class="theme-btn keymap-btn"
					id="which-key-toggle"
					aria-label="Open keyboard shortcuts and Vim commands"
					aria-haspopup="dialog"
					aria-controls="vim-whichkey"
					title="Keyboard shortcuts &amp; Vim commands (shortcut: ?)"
				>?</button>

				<button
					type="button"
					class="mobile-nav-btn"
					id="mobile-nav-toggle"
					aria-label="Toggle navigation menu"
					aria-controls="mobile-nav-panel"
					aria-expanded="false"
				>≡</button>
			</div>
		</div>

		<nav id="mobile-nav-panel" class="mobile-nav-panel" aria-label="Mobile navigation" hidden>
			<div class="container">
				<ul class="mobile-nav-links">
					<li><a href="/"${activeNav === "home" ? ' class="is-active" aria-current="page"' : ""}>home</a></li>
					${renderNavLinks(activeNav, "mobile")}
				</ul>
			</div>
		</nav>

		<div class="header-progress-track" aria-hidden="true">
			<div class="header-progress-bar" id="reading-progress"></div>
		</div>
	</header>`;
}

function renderSiteFooter(mcpUrl: string): string {
	return `
	<footer class="site-footer">
		<div class="container footer-inner">
			<div>© ${new Date().getFullYear()} ${escapeHtml(PROFILE.tradeName)} · ${escapeHtml(PROFILE.name)} (${escapeHtml(PROFILE.handle)})</div>
			<div class="footer-hints">
				<button type="button" class="footer-hint-btn" data-open-palette="command"><span class="kbd">:</span> cmd</button>
				<button type="button" class="footer-hint-btn" data-open-palette="find"><span class="kbd">⌘K</span> find</button>
				<button type="button" class="footer-hint-btn" data-open-inpage-search="true"><span class="kbd">/</span> search</button>
				<button type="button" class="footer-hint-btn" data-open-flash="true"><span class="kbd">f</span> flash</button>
				<button type="button" class="footer-hint-btn" data-open-whichkey="true"><span class="kbd">?</span> keys</button>
			</div>
			<div class="footer-links">
				<a href="/about">about</a>
				<a href="/products">products</a>
				<a href="/work">work</a>
				<a href="/docs">docs</a>
				<a href="${LEGAL_PATH}">legal</a>
				<a href="${TERMS_PATH}">terms</a>
				<a href="${PRIVACY_PATH}">privacy</a>
				<a href="${SECURITY_PATH}">security</a>
				<a href="${escapeHtml(PROFILE.links.github)}"${EXTERNAL_LINK_ATTRS}>github</a>
				<a href="${escapeHtml(mcpUrl)}"${EXTERNAL_LINK_ATTRS}>${escapeHtml(PROFILE.mcpDomain)}</a>
			</div>
		</div>
	</footer>`;
}

function renderLayoutSeoTags(options: PageLayoutOptions): string {
	const modeLabel = options.modeLabel ?? "NORMAL";
	const bufferName = options.bufferName ?? PROFILE.domain;
	const resolvedOgImagePath =
		options.ogImagePath ??
		buildOgImagePath({
			title: options.title,
			subtitle: options.description,
			badge: modeLabel,
			pathLabel: options.canonicalPath ?? bufferName,
		});
	return renderSeoHeadTags({
		title: options.title,
		description: options.description,
		lang: options.lang,
		siteUrl: options.siteUrl ?? DEFAULT_SITE_URL,
		canonicalPath: options.canonicalPath,
		alternatePaths: options.alternatePaths,
		ogType: options.ogType ?? "website",
		ogImagePath: resolvedOgImagePath,
		robots: options.robots,
		siteName: PROFILE.domain,
		jsonLd: options.jsonLd,
	});
}

export function renderLayout(options: PageLayoutOptions): string {
	const {
		title,
		description,
		lang,
		bodyHtml,
		activeNav = "home",
		modeLabel = "NORMAL",
		bufferName = PROFILE.domain,
		langUrls,
		mcpUrl = DEFAULT_MCP_URL,
		includeJikuAssets = false,
		extraScripts = "",
	} = options;
	const jaUrlAttr = langUrls
		? ` data-lang-href="${escapeHtml(langUrls.ja)}"`
		: "";
	const enUrlAttr = langUrls
		? ` data-lang-href="${escapeHtml(langUrls.en)}"`
		: "";
	const docRouteAttr = langUrls ? ' data-doc-route="true"' : "";
	const jikuStylesheetTag = includeJikuAssets
		? `\n\t<link rel="stylesheet" href="${JIKU_CSS_HREF}" />`
		: "";
	const jikuRuntimeTag = includeJikuAssets
		? `\n\t<script defer src="${JIKU_RUNTIME_HREF}"></script>`
		: "";
	const seoHeadTags = renderLayoutSeoTags(options);

	return `<!DOCTYPE html>
<html lang="${lang}" data-lang="${lang}" data-theme="dark"${docRouteAttr}>
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<meta name="view-transition" content="same-origin" />
	<title>${escapeHtml(title)}</title>
	<meta name="description" content="${escapeHtml(description)}" />
${seoHeadTags}
	<link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
	<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
	<link rel="stylesheet" href="${STYLES_HREF}" />${jikuStylesheetTag}
	<script src="${BOOT_JS_HREF}"></script>
</head>
<body>
	<a class="skip-link" href="#main-content">Skip to content</a>

	${renderSiteHeader({ activeNav, modeLabel, bufferName, lang, jaUrlAttr, enUrlAttr })}

	<main id="main-content">
		${bodyHtml}
	</main>

	${renderSiteFooter(mcpUrl)}

	${renderVimPaletteHtml(VIM_INDEX_HREF)}
	<script defer src="${VIM_APP_JS_HREF}"></script>
	${extraScripts}${jikuRuntimeTag}
</body>
</html>`;
}
