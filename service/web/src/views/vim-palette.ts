import type { LocalizedText, SupportedLang } from "../../../shared/lang";
import { LEGAL_PATH } from "../config/constants";
import {
	GUIDELINE_CATALOG,
	loadGuidelineHtml,
	loadSetupHtml,
	SETUP_CATALOG,
} from "../data/docs";
import { LEGAL_DOCUMENTS, LEGAL_OPERATOR } from "../data/legal";
import { PRODUCTS } from "../data/products";
import { PROFILE } from "../data/profile";
import { extractJikuSections } from "../lib/doc-index";
import { escapeHtml } from "../lib/html";

export interface VimPaletteEntry {
	id: string;
	path: LocalizedText;
	badge: LocalizedText;
	title: LocalizedText;
	summary: LocalizedText;
	meta?: string;
	href?: string;
	docSlug?: string;
	external?: boolean;
	command?: string;
}

export interface VimGrepEntry {
	lang?: SupportedLang;
	path: string;
	section: string;
	badge: string;
	title: string;
	snippet: string;
	href: string;
}

const CORE_PAGE_ENTRIES: readonly VimPaletteEntry[] = [
	{
		id: "page-home",
		path: { ja: PROFILE.domain, en: PROFILE.domain },
		badge: { ja: "ページ", en: "Page" },
		title: { ja: "ホーム (Hub)", en: "Home (Hub)" },
		summary: PROFILE.heroLead,
		meta: "shortcut: 0 · :home",
		href: "/",
		command: "home",
	},
	{
		id: "page-about",
		path: { ja: "kyosuke/about.md", en: "kyosuke/about.md" },
		badge: { ja: "ページ", en: "Page" },
		title: { ja: "私について・スタンス", en: "About & Philosophy" },
		summary: PROFILE.heroHeadline,
		meta: "shortcut: 1 · :about",
		href: "/about",
		command: "about",
	},
	{
		id: "page-products",
		path: { ja: "kyosuke/products.ts", en: "kyosuke/products.ts" },
		badge: { ja: "ページ", en: "Page" },
		title: { ja: "サービス・制作物一覧", en: "Services & Products" },
		summary: {
			ja: "自社 AccelHack のプロダクトと個人開発の Rust 製ツール・インディーゲーム一覧。",
			en: "In-house AccelHack products alongside personal Rust developer tools and indie games.",
		},
		meta: "shortcut: 2 · :products",
		href: "/products",
		command: "products",
	},
	{
		id: "page-work",
		path: { ja: "kyosuke/work.md", en: "kyosuke/work.md" },
		badge: { ja: "受付中", en: "Open" },
		title: {
			ja: "お仕事のご相談（開発・IT顧問・AI勉強会）",
			en: "Work With Me (Dev, Advisory & AI Workshops)",
		},
		summary: PROFILE.availability.short,
		meta: "shortcut: 3 · :work",
		href: "/work",
		command: "work",
	},
	{
		id: "page-docs",
		path: { ja: "kyosuke/docs", en: "kyosuke/docs" },
		badge: { ja: "ページ", en: "Page" },
		title: { ja: "開発規約・ドキュメント", en: "Engineering Handbook & Docs" },
		summary: {
			ja: "コミット・Issue・PR・レビュー・実装・ドキュメント規約および環境構築メモ。",
			en: "Public engineering conventions and personal environment setup notes.",
		},
		meta: "shortcut: 4 · :docs",
		href: "/docs",
		command: "docs",
	},
];

const LEGAL_PAGE_ENTRIES: readonly VimPaletteEntry[] = [
	{
		id: "page-legal",
		path: { ja: "legal/index.md", en: "legal/index.md" },
		badge: { ja: "法務", en: "Legal" },
		title: {
			ja: "利用規約・ポリシー一覧 (Legal)",
			en: "Legal, Policies & Security Hub",
		},
		summary: {
			ja: `${LEGAL_OPERATOR.tradeName} が提供する各種サービスの利用規約・プライバシーポリシー・セキュリティ報告窓口。`,
			en: `Shared Terms of Service, Privacy Policy, and Security Disclosure for ${LEGAL_OPERATOR.tradeName}.`,
		},
		meta: `:legal · ${LEGAL_OPERATOR.tradeName}`,
		href: LEGAL_PATH,
		command: "legal",
	},
	...LEGAL_DOCUMENTS.map((doc) => ({
		id: `legal-${doc.id}`,
		path: { ja: doc.bufferName, en: doc.bufferName },
		badge:
			doc.id === "security"
				? { ja: "セキュリティ", en: "Security" }
				: { ja: "法務", en: "Legal" },
		title: doc.title,
		summary: doc.summary,
		meta: `:${doc.id} · ${LEGAL_OPERATOR.tradeName}`,
		href: doc.path,
		command: doc.id,
	})),
];

