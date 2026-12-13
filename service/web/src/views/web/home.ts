import { GUIDELINE_DOCS, SETUP_DOCS } from "../../data/docs";
import { PROFILE, type SupportedLang } from "../../data/profile";
import { escapeHtml } from "../../lib/markdown";
import { renderBilingual, renderLayout } from "./layout";

const CLAUDE_CODE_SNIPPET = `claude mcp add --transport http kyosuke ${PROFILE.links.mcpEndpoint} \\
  --header "Authorization: Bearer <YOUR_MCP_AUTH_TOKEN>"`;

const CURSOR_JSON_SNIPPET = `{
  "mcpServers": {
    "kyosuke": {
      "url": "${PROFILE.links.mcpEndpoint}",
      "headers": {
        "Authorization": "Bearer <YOUR_MCP_AUTH_TOKEN>"
      }
    }
  }
}`;

const CURL_SNIPPET = `curl -X POST ${PROFILE.links.mcpEndpoint} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Authorization: Bearer <YOUR_MCP_AUTH_TOKEN>" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"prompts/list","params":{}}'`;

function renderNumberedLines(lines: readonly string[]): string {
	return lines
		.map(
			(content, idx) =>
				`<div class="buffer-line"><span class="ln">${String(idx + 1).padStart(2, "0")}</span><span>${content}</span></div>`,
		)
		.join("\n");
}

