import type { SupportedLang } from "../../../shared/lang";
import { DEFAULT_MCP_URL } from "../config/constants";
import { PROFILE } from "../data/profile";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "../lib/html";
import {
	FAVICON_DATA_URI,
	JIKU_CSS_HREF,
	JIKU_RUNTIME_HREF,
	STYLES_HREF,
} from "./assets";
import { renderVimPaletteHtml } from "./vim-palette";
import { renderVimClientScript } from "./vim-script";

export type ActiveNavSection = "home" | "about" | "products" | "work" | "docs";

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
	/** Base URL for the Remote Dev MCP server */
	mcpUrl?: string;
	/** Load pre-rendered Jiku renderer CSS and runtime JS (doc reader pages only) */
	includeJikuAssets?: boolean;
	/** Optional page-specific inline scripts rendered after shared layout script */
	extraScripts?: string;
}

interface NavItem {
	id: Exclude<ActiveNavSection, "home">;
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
			<a href="/" class="brand" id="nav-brand">
				<span class="mode-badge" id="status-mode">${escapeHtml(modeLabel)}</span>
				<span class="brand-file">${escapeHtml(bufferName)}</span>
				<span class="brand-branch">main</span>
			</a>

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
					title="Toggle dark / light theme (shortcut: t)"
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
			<div>© ${new Date().getFullYear()} ${escapeHtml(PROFILE.name)} (${escapeHtml(PROFILE.handle)})</div>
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
				<a href="${escapeHtml(PROFILE.links.github)}"${EXTERNAL_LINK_ATTRS}>github</a>
				<a href="${escapeHtml(mcpUrl)}"${EXTERNAL_LINK_ATTRS}>${escapeHtml(PROFILE.mcpDomain)}</a>
			</div>
		</div>
	</footer>`;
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
	const jikuStylesheetTag = includeJikuAssets
		? `\n\t<link rel="stylesheet" href="${JIKU_CSS_HREF}" />`
		: "";
	const jikuRuntimeTag = includeJikuAssets
		? `\n\t<script defer src="${JIKU_RUNTIME_HREF}"></script>`
		: "";

	return `<!DOCTYPE html>
<html lang="${lang}" data-lang="${lang}" data-theme="dark">
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<meta name="view-transition" content="same-origin" />
	<title>${escapeHtml(title)}</title>
	<meta name="description" content="${escapeHtml(description)}" />
	<link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
	<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
	<link rel="stylesheet" href="${STYLES_HREF}" />${jikuStylesheetTag}
	<script>
		(function () {
			try {
				document.documentElement.classList.add("js-ready");
				var savedTheme = localStorage.getItem("kyosuke-theme");
				var theme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : "dark";
				document.documentElement.setAttribute("data-theme", theme);

				var params = new URLSearchParams(window.location.search);
				var paramLang = params.get("lang");
				var hasDocRoute = ${langUrls ? "true" : "false"};
				if (!hasDocRoute) {
					var savedLang = localStorage.getItem("kyosuke-lang");
					var effectiveLang = paramLang === "en" || paramLang === "ja"
						? paramLang
						: (savedLang === "en" || savedLang === "ja" ? savedLang : "${lang}");
					document.documentElement.setAttribute("data-lang", effectiveLang);
					document.documentElement.setAttribute("lang", effectiveLang);
				}
			} catch (_) {}
		})();
	</script>
</head>
<body>
	<a class="skip-link" href="#main-content">Skip to content</a>

	${renderSiteHeader({ activeNav, modeLabel, bufferName, lang, jaUrlAttr, enUrlAttr })}

	<main id="main-content">
		${bodyHtml}
	</main>

	${renderSiteFooter(mcpUrl)}

	${renderVimPaletteHtml()}
	${renderVimClientScript()}
	${extraScripts}${jikuRuntimeTag}
</body>
</html>`;
}