const EXTERNAL_ENTRIES: readonly VimPaletteEntry[] = [
	{
		id: "ext-mcp",
		path: { ja: PROFILE.mcpDomain, en: PROFILE.mcpDomain },
		badge: { ja: "外部", en: "MCP" },
		title: { ja: "Remote Dev MCP", en: "Remote Dev MCP" },
		summary: {
			ja: "開発プレイブック・標準ディレクトリ構成・開発規約・ワークフロープロンプトを配信するリモート MCP サーバー。",
			en: "Remote MCP serving development playbooks, directory blueprints, guidelines, and workflow prompts.",
		},
		meta: ":mcp · external",
		href: PROFILE.links.mcp,
		external: true,
		command: "mcp",
	},
	{
		id: "ext-github",
		path: { ja: "github.com/kkyosuke", en: "github.com/kkyosuke" },
		badge: { ja: "外部", en: "GitHub" },
		title: { ja: "GitHub (@kkyosuke)", en: "GitHub (@kkyosuke)" },
		summary: {
			ja: "公開リポジトリ・OSS・Rust CLI・モノレポソースコード。",
			en: "Open-source repositories, Rust CLIs, and public source code.",
		},
		meta: ":github · external",
		href: PROFILE.links.github,
		external: true,
		command: "github",
	},
];

/**
 * Build the complete searchable index for the hidden `:` / `⌘K` Vim palette
 * directly from site data sources so links and summaries never drift.
 */
export function buildVimPaletteEntries(): readonly VimPaletteEntry[] {
	const productEntries: VimPaletteEntry[] = PRODUCTS.map((product) => ({
		id: `product-${product.slug}`,
		path: {
			ja: `products/${product.slug}.md`,
			en: `products/${product.slug}.md`,
		},
		badge: product.categoryLabel,
		title: { ja: product.name, en: product.name },
		summary: product.tagline,
		meta: product.stack.slice(0, 4).join(" · "),
		href: `/products/${product.slug}`,
		command: product.slug,
	}));

	const guidelineEntries: VimPaletteEntry[] = GUIDELINE_CATALOG.map((doc) => ({
		id: `doc-${doc.topic}`,
		path: doc.sourcePath,
		badge:
			doc.category === "playbook"
				? { ja: "プレイブック", en: "Playbook" }
				: { ja: "開発規約", en: "Guideline" },
		title: doc.title,
		summary: doc.description,
		meta: `docs/${doc.topic}`,
		docSlug: doc.topic,
	}));

	const setupEntries: VimPaletteEntry[] = SETUP_CATALOG.map((setup) => ({
		id: `setup-${setup.topic}`,
		path: { ja: setup.sourcePath, en: setup.sourcePath },
		badge: { ja: "環境メモ", en: "Setup" },
		title: { ja: setup.title, en: setup.title },
		summary: setup.description,
		meta: `docs/setup/${setup.topic}`,
		href: `/docs/setup/${setup.topic}`,
	}));

	return [
		...CORE_PAGE_ENTRIES,
		...LEGAL_PAGE_ENTRIES,
		...productEntries,
		...guidelineEntries,
		...setupEntries,
		...EXTERNAL_ENTRIES,
	];
}

/**
 * Build a compact section-level Live Grep corpus directly from Jiku HTML SSoT,
 * product catalog, and legal/security policies.
 */
