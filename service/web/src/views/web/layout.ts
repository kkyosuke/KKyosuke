import {
	type LocalizedText,
	PROFILE,
	type SupportedLang,
} from "../../data/profile";
import { escapeHtml } from "../../lib/markdown";
import { STYLES_HREF } from "./assets";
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

export function renderBilingual(text: LocalizedText, tag = "span"): string {
	return `<${tag} data-i18n="ja">${escapeHtml(text.ja)}</${tag}><${tag} data-i18n="en">${escapeHtml(text.en)}</${tag}>`;
}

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

export function renderLayout(options: PageLayoutOptions): string {
	const {
		title,
		description,
		lang,
		bodyHtml,
		activeNav = "home",
		modeLabel = "NORMAL",
		bufferName = "kyosuke.dev",
		langUrls,
		extraScripts = "",
	} = options;
	const jaUrlAttr = langUrls
		? ` data-lang-href="${escapeHtml(langUrls.ja)}"`
		: "";
	const enUrlAttr = langUrls
		? ` data-lang-href="${escapeHtml(langUrls.en)}"`
		: "";

	return `<!DOCTYPE html>
<html lang="${lang}" data-lang="${lang}" data-theme="dark">
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>${escapeHtml(title)}</title>
	<meta name="description" content="${escapeHtml(description)}" />
	<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230d0f0e'/%3E%3Crect x='1.5' y='1.5' width='29' height='29' rx='4.5' fill='none' stroke='%2357c596' stroke-opacity='0.5'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' fill='%2357c596' font-family='monospace' font-weight='700' font-size='16'%3E%3E_%3C/text%3E%3C/svg%3E" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
	<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
	<link rel="stylesheet" href="${STYLES_HREF}" />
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
	</header>

	<main id="main-content">
		${bodyHtml}
	</main>

	<footer class="site-footer">
		<div class="container footer-inner">
			<div>© ${new Date().getFullYear()} ${escapeHtml(PROFILE.name)} (${escapeHtml(PROFILE.handle)})</div>
			<div class="footer-hints">
				<button type="button" class="footer-hint-btn" data-open-palette="command"><span class="kbd">:</span> cmd</button>
				<button type="button" class="footer-hint-btn" data-open-palette="find"><span class="kbd">/</span> find</button>
				<span aria-hidden="true"><span class="kbd">t</span> theme</span>
				<span aria-hidden="true"><span class="kbd">l</span> lang</span>
				<span aria-hidden="true"><span class="kbd">0</span>-<span class="kbd">4</span> pages</span>
			</div>
			<div class="footer-links">
				<a href="/about">about</a>
				<a href="/products">products</a>
				<a href="/work">work</a>
				<a href="/docs">docs</a>
				<a href="${escapeHtml(PROFILE.links.github)}" target="_blank" rel="noopener noreferrer">github</a>
				<a href="${escapeHtml(PROFILE.links.mcp)}" target="_blank" rel="noopener noreferrer">mcp.kyosuke.dev</a>
			</div>
		</div>
	</footer>

	${renderVimPaletteHtml()}
	${renderVimClientScript()}
	${extraScripts}
</body>
</html>`;
}
