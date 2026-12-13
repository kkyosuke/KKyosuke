import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { CONTACT_EMAIL, CONTACT_EMAIL_HREF } from "../config/constants";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import { PROFILE } from "../data/profile";
import { escapeHtml } from "../lib/html";
import {
	type RouteSuggestion,
	suggestClosestRoute,
} from "../lib/route-suggest";
import { FAVICON_DATA_URI, NOT_FOUND_JS_HREF, STYLES_HREF } from "./assets";
import { renderLayout } from "./layout";
import { buildKnownRouteCandidates } from "./seo-schemas";

const MAX_DISPLAY_PATH_LENGTH = 72;

function formatDisplayPath(rawPath: string): string {
	const cleaned = rawPath.replace(/[\r\n\t]+/g, " ").trim() || "/";
	const chars = Array.from(cleaned);
	if (chars.length <= MAX_DISPLAY_PATH_LENGTH) {
		return cleaned;
	}
	return `${chars.slice(0, MAX_DISPLAY_PATH_LENGTH - 1).join("")}…`;
}

function renderSuggestionChip(suggestion: RouteSuggestion | null): string {
	if (!suggestion) return "";
	const { candidate, similarity } = suggestion;
	return `
		<div class="nf-suggest-card">
			<div class="nf-suggest-label">
				<span data-i18n="ja">💡 もしかして（Fuzzy Match）:</span>
				<span data-i18n="en">💡 Did you mean (Fuzzy Match):</span>
			</div>
			<a href="${escapeHtml(candidate.path)}" class="nf-suggest-link">
				<span>→ ${escapeHtml(candidate.path)}</span>
				<span class="nf-suggest-meta">${escapeHtml(candidate.label)} · ${similarity}%</span>
			</a>
		</div>`;
}

function renderNotFoundTerminal(safePath: string): string {
	return `
		<div class="nf-terminal">
			<div class="nf-term-bar">
				<div class="nf-term-title">
					<span class="nf-dot nf-dot-red" aria-hidden="true"></span>
					<span class="nf-dot nf-dot-amber" aria-hidden="true"></span>
					<span class="nf-dot nf-dot-green" aria-hidden="true"></span>
					<span class="nf-term-label">kyosuke-sh — 404 recovery</span>
				</div>
				<button
					type="button"
					id="nf-toggle-game"
					class="nf-play-btn"
					aria-expanded="false"
					aria-controls="nf-game-box"
				>
					🕹️ play (usagi run)
				</button>
			</div>

			<div id="nf-game-box" class="nf-game-box" hidden>
				<div class="nf-game-head">
					<span class="nf-tone-green">🐇 USAGI RUN — 404 / null / HEAD</span>
					<div class="nf-game-stats">
						<span>SCORE: <strong id="nf-game-score">000</strong></span>
						<span>BEST: <strong id="nf-game-best" class="nf-tone-amber">000</strong></span>
						<button type="button" id="nf-game-close" class="nf-chip">× close</button>
					</div>
				</div>
				<canvas
					id="nf-game-canvas"
					class="nf-game-canvas"
					width="760"
					height="150"
					role="img"
					aria-label="Usagi Run 404 mini-game"
				></canvas>
				<div class="nf-game-foot">
					<span id="nf-game-msg" class="nf-tone-muted">
						<span data-i18n="ja">Space / ↑ / クリックでジャンプ</span>
						<span data-i18n="en">Space / ↑ / click to jump</span>
					</span>
					<button type="button" id="nf-game-jump" class="nf-jump-btn">JUMP (Space)</button>
				</div>
			</div>

			<div id="nf-shell-output" class="nf-shell-output" aria-live="polite">
				<div class="nf-log-line nf-tone-danger">zsh: no such buffer or route: ${safePath} (HTTP 404)</div>
				<div class="nf-log-line nf-tone-muted">
					<span data-i18n="ja">Tip: help / ls / :q! / play / fortune / open /products などを試せます。</span>
					<span data-i18n="en">Tip: Try help, ls, :q!, play, fortune, or open /products.</span>
				</div>
			</div>

			<div class="nf-shell-controls">
				<form id="nf-shell-form" class="nf-shell-form">
					<label for="nf-shell-input" class="nf-prompt">guest@kyosuke.dev:~$</label>
					<input
						id="nf-shell-input"
						class="nf-shell-input"
						type="text"
						autocomplete="off"
						spellcheck="false"
						placeholder="help, ls, :q!, usagi, play..."
					/>
					<button type="submit" class="nf-run-btn">Run ↵</button>
				</form>
				<div class="nf-chip-row">
					<button type="button" class="nf-chip" data-nf-cmd="ls">ls</button>
					<button type="button" class="nf-chip" data-nf-cmd="whoami">whoami</button>
					<button type="button" class="nf-chip" data-nf-cmd=":q!">:q!</button>
					<button type="button" class="nf-chip" data-nf-cmd="usagi">usagi</button>
					<button type="button" class="nf-chip nf-chip-accent" data-nf-cmd="play">play 🐇</button>
					<button type="button" class="nf-chip" data-nf-cmd="sudo rm -rf /">sudo rm -rf /</button>
					<button type="button" class="nf-chip" data-nf-cmd="fortune">fortune</button>
				</div>
			</div>
		</div>`;
}