export function buildVimGrepEntries(): readonly VimGrepEntry[] {
	const corpus: VimGrepEntry[] = [];

	for (const product of PRODUCTS) {
		corpus.push({
			lang: "ja",
			path: `products/${product.slug}.md`,
			section: "01",
			badge: product.name,
			title: `${product.name} — ${product.categoryLabel.ja}`,
			snippet: `${product.tagline.ja} ${product.stack.join(" · ")}`,
			href: `/products/${product.slug}`,
		});
		corpus.push({
			lang: "en",
			path: `products/${product.slug}.md`,
			section: "01",
			badge: product.name,
			title: `${product.name} — ${product.categoryLabel.en}`,
			snippet: `${product.tagline.en} ${product.stack.join(" · ")}`,
			href: `/products/${product.slug}?lang=en`,
		});
	}

	for (const doc of LEGAL_DOCUMENTS) {
		for (const lang of ["ja", "en"] as const) {
			const langQuery = lang === "en" ? "?lang=en" : "";
			for (const section of doc.sections) {
				corpus.push({
					lang,
					path: doc.bufferName,
					section: section.num,
					badge: doc.modeLabel === "SECURITY" ? "Security" : "Legal",
					title: `${doc.title[lang]} › ${section.title[lang]}`,
					snippet: (section.paragraphs[0]?.[lang] ?? doc.summary[lang]).slice(
						0,
						120,
					),
					href: `${doc.path}${langQuery}#${section.id}`,
				});
			}
		}
	}

	for (const doc of GUIDELINE_CATALOG) {
		for (const lang of ["ja", "en"] as const) {
			const sections = extractJikuSections(loadGuidelineHtml(doc, lang), 120);
			for (const sec of sections) {
				corpus.push({
					lang,
					path: doc.sourcePath[lang],
					section: sec.num || sec.id,
					badge: doc.category === "playbook" ? "Playbook" : "Docs",
					title: `${doc.title[lang]} › ${sec.title}`,
					snippet: sec.snippet || doc.description[lang],
					href: `/docs/${lang}/${doc.topic}#${sec.id}`,
				});
			}
		}
	}

	for (const setup of SETUP_CATALOG) {
		const sections = extractJikuSections(loadSetupHtml(setup), 120);
		for (const sec of sections.slice(0, 6)) {
			corpus.push({
				path: setup.sourcePath,
				section: sec.num || sec.id,
				badge: "Setup",
				title: `${setup.title} › ${sec.title}`,
				snippet: sec.snippet || setup.description.ja,
				href: `/docs/setup/${setup.topic}#${sec.id}`,
			});
		}
	}

	return corpus;
}

export interface VimIndexPayload {
	entries: readonly VimPaletteEntry[];
	grep: readonly VimGrepEntry[];
}

export function buildVimIndexJson(): string {
	const payload: VimIndexPayload = {
		entries: buildVimPaletteEntries(),
		grep: buildVimGrepEntries(),
	};
	return JSON.stringify(payload);
}

function renderInPageSearchHtml(): string {
	return `
	<div
		id="vim-search-bar"
		class="vim-search-bar"
		role="search"
		aria-label="In-page Vim search"
		hidden
	>
		<div class="vim-search-row">
			<span class="vim-search-sigil" aria-hidden="true">/</span>
			<input
				id="vim-search-input"
				type="text"
				class="vim-search-input"
				autocomplete="off"
				autocorrect="off"
				autocapitalize="off"
				spellcheck="false"
				placeholder="ページ内検索 / Search in buffer..."
				aria-label="Search text on this page"
			/>
			<span id="vim-search-count" class="vim-search-count">0/0</span>
			<div class="vim-search-actions">
				<button type="button" id="vim-search-prev" class="vim-search-btn" title="Previous match (N)" aria-label="Previous match">N ↑</button>
				<button type="button" id="vim-search-next" class="vim-search-btn" title="Next match (n)" aria-label="Next match">n ↓</button>
				<button type="button" id="vim-search-to-grep" class="vim-search-btn vim-search-btn-accent" title="Switch to Telescope Live Grep (Tab)">Tab ❯ grep</button>
				<button type="button" id="vim-search-clear" class="vim-search-btn" title="Clear search (:noh / Esc)" aria-label="Clear search">Esc</button>
			</div>
		</div>
		<div class="vim-search-foot" aria-hidden="true">
			<span>
				<span data-i18n="ja">incsearch + hlsearch · Enter 確定後 n / N でジャンプ</span>
				<span data-i18n="en">incsearch + hlsearch · press Enter then n / N to jump</span>
			</span>
			<span>:noh</span>
		</div>
	</div>`;
}

