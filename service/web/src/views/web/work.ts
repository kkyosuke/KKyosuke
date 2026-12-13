import { GUIDELINE_DOCS } from "../../data/docs";
import { PROFILE, type SupportedLang } from "../../data/profile";
import { WORK_DATA, type WorkOffering } from "../../data/work";
import { escapeHtml } from "../../lib/markdown";
import { renderBilingual, renderLayout } from "./layout";

function renderOfferingDetailCard(offering: WorkOffering): string {
	return `
		<article class="service-card" id="offering-${escapeHtml(offering.id)}">
			<div class="service-chrome">
				<span class="service-eyebrow">${escapeHtml(offering.num)}</span>
				<span class="service-status">
					<span data-i18n="ja">相談受付中</span>
					<span data-i18n="en">Available</span>
				</span>
			</div>
			<div class="service-body">
				<h2 class="work-card-title">${renderBilingual(offering.title)}</h2>
				<p class="service-desc">${renderBilingual(offering.summary)}</p>

				<h3 class="work-subhead">
					<span data-i18n="ja">こんな課題におすすめ</span>
					<span data-i18n="en">Recommended for</span>
				</h3>
				<ul class="service-highlights">
					${offering.recommendedFor.map((r) => `<li>${renderBilingual(r)}</li>`).join("")}
				</ul>

				<h3 class="work-subhead">
					<span data-i18n="ja">主な支援内容</span>
					<span data-i18n="en">What I deliver</span>
				</h3>
				<ul class="service-highlights">
					${offering.deliverables.map((d) => `<li>${renderBilingual(d)}</li>`).join("")}
				</ul>

				<div class="service-footer">
					<div class="tag-row">
						${offering.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
					</div>
				</div>
			</div>
		</article>`;
}

export function renderWorkPage(lang: SupportedLang = "ja"): string {
	const offeringsHtml = WORK_DATA.offerings
		.map(renderOfferingDetailCard)
		.join("\n");

	const stepsHtml = WORK_DATA.steps
		.map(
			(step) => `
			<div class="pillar-card">
				<div class="pillar-num">STEP ${escapeHtml(step.step)}</div>
				<h3 class="pillar-title">${renderBilingual(step.title)}</h3>
				<p class="pillar-desc">${renderBilingual(step.description)}</p>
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

	const guidelinesRowHtml = GUIDELINE_DOCS.map(
		(doc) => `
			<a class="setup-card" href="/docs/${lang}/${escapeHtml(doc.slug)}" data-doc-slug="${escapeHtml(doc.slug)}">
				<span class="setup-card-title">${renderBilingual(doc.title)}</span>
				<p class="setup-card-desc">${renderBilingual(doc.summary)}</p>
			</a>`,
	).join("\n");

	const bodyHtml = `
		<section class="page-hero">
			<div class="container">
				<p class="open-badge">
					<span class="open-dot" aria-hidden="true"></span>
					${renderBilingual(PROFILE.availability.badge)}
				</p>
				<h1 class="page-title">${renderBilingual(WORK_DATA.headline)}</h1>
				<p class="page-lead">${renderBilingual(WORK_DATA.lead)}</p>
				<div class="hero-actions">
					<a href="#contact" class="btn btn-primary">
						<span data-i18n="ja">$ contact --open（連絡先へ）</span>
						<span data-i18n="en">$ contact --open</span>
					</a>
					<a href="/products" class="btn btn-secondary">
						<span data-i18n="ja">制作物・実績を見る →</span>
						<span data-i18n="en">See Products →</span>
					</a>
				</div>
			</div>
		</section>

		<section class="section">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./work/offerings.toml</p>
						<h2 class="section-title">
							<span data-i18n="ja">対応できること</span>
							<span data-i18n="en">How We Can Work Together</span>
						</h2>
					</div>
				</div>

				<div class="work-grid">
					${offeringsHtml}
				</div>
			</div>
		</section>

		<section class="section reveal">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./work/process.md</p>
						<h2 class="section-title">
							<span data-i18n="ja">ご相談からの流れ</span>
							<span data-i18n="en">Engagement Flow</span>
						</h2>
					</div>
				</div>

				<div class="mcp-pillars">
					${stepsHtml}
				</div>

				<h3 class="subsection-title work-proof-title">
					<span data-i18n="ja"># 普段の開発品質・レビュー基準（公開ドキュメント）</span>
					<span data-i18n="en"># Engineering Standards Practiced in Every Engagement</span>
				</h3>
				<div class="work-guidelines-grid">
					${guidelinesRowHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="contact">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="section-cmd"><span class="section-cmd-dim">$</span> cat ./contact.json</p>
						<h2 class="section-title">
							<span data-i18n="ja">お問い合わせ・連絡先</span>
							<span data-i18n="en">Get in Touch</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">開発・IT顧問・Claude Code 勉強会のご相談、カジュアルな技術談義までいつでもお気軽にご連絡ください。</span>
							<span data-i18n="en">Reach out anytime for software development, IT advisory, Claude Code workshops, or a quick chat.</span>
						</p>
					</div>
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
				? "Work With Me — Development, IT Advisory & AI Workshops · kyosuke"
				: "お仕事のご相談（開発・IT顧問・AI勉強会） — kyosuke",
		description: lang === "en" ? WORK_DATA.lead.en : WORK_DATA.lead.ja,
		lang,
		activeNav: "work",
		modeLabel: "WORK",
		bufferName: "kyosuke/work.md",
		bodyHtml,
	});
}
