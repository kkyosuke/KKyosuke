import type { LocalizedText } from "../../../shared/lang";
import { GUIDELINE_CATALOG, SETUP_CATALOG } from "../data/docs";
import { PRODUCTS } from "../data/products";
import { PROFILE } from "../data/profile";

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
 * Build the complete searchable index for the hidden `:` / `/` Vim palette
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
		...productEntries,
		...guidelineEntries,
		...setupEntries,
		...EXTERNAL_ENTRIES,
	];
}

function serializeJsonForScript(data: unknown): string {
	return JSON.stringify(data)
		.replace(/</g, "\\u003c")
		.replace(/>/g, "\\u003e")
		.replace(/&/g, "\\u0026");
}

const PALETTE_JSON = serializeJsonForScript(buildVimPaletteEntries());

/**
 * Render the hidden Noice `:` command bar, Telescope `/` fuzzy finder modal,
 * bottom-left Vim echo statusline toast, and embedded JSON index.
 */
export function renderVimPaletteHtml(): string {
	return `
	<div id="vim-echo-toast" class="vim-echo-toast" role="status" aria-live="polite" hidden>
		<span class="vim-echo-prefix" aria-hidden="true">:</span>
		<span id="vim-echo-text"></span>
	</div>

	<div
		id="vim-palette-backdrop"
		class="vim-palette-backdrop"
		role="dialog"
		aria-modal="true"
		aria-labelledby="vim-palette-title"
		hidden
	>
		<div class="vim-palette-dialog" data-palette-mode="command">
			<span id="vim-palette-title" class="sr-only">Neovim Command &amp; Fuzzy Finder</span>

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
						placeholder="work, products, theme, lang..."
						aria-label="Command or search query"
					/>
				</div>

				<div class="vim-palette-modes" role="tablist" aria-label="Palette mode">
					<button type="button" class="vim-palette-mode-btn" id="vim-mode-cmd" role="tab" aria-selected="true" data-switch-palette="command">: cmd</button>
					<button type="button" class="vim-palette-mode-btn" id="vim-mode-find" role="tab" aria-selected="false" data-switch-palette="find">/ find</button>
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
					<span><kbd>Tab</kbd> switch</span>
					<span><kbd>Esc</kbd> close</span>
				</div>
			</div>
		</div>
	</div>

	<script type="application/json" id="vim-palette-data">${PALETTE_JSON}</script>`;
}