function renderWhichKeyHtml(): string {
	return `
	<div
		id="vim-whichkey"
		class="vim-whichkey"
		role="dialog"
		aria-modal="false"
		aria-labelledby="vim-whichkey-title"
		hidden
	>
		<div class="vim-whichkey-head">
			<span id="vim-whichkey-title" class="vim-whichkey-title">which-key.nvim · kyosuke.dev</span>
			<button type="button" id="vim-whichkey-close" class="vim-palette-close" aria-label="Close shortcuts">Esc</button>
		</div>
		<div class="vim-whichkey-grid">
			<div class="vim-whichkey-col">
				<div class="vim-whichkey-group vim-whichkey-group-amber">Search &amp; Jump</div>
				<button type="button" class="vim-whichkey-item" data-wk-action="inpage-search"><span class="vim-wk-key vim-wk-amber">/</span><span class="vim-wk-desc"><span data-i18n="ja">ページ内検索 (hlsearch)</span><span data-i18n="en">In-page search</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="find"><span class="vim-wk-key vim-wk-green">⌘K</span><span class="vim-wk-desc"><span data-i18n="ja">Telescope ファイル検索</span><span data-i18n="en">Telescope find files</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="grep"><span class="vim-wk-key vim-wk-green">:grep</span><span class="vim-wk-desc"><span data-i18n="ja">ドキュメント全文 Live Grep</span><span data-i18n="en">Live Grep docs &amp; products</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="flash"><span class="vim-wk-key vim-wk-amber">f</span><span class="vim-wk-desc"><span data-i18n="ja">Flash.nvim リンクジャンプ</span><span data-i18n="en">Flash.nvim link jump</span></span></button>
			</div>
			<div class="vim-whichkey-col">
				<div class="vim-whichkey-group vim-whichkey-group-green">Pages &amp; Motion</div>
				<button type="button" class="vim-whichkey-item" data-wk-action="nav-0"><span class="vim-wk-key vim-wk-green">0-4</span><span class="vim-wk-desc"><span data-i18n="ja">主要ページへ移動</span><span data-i18n="en">Switch main pages</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="top"><span class="vim-wk-key vim-wk-cyan">gg</span><span class="vim-wk-desc"><span data-i18n="ja">ページ先頭へスクロール</span><span data-i18n="en">Scroll to top of buffer</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="bottom"><span class="vim-wk-key vim-wk-cyan">G</span><span class="vim-wk-desc"><span data-i18n="ja">ページ末尾へスクロール</span><span data-i18n="en">Scroll to bottom of buffer</span></span></button>
				<div class="vim-whichkey-item vim-whichkey-static"><span class="vim-wk-key vim-wk-cyan">j / k</span><span class="vim-wk-desc"><span data-i18n="ja">スクロール · ^d/^u</span><span data-i18n="en">Scroll · ^d/^u half-page</span></span></div>
			</div>
			<div class="vim-whichkey-col">
				<div class="vim-whichkey-group vim-whichkey-group-cyan">Commands &amp; Modes</div>
				<button type="button" class="vim-whichkey-item" data-wk-action="command"><span class="vim-wk-key vim-wk-amber">:</span><span class="vim-wk-desc"><span data-i18n="ja">Noice コマンドバー</span><span data-i18n="en">Noice command bar</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="theme"><span class="vim-wk-key vim-wk-amber">t</span><span class="vim-wk-desc"><span data-i18n="ja">テーマ切替（円形リビール）</span><span data-i18n="en">Theme Ripple toggle</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="zen"><span class="vim-wk-key vim-wk-green">:zen</span><span class="vim-wk-desc"><span data-i18n="ja">Zen 集中モード切替</span><span data-i18n="en">Toggle Zen reading mode</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="blame"><span class="vim-wk-key vim-wk-cyan">:blame</span><span class="vim-wk-desc"><span data-i18n="ja">インライン git blame 注釈</span><span data-i18n="en">Toggle inline git blame</span></span></button>
			</div>
			<div class="vim-whichkey-col">
				<div class="vim-whichkey-group vim-whichkey-group-amber">Playful Toys</div>
				<button type="button" class="vim-whichkey-item" data-wk-action="arcade"><span class="vim-wk-key vim-wk-amber">:arcade</span><span class="vim-wk-desc"><span data-i18n="ja">USAGI RUN ミニゲーム 🕹️</span><span data-i18n="en">USAGI RUN mini-game 🕹️</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="usagi"><span class="vim-wk-key vim-wk-green">:usagi</span><span class="vim-wk-desc"><span data-i18n="ja">画面を走るうさぎ 🐇</span><span data-i18n="en">Free-roaming usagi 🐇</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="colorscheme"><span class="vim-wk-key vim-wk-cyan">:cs</span><span class="vim-wk-desc"><span data-i18n="ja">Neovim 配色 5種切替</span><span data-i18n="en">Cycle 5 colorschemes</span></span></button>
				<button type="button" class="vim-whichkey-item" data-wk-action="sound"><span class="vim-wk-key vim-wk-green">:sound</span><span class="vim-wk-desc" id="wk-sound-label"><span data-i18n="ja">打鍵サウンド: OFF ♫</span><span data-i18n="en">Key sound: OFF ♫</span></span></button>
			</div>
		</div>
	</div>`;
}

