import {
	type LocalizedText,
	PROFILE,
	type SupportedLang,
} from "../../data/profile";
import { escapeHtml } from "../../lib/html";
import { JIKU_CSS_HREF, JIKU_RUNTIME_HREF, STYLES_HREF } from "./assets";

export type ActiveNavSection = "home" | "about" | "products" | "work" | "docs";

export interface PageLayoutOptions {
	title: string;
	description: string;
	lang: SupportedLang;
	bodyHtml: string;
	/** Active primary navigation item */
	activeNav?: ActiveNavSection;
	/** Neovim statusline mode badge (e.g. NORMAL, WORKS, WORK, ABOUT, DOCS) */
	modeLabel?: string;
	/** Active buffer filename displayed in the top statusline */
	bufferName?: string;
	/** Optional language-specific URLs so clicking JA/EN navigates directly on doc pages */
	langUrls?: {
		ja: string;
		en: string;
	};
	/** Load Jiku stylesheet and interactive runtime script (document reader pages only) */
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

function renderLayoutScript(): string {
	return `<script>
		(function () {
			var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			var shortcutRoutes = { "0": "/", "1": "/about", "2": "/products", "3": "/work", "4": "/docs" };

			function applyLangState(lang) {
				document.documentElement.setAttribute("data-lang", lang);
				document.documentElement.setAttribute("lang", lang);
				try {
					localStorage.setItem("kyosuke-lang", lang);
				} catch (_) {}

				var jaBtn = document.getElementById("lang-ja");
				var enBtn = document.getElementById("lang-en");
				if (jaBtn) jaBtn.setAttribute("aria-pressed", String(lang === "ja"));
				if (enBtn) enBtn.setAttribute("aria-pressed", String(lang === "en"));

				document.querySelectorAll("[data-doc-slug]").forEach(function (el) {
					var slug = el.getAttribute("data-doc-slug");
					if (slug) {
						el.setAttribute("href", "/docs/" + lang + "/" + slug);
					}
				});
			}

			function toggleTheme() {
				var current = document.documentElement.getAttribute("data-theme") || "dark";
				var next = current === "dark" ? "light" : "dark";
				document.documentElement.setAttribute("data-theme", next);
				try {
					localStorage.setItem("kyosuke-theme", next);
				} catch (_) {}
			}

			var initialLang = document.documentElement.getAttribute("data-lang") || "ja";
			applyLangState(initialLang);

			document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
				btn.addEventListener("click", function () {
					var nextLang = btn.getAttribute("data-set-lang") || "ja";
					var targetHref = btn.getAttribute("data-lang-href");
					try {
						localStorage.setItem("kyosuke-lang", nextLang);
					} catch (_) {}
					if (targetHref) {
						window.location.href = targetHref;
						return;
					}
					applyLangState(nextLang);
				});
			});

			var themeToggle = document.getElementById("theme-toggle");
			if (themeToggle) {
				themeToggle.addEventListener("click", toggleTheme);
			}

			// Mobile menu drawer toggle
			var mobileBtn = document.getElementById("mobile-nav-toggle");
			var mobilePanel = document.getElementById("mobile-nav-panel");
			if (mobileBtn && mobilePanel) {
				mobileBtn.addEventListener("click", function () {
					var expanded = mobileBtn.getAttribute("aria-expanded") === "true";
					mobileBtn.setAttribute("aria-expanded", String(!expanded));
					if (expanded) {
						mobilePanel.setAttribute("hidden", "");
					} else {
						mobilePanel.removeAttribute("hidden");
					}
				});
			}

			// Hero terminal typing animation
			var typedTarget = document.getElementById("hero-typed-cmd");
			if (typedTarget) {
				var fullCommand = typedTarget.getAttribute("data-command") || "whoami --verbose";
				if (!prefersReducedMotion) {
					typedTarget.textContent = "";
					var charIndex = 0;
					var typeInterval = setInterval(function () {
						charIndex += 1;
						typedTarget.textContent = fullCommand.slice(0, charIndex);
						if (charIndex >= fullCommand.length) {
							clearInterval(typeInterval);
						}
					}, 38);
				}
			}

			// Accessible tab switcher (used for Hero terminal buffers)
			document.querySelectorAll("[data-tabs]").forEach(function (container) {
				var tabs = container.querySelectorAll('[role="tab"]');
				tabs.forEach(function (tab) {
					tab.addEventListener("click", function () {
						var panelId = tab.getAttribute("aria-controls");
						var cmdHint = tab.getAttribute("data-buffer-cmd");
						tabs.forEach(function (t) {
							t.setAttribute("aria-selected", String(t === tab));
						});
						container.querySelectorAll('[role="tabpanel"]').forEach(function (panel) {
							if (panel.id === panelId) {
								panel.removeAttribute("hidden");
								panel.classList.remove("buffer-animate");
								void panel.offsetWidth;
								panel.classList.add("buffer-animate");
							} else {
								panel.setAttribute("hidden", "");
							}
						});
						if (cmdHint && typedTarget) {
							typedTarget.textContent = cmdHint;
						}
					});
				});
			});

			// Product group filter on /products
			document.querySelectorAll("[data-filter-group]").forEach(function (group) {
				var buttons = group.querySelectorAll("[data-filter]");
				var targets = document.querySelectorAll("[data-filter-target]");
				buttons.forEach(function (btn) {
					btn.addEventListener("click", function () {
						var selected = btn.getAttribute("data-filter") || "all";
						buttons.forEach(function (b) {
							b.setAttribute("aria-pressed", String(b === btn));
						});
						targets.forEach(function (target) {
							var value = target.getAttribute("data-filter-target");
							if (selected === "all" || value === selected) {
								target.removeAttribute("hidden");
							} else {
								target.setAttribute("hidden", "");
							}
						});
					});
				});
			});

			// Copy buttons (email, snippets)
			document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
				btn.addEventListener("click", function () {
					var text = btn.getAttribute("data-copy-text") || "";
					if (!text || !navigator.clipboard) return;
					var original = btn.textContent || "copy";
					navigator.clipboard.writeText(text).then(function () {
						btn.textContent = "✓ copied";
						btn.classList.add("is-copied");
						setTimeout(function () {
							btn.textContent = original;
							btn.classList.remove("is-copied");
						}, 1600);
					}).catch(function () {});
				});
			});

			// Scroll reveal
			var revealNodes = document.querySelectorAll(".reveal");
			if ("IntersectionObserver" in window && !prefersReducedMotion) {
				var revealObserver = new IntersectionObserver(function (entries) {
					entries.forEach(function (entry) {
						if (entry.isIntersecting) {
							entry.target.classList.add("is-visible");
							revealObserver.unobserve(entry.target);
						}
					});
				}, { threshold: 0.04, rootMargin: "0px 0px -24px 0px" });
				revealNodes.forEach(function (node) {
					revealObserver.observe(node);
				});
			} else {
				revealNodes.forEach(function (node) {
					node.classList.add("is-visible");
				});
			}

			// Scroll statusline percentage
			var scrollPctEl = document.getElementById("scroll-percent");
			function updateScrollStatus() {
				var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
				var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
				if (scrollPctEl) {
					if (scrollTop <= 8) {
						scrollPctEl.textContent = "Top";
					} else if (maxScroll > 0 && scrollTop >= maxScroll - 8) {
						scrollPctEl.textContent = "Bot";
					} else if (maxScroll > 0) {
						scrollPctEl.textContent = Math.round((scrollTop / maxScroll) * 100) + "%";
					}
				}
			}
			window.addEventListener("scroll", updateScrollStatus, { passive: true });
			updateScrollStatus();

			// Subtle Neovim-style keyboard shortcuts (ignored while typing in inputs)
			document.addEventListener("keydown", function (e) {
				if (e.metaKey || e.ctrlKey || e.altKey) return;
				var tag = (e.target && e.target.tagName) || "";
				if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

				if (e.key === "t") {
					toggleTheme();
				} else if (e.key === "l") {
					var cur = document.documentElement.getAttribute("data-lang") || "ja";
					var nextBtn = document.getElementById(cur === "ja" ? "lang-en" : "lang-ja");
					if (nextBtn) nextBtn.click();
				} else if (shortcutRoutes[e.key]) {
					window.location.href = shortcutRoutes[e.key];
				}
			});
		})();
	</script>`;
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
		includeJikuAssets = false,
		extraScripts = "",
	} = options;
	const jaUrlAttr = langUrls
		? ` data-lang-href="${escapeHtml(langUrls.ja)}"`
		: "";
	const enUrlAttr = langUrls
		? ` data-lang-href="${escapeHtml(langUrls.en)}"`
		: "";
	const jikuStylesLink = includeJikuAssets
		? `\n\t<link rel="stylesheet" href="${JIKU_CSS_HREF}" />`
		: "";
	const jikuRuntimeScript = includeJikuAssets
		? `\n\t<script defer src="${JIKU_RUNTIME_HREF}"></script>`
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
	<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />${jikuStylesLink}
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
			<div class="footer-hints" aria-hidden="true">
				<span><span class="kbd">t</span> theme</span>
				<span><span class="kbd">l</span> lang</span>
				<span><span class="kbd">0</span>-<span class="kbd">4</span> pages</span>
			</div>
			<div class="footer-links">
				<a href="/work">work</a>
				<a href="/products">products</a>
				<a href="/docs">docs</a>
				<a href="${escapeHtml(PROFILE.links.github)}" target="_blank" rel="noopener noreferrer">github</a>
				<a href="${escapeHtml(PROFILE.links.mcp)}" target="_blank" rel="noopener noreferrer">mcp.kyosuke.dev</a>
			</div>
		</div>
	</footer>

	${renderLayoutScript()}${jikuRuntimeScript}
	${extraScripts}
</body>
</html>`;
}