function renderRecoveryRoutes(): string {
	return `
		<nav class="nf-routes-grid" aria-label="Recovery routes">
			<a href="/" class="nf-route-card">
				<span class="nf-route-path nf-tone-green">~/ (Home)</span>
				<span class="nf-route-desc">
					<span data-i18n="ja">トップハブへ戻る</span>
					<span data-i18n="en">Back to hub</span>
				</span>
			</a>
			<a href="/products" class="nf-route-card">
				<span class="nf-route-path nf-tone-green">/products</span>
				<span class="nf-route-desc">
					<span data-i18n="ja">サービス・OSS 一覧</span>
					<span data-i18n="en">Products &amp; OSS</span>
				</span>
			</a>
			<a href="/work" class="nf-route-card">
				<span class="nf-route-path nf-tone-amber">/work</span>
				<span class="nf-route-desc">
					<span data-i18n="ja">伴走・お仕事相談</span>
					<span data-i18n="en">Work with me</span>
				</span>
			</a>
			<a href="/docs" class="nf-route-card">
				<span class="nf-route-path nf-tone-cyan">/docs</span>
				<span class="nf-route-desc">
					<span data-i18n="ja">開発プレイブック</span>
					<span data-i18n="en">Playbook &amp; docs</span>
				</span>
			</a>
		</nav>`;
}

export function renderNotFoundPage(
	requestedPath: string,
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const displayPath = formatDisplayPath(requestedPath);
	const safePath = escapeHtml(displayPath);
	const suggestion = suggestClosestRoute(
		requestedPath,
		buildKnownRouteCandidates(),
	);

	const bodyHtml = `
		<section class="section nf-section">
			<div class="container nf-wrap">
				<div class="nf-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> open ${safePath}</p>
						<div class="nf-title-row">
							<span class="nf-code">404</span>
							<h1 class="nf-heading">
								<span data-i18n="ja">お探しのバッファは見つかりませんでした</span>
								<span data-i18n="en">Buffer not found in this workspace</span>
							</h1>
						</div>
						<p class="page-lead nf-lead">
							<span data-i18n="ja">URL が移動したか、まだ存在しないページです。下のミニターミナルでコマンドを打つか、隠しゲームでひと休みしてから主要ページへ戻れます。</span>
							<span data-i18n="en">This route may have moved or does not exist yet. Try commands in the mini-shell below, launch the hidden arcade break, or jump back to a known route.</span>
						</p>
					</div>
					${renderSuggestionChip(suggestion)}
				</div>

				${renderNotFoundTerminal(safePath)}
				${renderRecoveryRoutes()}
			</div>
		</section>`;

	return renderLayout({
		title:
			lang === "en"
				? "404 Not Found — kyosuke"
				: "404 ページが見つかりません — kyosuke",
		description:
			lang === "en"
				? "The requested route could not be found on kyosuke.dev."
				: "指定されたページは kyosuke.dev 上に見つかりませんでした。",
		lang,
		activeNav: "none",
		modeLabel: "404",
		bufferName: displayPath,
		siteUrl: env.SITE_URL,
		mcpUrl: env.MCP_URL,
		robots: "noindex, follow",
		bodyHtml,
		extraScripts: `<script defer src="${NOT_FOUND_JS_HREF}"></script>`,
	});
}

export function renderServerErrorPage(
	lang: SupportedLang = DEFAULT_LANG,
): string {
	const isEn = lang === "en";
	const title = isEn
		? "500 Internal Server Error — kyosuke"
		: "500 サーバーエラー — kyosuke";
	const heading = isEn
		? "Something went wrong in the worker buffer"
		: "サーバー処理中に予期しないエラーが発生しました";
	const message = isEn
		? "Please reload in a moment, return to the home page, or reach out via email if the issue persists."
		: "時間をおいて再読み込みするか、トップページへお戻りください。継続する場合はメールにてご連絡ください。";

	return `<!DOCTYPE html>
<html lang="${lang}" data-lang="${lang}" data-theme="dark">
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>${escapeHtml(title)}</title>
	<meta name="robots" content="noindex, nofollow" />
	<link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}" />
	<link rel="stylesheet" href="${STYLES_HREF}" />
</head>
<body>
	<main class="section nf-section">
		<div class="container nf-wrap">
			<div class="nf-terminal">
				<div class="nf-term-bar">
					<div class="nf-term-title">
						<span class="nf-dot nf-dot-red" aria-hidden="true"></span>
						<span class="nf-dot nf-dot-amber" aria-hidden="true"></span>
						<span class="nf-dot nf-dot-green" aria-hidden="true"></span>
						<span class="nf-term-label">${escapeHtml(PROFILE.domain)} — 500 recovery</span>
					</div>
				</div>
				<div class="nf-error-body">
					<div class="nf-title-row">
						<span class="nf-code nf-code-error">500</span>
						<h1 class="nf-heading">${escapeHtml(heading)}</h1>
					</div>
					<p class="page-lead nf-lead">${escapeHtml(message)}</p>
					<div class="hero-actions">
						<a href="/" class="btn btn-primary">${isEn ? "Back to Home →" : "トップページへ戻る →"}</a>
						<a href="${CONTACT_EMAIL_HREF}" class="btn btn-secondary">${escapeHtml(CONTACT_EMAIL)}</a>
					</div>
				</div>
			</div>
		</div>
	</main>
</body>
</html>`;
}