export function renderHomePage(lang: SupportedLang = "ja"): string {
	const profileTomlHtml = renderNumberedLines([
		'<span class="syn-sec">[identity]</span>',
		`<span class="syn-key">handle</span>    = <span class="syn-str">"${escapeHtml(PROFILE.handle)}"</span>`,
		`<span class="syn-key">role</span>      = <span class="syn-str">"${escapeHtml(PROFILE.role.en)}"</span>`,
		`<span class="syn-key">company</span>   = <span class="syn-str">"${renderBilingual(PROFILE.affiliation)}"</span>`,
		`<span class="syn-key">location</span>  = <span class="syn-str">"${renderBilingual(PROFILE.location)}"</span>`,
		"",
		'<span class="syn-sec">[stack]</span>',
		'<span class="syn-key">languages</span> = [<span class="syn-val">"TypeScript"</span>, <span class="syn-val">"Rust"</span>, <span class="syn-val">"Go"</span>, <span class="syn-val">"Lua"</span>]',
		'<span class="syn-key">runtime</span>   = [<span class="syn-val">"Cloudflare Workers"</span>, <span class="syn-val">"Bun"</span>, <span class="syn-val">"Hono"</span>]',
		'<span class="syn-key">editor</span>    = <span class="syn-str">"Neovim (lazy.nvim) + Lazygit"</span>',
	]);

	const endpointsJsonHtml = renderNumberedLines([
		"{",
		`  <span class="syn-key">"homepage"</span>:     <a class="syn-link" href="#services">"${escapeHtml(PROFILE.links.home)}"</a>,`,
		`  <span class="syn-key">"personal_mcp"</span>: <a class="syn-link" href="#mcp">"${escapeHtml(PROFILE.links.mcpEndpoint)}"</a>,`,
		`  <span class="syn-key">"guidelines"</span>:   <a class="syn-link" href="/docs/${lang}/commit" data-doc-slug="commit">"${escapeHtml(PROFILE.links.home)}/docs"</a>,`,
		`  <span class="syn-key">"github"</span>:       <a class="syn-link" href="${escapeHtml(PROFILE.links.github)}" target="_blank" rel="noopener noreferrer">"${escapeHtml(PROFILE.links.github)}"</a>`,
		"}",
	]);

	const mcpTomlHtml = renderNumberedLines([
		'<span class="syn-sec">[mcp.kyosuke]</span>',
		'<span class="syn-key">transport</span> = <span class="syn-str">"streamable-http"</span>',
		'<span class="syn-key">stateless</span> = <span class="syn-val">true</span>',
		'<span class="syn-key">auth</span>      = <span class="syn-str">"bearer (MCP_AUTH_TOKEN)"</span>',
		'<span class="syn-key">prompts</span>   = [',
		'  <span class="syn-val">"kyosuke-mode"</span>, <span class="syn-val">"commit-message"</span>,',
		'  <span class="syn-val">"create-pr"</span>, <span class="syn-val">"code-review"</span>, <span class="syn-val">"create-issue"</span>',
		"]",
		'<span class="syn-key">tools</span>     = [',
		'  <span class="syn-val">"get_persona"</span>, <span class="syn-val">"get_guideline"</span>, <span class="syn-val">"get_setup_guide"</span>',
		"]",
	]);

	const careerHtml = PROFILE.career
		.map(
			(item) => `
			<div class="career-item">
				<div class="career-period">${escapeHtml(item.period)}</div>
				<h3 class="career-heading">
					${renderBilingual(item.role)}
					<span class="career-org"> · ${renderBilingual(item.organization)}</span>
				</h3>
				<p class="career-summary">${renderBilingual(item.summary)}</p>
			</div>`,
		)
		.join("\n");

	const skillsHtml = PROFILE.skills
		.map(
			(group) => `
			<div>
				<h3 class="skill-group-title">[${renderBilingual(group.category)}]</h3>
				<div class="tag-row">
					${group.items.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}
				</div>
			</div>`,
		)
		.join("\n");

	const servicesHtml = PROFILE.services
		.map(
			(svc) => `
			<article class="service-card" id="service-${escapeHtml(svc.id)}">
				<div class="service-chrome">
					<span class="service-eyebrow">${escapeHtml(svc.sourcePath)}</span>
					<span class="service-status">${renderBilingual(svc.status)}</span>
				</div>
				<div class="service-body">
					<h3 class="service-title">${escapeHtml(svc.title)}</h3>
					<p class="service-desc">${renderBilingual(svc.description)}</p>
					<ul class="service-highlights">
						${svc.highlights.map((h) => `<li>${renderBilingual(h)}</li>`).join("")}
					</ul>
					<div class="service-footer">
						<div class="tag-row">
							${svc.stack.map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`).join("")}
						</div>
						<a class="service-link" href="${escapeHtml(svc.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(svc.urlLabel)} ↗</a>
					</div>
				</div>
			</article>`,
		)
		.join("\n");

	const projectsHtml = PROFILE.projects
		.map(
			(proj) => `
			<a class="project-row" href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer">
				<span class="project-name">${escapeHtml(proj.name)}</span>
				<span class="project-lang">${escapeHtml(proj.language)}</span>
				<span class="project-summary">${renderBilingual(proj.summary)}</span>
				<span class="project-arrow" aria-hidden="true">↗</span>
			</a>`,
		)
		.join("\n");

	const promptsHtml = PROFILE.mcpCatalog.prompts
		.map(
			(p) => `
			<div class="catalog-item">
				<div class="catalog-head">
					<span class="catalog-name">/${escapeHtml(p.name)}</span>
					<span class="catalog-args">(${escapeHtml(p.args)})</span>
				</div>
				<p class="catalog-desc">${renderBilingual(p.description)}</p>
			</div>`,
		)
		.join("\n");

	const toolsHtml = PROFILE.mcpCatalog.tools
		.map(
			(t) => `
			<div class="catalog-item">
				<div class="catalog-head">
					<span class="catalog-name">${escapeHtml(t.name)}()</span>
					<span class="catalog-args">(${escapeHtml(t.args)})</span>
				</div>
				<p class="catalog-desc">${renderBilingual(t.description)}</p>
			</div>`,
		)
		.join("\n");

	const resourcesHtml = PROFILE.mcpCatalog.resources
		.map(
			(r) => `
			<div class="catalog-item">
				<div class="catalog-head">
					<span class="catalog-name">${escapeHtml(r.uri)}</span>
				</div>
				<p class="catalog-desc">${renderBilingual(r.description)}</p>
			</div>`,
		)
		.join("\n");

	const guidelinesHtml = GUIDELINE_DOCS.map(
		(doc) => `
			<a class="doc-card" href="/docs/${lang}/${escapeHtml(doc.slug)}" data-doc-slug="${escapeHtml(doc.slug)}">
				<span class="doc-card-path">
					<span data-i18n="ja">${escapeHtml(doc.githubPath.ja)}</span>
					<span data-i18n="en">${escapeHtml(doc.githubPath.en)}</span>
				</span>
				<h3 class="doc-card-title">${renderBilingual(doc.title)}</h3>
				<p class="doc-card-desc">${renderBilingual(doc.summary)}</p>
				<span class="doc-card-cta">
					<span data-i18n="ja">:open →</span>
					<span data-i18n="en">:open →</span>
				</span>
			</a>`,
	).join("\n");

	const setupHtml = SETUP_DOCS.map(
		(setup) => `
			<a class="setup-card" href="/setup/${escapeHtml(setup.slug)}">
				<span class="setup-card-title">${escapeHtml(setup.title)}</span>
				<p class="setup-card-desc">${renderBilingual(setup.summary)}</p>
			</a>`,
	).join("\n");

	const bodyHtml = `
		<section class="hero">
			<div class="container hero-grid">
				<div class="hero-stagger">
					<p class="prompt-line" aria-label="Terminal prompt">
						<span class="prompt-user">kyosuke@edge</span><span class="prompt-sep">:</span><span class="prompt-path">~</span><span class="prompt-sep">$</span>
						<span class="prompt-cmd" id="hero-typed-cmd" data-command="whoami --verbose">whoami --verbose</span><span class="cursor-block" aria-hidden="true"></span>
					</p>
					<h1 class="hero-title">${renderBilingual(PROFILE.heroHeadline)}</h1>
					<p class="hero-lead">${renderBilingual(PROFILE.heroLead)}</p>
					<div class="hero-actions">
						<a href="#mcp" class="btn btn-primary" id="hero-cta-mcp">
							<span>$ mcp connect kyosuke</span>
						</a>
						<a href="#services" class="btn btn-secondary" id="hero-cta-services">
							<span>ls ./services</span>
						</a>
						<a href="${escapeHtml(PROFILE.links.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" id="hero-cta-github">
							github.com/kkyosuke ↗
						</a>
					</div>
				</div>

				<aside class="term-window" aria-label="Profile buffer" data-tabs>
					<div class="term-bar">
						<div class="term-tabs" role="tablist" aria-label="Terminal buffers">
							<button type="button" class="term-tab" role="tab" id="buf-tab-profile" aria-controls="buf-panel-profile" aria-selected="true" data-buffer-cmd="cat profile.toml">profile.toml</button>
							<button type="button" class="term-tab" role="tab" id="buf-tab-mcp" aria-controls="buf-panel-mcp" aria-selected="false" data-buffer-cmd="cat mcp.toml">mcp.toml</button>
							<button type="button" class="term-tab" role="tab" id="buf-tab-endpoints" aria-controls="buf-panel-endpoints" aria-selected="false" data-buffer-cmd="cat endpoints.json">endpoints.json</button>
						</div>
						<span class="term-badge">● edge</span>
					</div>

					<div class="buffer-body">
						<div role="tabpanel" id="buf-panel-profile" aria-labelledby="buf-tab-profile" class="buffer-animate">
							${profileTomlHtml}
						</div>
						<div role="tabpanel" id="buf-panel-mcp" aria-labelledby="buf-tab-mcp" hidden>
							${mcpTomlHtml}
						</div>
						<div role="tabpanel" id="buf-panel-endpoints" aria-labelledby="buf-tab-endpoints" hidden>
							${endpointsJsonHtml}
						</div>
					</div>

					<div class="term-footer-bar">
						<span>utf-8 · unix</span>
						<span>readonly</span>
					</div>
				</aside>
			</div>
		</section>

		<section class="section reveal" id="about">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./about.md</p>
						<h2 class="section-title">
							<span data-i18n="ja">自己紹介・スキル</span>
							<span data-i18n="en">About &amp; Capabilities</span>
						</h2>
					</div>
				</div>

				<div class="about-grid">
					<div>
						<div class="about-copy">
							${PROFILE.aboutParagraphs.map((p) => `<p>${renderBilingual(p)}</p>`).join("\n")}
						</div>
						<div class="career-list" aria-label="Experience">
							${careerHtml}
						</div>
					</div>

					<div class="skills-panel" aria-label="Technical skills">
						<div class="term-bar">
							<span class="mono">skills.toml</span>
							<span class="term-badge">${PROFILE.skills.length} groups</span>
						</div>
						<div class="skills-body">
							${skillsHtml}
						</div>
					</div>
				</div>
			</div>
		</section>

		<section class="section reveal" id="services">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> ls -la ./services ./repos</p>
						<h2 class="section-title">
							<span data-i18n="ja">サービス・制作物</span>
							<span data-i18n="en">Services &amp; Open Source</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">Cloudflare Workers で稼働する個人用リモート MCP サーバー・本ホームページ、そして日々の開発で使う Rust / Lua ツール群です。</span>
							<span data-i18n="en">My personal remote MCP server and homepage running on Cloudflare Workers, alongside Rust / Lua tools built for daily engineering.</span>
						</p>
					</div>
				</div>

				<div class="services-grid">
					${servicesHtml}
				</div>

				<h3 class="subsection-title">
					<span data-i18n="ja"># GitHub リポジトリ</span>
					<span data-i18n="en"># Selected Repositories</span>
				</h3>
				<div class="project-list">
					${projectsHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="mcp">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> mcp inspect https://mcp.kyosuke.dev/mcp</p>
						<h2 class="section-title">
							<span data-i18n="ja">接続するだけで自分専用になる Personal MCP</span>
							<span data-i18n="en">Personal MCP — Connect Once, My Customized LLM</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">独立した Cloudflare Workers サービス（service/mcp）として運用。どの AI クライアントから接続しても、kyosuke のペルソナと開発規約がそのまま反映されます。</span>
							<span data-i18n="en">Hosted independently on Cloudflare Workers (service/mcp). Connect any MCP-compatible LLM client to immediately apply kyosuke's persona, style, and development conventions.</span>
						</p>
					</div>
				</div>

				<div class="mcp-pillars">
					<div class="pillar-card">
						<div class="pillar-num">01 // INITIALIZE</div>
						<h3 class="pillar-title">instructions</h3>
						<p class="pillar-desc">
							<span data-i18n="ja">接続時の MCP initialize 応答に基本スタイルと規約参照ルールを自動注入。</span>
							<span data-i18n="en">Automatically injects core communication style and guideline lookup rules during MCP handshake.</span>
						</p>
					</div>
					<div class="pillar-card">
						<div class="pillar-num">02 // PROMPTS</div>
						<h3 class="pillar-title">prompts/get</h3>
						<p class="pillar-desc">
							<span data-i18n="ja">commit / PR / code-review / issue の定型フローを規約ドキュメント直結のプロンプトとして呼び出し可能。</span>
							<span data-i18n="en">Invoke structured prompts for commits, PRs, code reviews, and issues backed directly by repo docs.</span>
						</p>
					</div>
					<div class="pillar-card">
						<div class="pillar-num">03 // TOOLS &amp; RESOURCES</div>
						<h3 class="pillar-title">kyosuke://*</h3>
						<p class="pillar-desc">
							<span data-i18n="ja">LLM 自身が persona.md・日英開発規約・環境構築メモを自律的に取得・参照。</span>
							<span data-i18n="en">Enables the LLM to autonomously query persona.md, bilingual guidelines, and setup memos on demand.</span>
						</p>
					</div>
				</div>

				<div class="mcp-workbench">
					<div class="panel" data-tabs>
						<div class="panel-bar">
							<div class="tab-group" role="tablist" aria-label="MCP Client Setup">
								<button type="button" class="tab-btn" role="tab" id="tab-claude-code" aria-controls="panel-claude-code" aria-selected="true">claude-code.sh</button>
								<button type="button" class="tab-btn" role="tab" id="tab-cursor" aria-controls="panel-cursor" aria-selected="false">mcp.json</button>
								<button type="button" class="tab-btn" role="tab" id="tab-curl" aria-controls="panel-curl" aria-selected="false">curl.sh</button>
							</div>
							<button type="button" class="copy-btn" id="copy-mcp-snippet">copy</button>
						</div>

						<div class="code-panel-body">
							<div role="tabpanel" id="panel-claude-code" aria-labelledby="tab-claude-code">
								<pre><code>${escapeHtml(CLAUDE_CODE_SNIPPET)}</code><span class="cursor-block cursor-block-amber" aria-hidden="true"></span></pre>
							</div>
							<div role="tabpanel" id="panel-cursor" aria-labelledby="tab-cursor" hidden>
								<pre><code>${escapeHtml(CURSOR_JSON_SNIPPET)}</code></pre>
							</div>
							<div role="tabpanel" id="panel-curl" aria-labelledby="tab-curl" hidden>
								<pre><code>${escapeHtml(CURL_SNIPPET)}</code></pre>
							</div>
						</div>

						<div class="code-panel-note">
							<span data-i18n="ja">個人用トークンは <code>wrangler secret put MCP_AUTH_TOKEN</code> で設定します。プロファイルの更新は <code>service/mcp/src/persona/persona.md</code> を編集して <code>main</code> へマージするだけで自動反映されます。</span>
							<span data-i18n="en">Configure your personal token via <code>wrangler secret put MCP_AUTH_TOKEN</code>. Edit <code>service/mcp/src/persona/persona.md</code> and merge to <code>main</code> to auto-deploy everywhere.</span>
						</div>
					</div>

					<div class="panel" data-tabs>
						<div class="panel-bar">
							<div class="tab-group" role="tablist" aria-label="MCP Capabilities">
								<button type="button" class="tab-btn" role="tab" id="catalog-tab-prompts" aria-controls="catalog-panel-prompts" aria-selected="true">prompts (${PROFILE.mcpCatalog.prompts.length})</button>
								<button type="button" class="tab-btn" role="tab" id="catalog-tab-tools" aria-controls="catalog-panel-tools" aria-selected="false">tools (${PROFILE.mcpCatalog.tools.length})</button>
								<button type="button" class="tab-btn" role="tab" id="catalog-tab-resources" aria-controls="catalog-panel-resources" aria-selected="false">resources (13)</button>
							</div>
						</div>

						<div class="catalog-list">
							<div role="tabpanel" id="catalog-panel-prompts" aria-labelledby="catalog-tab-prompts">
								${promptsHtml}
							</div>
							<div role="tabpanel" id="catalog-panel-tools" aria-labelledby="catalog-tab-tools" hidden>
								${toolsHtml}
							</div>
							<div role="tabpanel" id="catalog-panel-resources" aria-labelledby="catalog-tab-resources" hidden>
								${resourcesHtml}
							</div>
						</div>
					</div>
				</div>
			</div>
		</section>

		<section class="section reveal" id="docs">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> tree ./docs ./setup</p>
						<h2 class="section-title">
							<span data-i18n="ja">開発規約・セットアップメモ</span>
							<span data-i18n="en">Guidelines &amp; Setup Memos</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">リポジトリ内の開発ドキュメントと環境構築メモをそのまま閲覧できます。これらは Personal MCP サーバーとも単一ソースで同期されています。</span>
							<span data-i18n="en">Browse my engineering guidelines and local environment notes directly here — synced from the same Markdown source used by the Personal MCP server.</span>
						</p>
					</div>
					<a href="${escapeHtml(PROFILE.links.docsRepo)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
						docs/ on GitHub ↗
					</a>
				</div>

				<div class="docs-grid">
					${guidelinesHtml}
				</div>

				<h3 class="subsection-title">
					<span data-i18n="ja"># 環境構築メモ</span>
					<span data-i18n="en"># Environment Setup Notes</span>
				</h3>
				<div class="setup-grid">
					${setupHtml}
				</div>
			</div>
		</section>
	`;

	return renderLayout({
		title:
			lang === "en"
				? "kyosuke — Software Engineer & Personal MCP"
				: "kyosuke — Software Engineer · Personal MCP",
		description: lang === "en" ? PROFILE.heroLead.en : PROFILE.heroLead.ja,
		lang,
		modeLabel: "NORMAL",
		bufferName: "kyosuke.dev",
		bodyHtml,
	});
}
