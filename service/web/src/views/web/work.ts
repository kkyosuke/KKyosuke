import { GUIDELINE_DOCS } from "../../data/docs";
import { PROFILE, type SupportedLang } from "../../data/profile";
import {
	type DecisionAxis,
	WORK_DATA,
	type WorkOffering,
} from "../../data/work";
import { escapeHtml } from "../../lib/markdown";
import { renderBilingual, renderLayout } from "./layout";

function renderDecisionAxisCard(axis: DecisionAxis): string {
	return `
		<article class="stance-card">
			<div class="stance-code">${escapeHtml(axis.code)} / ${escapeHtml(axis.label)}</div>
			<h3 class="stance-title">${renderBilingual(axis.title)}</h3>
			<p class="stance-desc">${renderBilingual(axis.description)}</p>
		</article>`;
}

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
					<span data-i18n="ja">こんな状況におすすめ</span>
					<span data-i18n="en">Recommended when</span>
				</h3>
				<ul class="service-highlights">
					${offering.recommendedFor.map((r) => `<li>${renderBilingual(r)}</li>`).join("")}
				</ul>

				<h3 class="work-subhead">
					<span data-i18n="ja">一緒に進めること</span>
					<span data-i18n="en">How we work together</span>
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
	const decisionAxesHtml = WORK_DATA.decisionAxes
		.map(renderDecisionAxisCard)
		.join("\n");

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
						<span data-i18n="ja">まずは気軽に相談する →</span>
						<span data-i18n="en">Start a Conversation →</span>
					</a>
					<a href="/about" class="btn btn-secondary">
						<span data-i18n="ja">立ち位置・スタンス（/about）</span>
						<span data-i18n="en">About &amp; Philosophy</span>
					</a>
					<a href="/products" class="btn btn-ghost">
						<span data-i18n="ja">制作物・実績を見る →</span>
						<span data-i18n="en">See Products →</span>
					</a>
				</div>
			</div>
		</section>

		<section class="section" id="decision-basis">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">01 / DECISION &amp; DELIVERY</p>
						<h2 class="section-title">
							<span data-i18n="ja">何をベースに最適解を検討し、どう届けるか</span>
							<span data-i18n="en">How I Evaluate What's Optimal — Through Delivery</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">「システムを作る」「AI を入れる」を前提にせず、3 つの軸から本当に効く打ち手と現場に届く形を見極めます。</span>
							<span data-i18n="en">Rather than assuming code or AI is the answer, every engagement is anchored on three criteria from framing through lasting rollout.</span>
						</p>
					</div>
				</div>

				<div class="stance-grid">
					${decisionAxesHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="offerings">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">02 / OFFERINGS</p>
						<h2 class="section-title">
							<span data-i18n="ja">伴走メニュー</span>
							<span data-i18n="en">Ways We Can Partner</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">スポットの壁打ち・勉強会から、構想〜実装・定着までの中長期伴走まで、状況に合わせて柔軟に設計します。</span>
							<span data-i18n="en">Flexible formats from focused workshops and advisory sessions to ongoing product delivery partnerships.</span>
						</p>
					</div>
				</div>

				<div class="work-grid">
					${offeringsHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="process">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">03 / PROCESS</p>
						<h2 class="section-title">
							<span data-i18n="ja">ご相談からの伴走ステップ</span>
							<span data-i18n="en">How We Move Forward</span>
						</h2>
					</div>
				</div>

				<div class="mcp-pillars">
					${stepsHtml}
				</div>

				<h3 class="subsection-title work-proof-title">
					<span data-i18n="ja"># デリバリー品質を支える公開ガイドライン（/docs）</span>
					<span data-i18n="en"># Engineering Standards Supporting Every Delivery (/docs)</span>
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
						<p class="eyebrow-label eyebrow-label-primary">04 / CONTACT</p>
						<h2 class="section-title">
							<span data-i18n="ja">まずは「実現したいこと」から、話しませんか。</span>
							<span data-i18n="en">Start With What You Want to Achieve</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">「システムを作るべきか分からない」「AI で業務を楽にしたいが最初の一歩を相談したい」——そんな段階からいつでもお気軽にご連絡ください。</span>
							<span data-i18n="en">Whether you have a clear roadmap or just a rough idea of what you want to simplify, feel free to reach out anytime.</span>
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
				? "Work With Me — Optimal Framing, Delivery Partnership & AI Workshops · kyosuke"
				: "お仕事・伴走のご相談（最適解検討・開発・IT顧問・AI勉強会） — kyosuke",
		description: lang === "en" ? WORK_DATA.lead.en : WORK_DATA.lead.ja,
		lang,
		activeNav: "work",
		modeLabel: "WORK",
		bufferName: "kyosuke/work.md",
		bodyHtml,
	});
}