function renderFlashLayerHtml(): string {
	return `
	<div id="vim-flash-layer" class="vim-flash-layer" hidden>
		<div class="vim-flash-backdrop" aria-hidden="true"></div>
		<div class="vim-flash-banner" role="status" aria-live="polite">
			<span class="vim-flash-title">FLASH.NVIM</span>
			<span class="vim-flash-hint">
				<span data-i18n="ja">ラベル文字を入力してジャンプ · Esc で解除</span>
				<span data-i18n="en">Type highlighted key to jump · Esc to cancel</span>
			</span>
			<button type="button" id="vim-flash-cancel" class="vim-palette-close" aria-label="Cancel flash jump">Esc</button>
		</div>
		<div id="vim-flash-labels"></div>
	</div>`;
}

function renderPlayfulOverlaysHtml(): string {
	return `
	<div id="usagi-track" class="usagi-track" hidden>
		<canvas id="usagi-carrot-el" class="usagi-carrot-el" width="18" height="20" aria-hidden="true" hidden></canvas>
		<button type="button" class="usagi-pet-btn" id="usagi-pet-btn" aria-label="Free-roaming Usagi companion" title="Click to pet · Drag to toss · Shift+Click to drop a carrot (:usagi to dismiss)">
			<canvas id="usagi-pet-canvas" class="usagi-pet-canvas" width="56" height="52" aria-hidden="true"></canvas>
		</button>
	</div>

	<div id="arcade-backdrop" class="arcade-backdrop" role="dialog" aria-modal="true" aria-label="Gutara Arcade Usagi Run" hidden>
		<div class="arcade-dialog" tabindex="-1">
			<div class="arcade-bar">
				<span class="arcade-title">🕹️ GUTARA ARCADE · USAGI RUN</span>
				<div class="arcade-stats">
					<span>SCORE <strong id="arcade-score">000</strong></span>
					<span>CARROTS <strong id="arcade-carrots" class="arcade-stat-amber">00</strong></span>
					<span>BEST <strong id="arcade-best" class="arcade-stat-cyan">000</strong></span>
					<button type="button" id="arcade-close" class="vim-palette-close" aria-label="Close arcade">Esc</button>
				</div>
			</div>
			<div class="arcade-canvas-wrap">
				<canvas id="arcade-canvas" class="arcade-canvas" width="740" height="200"></canvas>
			</div>
			<div class="arcade-foot">
				<span id="arcade-msg">
					<span data-i18n="ja">Space/↑: ジャンプ(2段) · ↓: しゃがみ/急降下 · ⛰️とげ/👾バグ弾を回避！</span>
					<span data-i18n="en">Space/↑: Double-jump · ↓: Duck/Fast-fall · Dodge peaks, spikes &amp; bug shots!</span>
				</span>
				<div class="arcade-foot-actions">
					<button type="button" id="arcade-sound-btn" class="shell-chip">♫ sound: OFF</button>
					<button type="button" id="arcade-duck-btn" class="shell-chip">DUCK (↓)</button>
					<button type="button" id="arcade-jump-btn" class="btn btn-primary arcade-jump-btn">JUMP (Space)</button>
				</div>
			</div>
		</div>
	</div>`;
}

