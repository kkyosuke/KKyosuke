import { PROFILE, type SupportedLang } from "../../data/profile";
import { escapeHtml } from "../../lib/markdown";
import { renderBilingual, renderLayout } from "./layout";

export function renderAboutPage(lang: SupportedLang = "ja"): string {
	const careerHtml = PROFILE.career
		.map(
			(item) => `
			<div class="career-item">
				<div class="career-period">${escapeHtml(item.period)}</div>
				<h3 class="career-heading">
					${renderBilingual(item.role)}
					<span class="career-org"> · ${
						item.organizationUrl
							? `<a class="career-org-link" href="${escapeHtml(item.organizationUrl)}" target="_blank" rel="noopener noreferrer">${renderBilingual(item.organization)}</a>`
							: renderBilingual(item.organization)
					}</span>
				</h3>
				<p class="career-summary">${renderBilingual(item.summary)}</p>
				<ul class="service-highlights career-highlights">
					${item.highlights.map((h) => `<li>${renderBilingual(h)}</li>`).join("")}
				</ul>
				<div class="tag-row">
					${item.stack.map((tech) => `<span class="tag">${escapeHtml(tech)}</span>`).join("")}
				</div>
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

	const principlesHtml = PROFILE.principles
		.map(
			(p) => `
			<div class="pillar-card">
				<div class="pillar-num">${escapeHtml(p.code)} // PRINCIPLE</div>
				<h3 class="pillar-title">${renderBilingual(p.title)}</h3>
				<p class="pillar-desc">${renderBilingual(p.description)}</p>
			</div>`,
		)
		.join("\n");

	const contactHtml = PROFILE.contactChannels
		.map((ch) => {
			const extAttrs = ch.external
				? ' target="_blank" rel="noopener noreferrer"'
				: "";
			const actionBtn = ch.copyable
				? `<button type="button" class="copy-btn" data-copy-text="${escapeHtml(ch.value)}">copy</button>`
				: `<a href="${escapeHtml(ch.href)}" class="service-link"${extAttrs}>open ↗</a>`;

			return `
				<div class="contact-card">
					<div class="contact-card-head">
						<span class="meta-label">${renderBilingual(ch.label)}</span>
						${actionBtn}
					</div>
					<a href="${escapeHtml(ch.href)}" class="contact-value yank-target"${extAttrs}>${escapeHtml(ch.value)}</a>
					<p class="contact-note">${renderBilingual(ch.note)}</p>
				</div>`;
		})
		.join("\n");

	const bodyHtml = `
		<section class="page-hero">
			<div class="container">
				<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./about.md</p>
				<h1 class="page-title">
					<span data-i18n="ja">自己紹介・経歴・スキル</span>
					<span data-i18n="en">About, Career &amp; Skills</span>
				</h1>
				<p class="page-lead">${renderBilingual(PROFILE.heroHeadline)}</p>
			</div>
		</section>

		<section class="section">
			<div class="container">
				<div class="about-grid">
					<div>
						<div class="about-copy">
							${PROFILE.aboutParagraphs.map((p) => `<p>${renderBilingual(p)}</p>`).join("\n")}
						</div>

						<h2 class="subsection-title about-career-title">
							<span data-i18n="ja"># 経歴・活動</span>
							<span data-i18n="en"># Experience &amp; Activities</span>
						</h2>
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

		<section class="section reveal">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./principles.md</p>
						<h2 class="section-title">
							<span data-i18n="ja">大切にしていること</span>
							<span data-i18n="en">Engineering Principles</span>
						</h2>
					</div>
					<a href="/docs" class="btn btn-secondary">
						<span data-i18n="ja">開発規約を読む →</span>
						<span data-i18n="en">Read Guidelines →</span>
					</a>
				</div>

				<div class="mcp-pillars">
					${principlesHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="contact">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./links.json</p>
						<h2 class="section-title">
							<span data-i18n="ja">リンク・お問い合わせ</span>
							<span data-i18n="en">Links &amp; Contact</span>
						</h2>
					</div>
					<a href="/work" class="btn btn-primary">
						<span data-i18n="ja">お仕事メニューを見る →</span>
						<span data-i18n="en">Work With Me →</span>
					</a>
				</div>

				<div class="contact-grid">
					${contactHtml}
				</div>
			</div>
		</section>
	`;

	return renderLayout({
		title:
			lang === "en"
				? "About & Career — kyosuke"
				: "自己紹介・経歴・スキル — kyosuke",
		description: lang === "en" ? PROFILE.heroLead.en : PROFILE.heroLead.ja,
		lang,
		activeNav: "about",
		modeLabel: "ABOUT",
		bufferName: "kyosuke/about.md",
		bodyHtml,
	});
}