/**
 * Render the hidden Noice `:` command bar, Telescope fuzzy finder & Live Grep modal,
 * in-page `/` search bar, Option A `which-key.nvim` dialog, `flash.nvim` jump layer,
 * discoverable `:arcade` / `:usagi` overlays, bottom-left Vim echo statusline toast,
 * `showcmd` HUD, Zen exit button, and lazy JSON index URL.
 */
export function renderVimPaletteHtml(indexHref: string): string {
	return `
	<div id="vim-echo-toast" class="vim-echo-toast" role="status" aria-live="polite" hidden>
		<span class="vim-echo-prefix" aria-hidden="true">:</span>
		<span id="vim-echo-text"></span>
	</div>

	<div id="vim-showcmd" class="vim-showcmd" aria-hidden="true" hidden></div>

	<button type="button" id="vim-zen-exit" class="vim-zen-exit" hidden>
		ZEN MODE · Esc / :zen
	</button>

	${renderInPageSearchHtml()}
	${renderWhichKeyHtml()}
	${renderFlashLayerHtml()}
	${renderPlayfulOverlaysHtml()}

	<div
		id="vim-palette-backdrop"
		class="vim-palette-backdrop"
		role="dialog"
		aria-modal="true"
		aria-labelledby="vim-palette-title"
		data-vim-index-url="${escapeHtml(indexHref)}"
		hidden
	>
		<div class="vim-palette-dialog" data-palette-mode="command">
			<span id="vim-palette-title" class="sr-only">Neovim Command, Fuzzy Finder &amp; Live Grep</span>

			<div class="vim-palette-top">
				<div class="vim-palette-input-wrap">
					<span id="vim-palette-sigil" class="vim-palette-sigil" aria-hidden="true">:</span>
					<input
						id="vim-palette-input"
						type="text"
						class="vim-palette-input"
						autocomplete="off"
						autocorrect="off"
						autocapitalize="off"
						spellcheck="false"
						placeholder="arcade, usagi, colorscheme, sound, work, zen, blame..."
						aria-label="Command or search query"
					/>
				</div>

				<div class="vim-palette-modes" role="tablist" aria-label="Palette mode">
					<button type="button" class="vim-palette-mode-btn" id="vim-mode-cmd" role="tab" aria-selected="true" data-switch-palette="command">: cmd</button>
					<button type="button" class="vim-palette-mode-btn" id="vim-mode-find" role="tab" aria-selected="false" data-switch-palette="find">❯ files</button>
					<button type="button" class="vim-palette-mode-btn" id="vim-mode-grep" role="tab" aria-selected="false" data-switch-palette="grep">✱ grep</button>
					<button type="button" class="vim-palette-close" id="vim-palette-close" aria-label="Close palette">Esc</button>
				</div>
			</div>

			<div id="vim-palette-cmd-body" class="vim-palette-cmd-body">
				<ul id="vim-cmd-list" class="vim-palette-list" role="listbox" aria-label="Commands"></ul>
			</div>

			<div id="vim-palette-find-body" class="vim-palette-find-body" hidden>
				<div class="vim-find-pane">
					<ul id="vim-find-list" class="vim-palette-list" role="listbox" aria-label="Search results"></ul>
				</div>
				<div class="vim-preview-pane" aria-live="polite">
					<div class="vim-preview-bar">
						<span id="vim-preview-path" class="vim-preview-path">kyosuke.dev</span>
						<span id="vim-preview-badge" class="vim-preview-badge">Page</span>
					</div>
					<div class="vim-preview-content">
						<div id="vim-preview-title" class="vim-preview-title"></div>
						<p id="vim-preview-summary" class="vim-preview-summary"></p>
						<div id="vim-preview-meta" class="vim-preview-meta"></div>
					</div>
				</div>
			</div>

			<div class="vim-palette-footer">
				<span id="vim-palette-count" class="vim-palette-count"></span>
				<div class="vim-palette-keys" aria-hidden="true">
					<span><kbd>↑</kbd><kbd>↓</kbd> move</span>
					<span><kbd>↵</kbd> open</span>
					<span><kbd>Tab</kbd> mode</span>
					<span><kbd>Esc</kbd> close</span>
				</div>
			</div>
		</div>
	</div>`;
}
