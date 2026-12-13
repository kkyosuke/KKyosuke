import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import {
	type ActivityEntry,
	type CapabilityLayer,
	type CareerEntry,
	PROFILE,
} from "../data/profile";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "../lib/html";
import { CONTACT_FORM_JS_HREF } from "./assets";
import {
	renderBilingual,
	renderContactCards,
	renderPrincipleCard,
	renderTagRow,
} from "./components";
import { renderContactForm, renderContactFormScript } from "./contact-form";
import { renderLayout } from "./layout";
import { buildBilingualAlternates, buildPersonJsonLd } from "./seo-schemas";

function renderHeroHeadlineLines(): string {
	const jaHtml = PROFILE.heroHeadlineLines.ja
		.map((line) => escapeHtml(line))
		.join("<br />");
	const enHtml = PROFILE.heroHeadlineLines.en
		.map((line) => escapeHtml(line))
		.join("<br />");
	return `<span data-i18n="ja">${jaHtml}</span><span data-i18n="en">${enHtml}</span>`;
}

function renderIdentityCard(): string {
	const valuesHtml = PROFILE.valuesProvided
		.map(
			(item) => `
			<li class="identity-value-item">
				<span class="identity-value-dot" aria-hidden="true"></span>
				<span>
					<strong class="identity-value-title">${renderBilingual(item.title)}</strong>
					<span class="identity-value-sep"> — </span>
					<span class="identity-value-desc">${renderBilingual(item.description)}</span>
				</span>
			</li>`,
		)
		.join("\n");

	return `
		<aside class="identity-card" aria-label="Identity summary">
			<div class="identity-card-head">
				<div>
					<div class="identity-card-name">${escapeHtml(PROFILE.name)}</div>
					<div class="identity-card-handle">${escapeHtml(PROFILE.handle)} · ${renderBilingual(PROFILE.location)}</div>
				</div>
				<a class="identity-card-org" href="${escapeHtml(PROFILE.links.accelhack)}"${EXTERNAL_LINK_ATTRS}>${renderBilingual(PROFILE.affiliation)}</a>
			</div>

			<dl class="identity-dl">
				<div class="identity-dl-block">
					<dt class="identity-dt">
						<span data-i18n="ja">提供している価値</span>
						<span data-i18n="en">What I Provide</span>
					</dt>
					<dd class="identity-dd">
						<ul class="identity-values">
							${valuesHtml}
						</ul>
					</dd>
				</div>

				<div class="identity-dl-block identity-dl-divider">
					<dt class="identity-dt">
						<span data-i18n="ja">関わり方</span>
						<span data-i18n="en">Engagement Style</span>
					</dt>
					<dd class="identity-dd identity-style-text">
						${renderBilingual(PROFILE.engagementStyle)}
					</dd>
				</div>
			</dl>
		</aside>`;
}

function renderActivityEntry(activity: ActivityEntry): string {
	const dotClass = activity.current
		? "activity-dot activity-dot-current"
		: "activity-dot";
	const periodClass = activity.current
		? "activity-period activity-period-current"
		: "activity-period";
	const orgHtml = activity.organizationUrl
		? `<a class="career-org-link" href="${escapeHtml(activity.organizationUrl)}"${EXTERNAL_LINK_ATTRS}>${renderBilingual(activity.organization)}</a>`
		: renderBilingual(activity.organization);
	const cardsHtml = activity.highlights
		.map(
			(item) => `
			<a class="activity-mini-card" href="${escapeHtml(item.href)}">
				<div class="activity-mini-title">
					<span>${renderBilingual(item.name)}</span>
					<span class="activity-mini-arrow" aria-hidden="true">→</span>
				</div>
				<p class="activity-mini-desc">${renderBilingual(item.summary)}</p>
			</a>`,
		)
		.join("\n");

	return `
		<article class="activity-item">
			<span class="${dotClass}" aria-hidden="true"></span>
			<div class="activity-head">
				<span class="${periodClass}">${escapeHtml(activity.period)}</span>
				<h3 class="activity-org">${orgHtml}</h3>
				<span class="activity-sub">${renderBilingual(activity.subtitle)}</span>
			</div>
			<p class="activity-summary">${renderBilingual(activity.summary)}</p>
			<div class="activity-cards">
				${cardsHtml}
			</div>
		</article>`;
}

function renderCapabilityLayer(layer: CapabilityLayer): string {
	const layerClass = layer.isCraftLayer
		? "capability-layer capability-layer-craft"
		: "capability-layer";
	const eyebrowClass =
		layer.id === "upper"
			? "capability-eyebrow capability-eyebrow-primary"
			: "capability-eyebrow";

	const detailHtml = layer.tags
		? `
			<div class="capability-craft-body">
				${renderTagRow(layer.tags)}
				${
					layer.footnote && layer.footnoteHref
						? `<p class="capability-footnote"><a href="${escapeHtml(layer.footnoteHref)}">${renderBilingual(layer.footnote)}</a></p>`
						: ""
				}
			</div>`
		: layer.summary
			? `<p class="capability-summary">${renderBilingual(layer.summary)}</p>`
			: "";

	return `
		<div class="${layerClass}">
			<div class="capability-head">
				<span class="${eyebrowClass}">${escapeHtml(layer.eyebrow)}</span>
				<h3 class="capability-title">${renderBilingual(layer.title)}</h3>
			</div>
			<div class="capability-body">
				${detailHtml}
			</div>
		</div>`;
}

function renderAboutHeroAndPhilosophySections(): string {
	const paragraphsHtml = PROFILE.aboutParagraphs
		.map((paragraph) => `<p>${renderBilingual(paragraph)}</p>`)
		.join("\n");

	return `
		<section class="page-hero about-hero" data-blame="kkyosuke · kyosuke/about.md · Mission &amp; Stances">
			<div class="container">
				<p class="eyebrow-label">ABOUT — KYOSUKE (${escapeHtml(PROFILE.handle)})</p>
				<h1 class="page-title about-hero-title">${renderHeroHeadlineLines()}</h1>
				<p class="page-lead about-hero-lead">${renderBilingual(PROFILE.heroLead)}</p>
				<div class="hero-actions">
					<a href="/work" class="btn btn-primary">
						<span data-i18n="ja">伴走・お仕事のご相談へ →</span>
						<span data-i18n="en">Work Together →</span>
					</a>
					<a href="#stance" class="btn btn-secondary">
						<span data-i18n="ja">大切にしているスタンスを読む</span>
						<span data-i18n="en">How I Think &amp; Partner</span>
					</a>
				</div>
			</div>
		</section>

		<section class="section" id="philosophy">
			<div class="container">
				<div class="about-philosophy-grid">
					<div>
						<p class="eyebrow-label">01 / PHILOSOPHY</p>
						<h2 class="section-title about-philosophy-title">${renderBilingual(PROFILE.philosophyHeading)}</h2>
						<div class="about-copy">
							${paragraphsHtml}
						</div>
					</div>

					${renderIdentityCard()}
				</div>
			</div>
		</section>`;
}

function renderAboutStanceAndActivitiesSections(): string {
	const stancesHtml = PROFILE.stances.map(renderPrincipleCard).join("\n");
	const activitiesHtml = PROFILE.activities.map(renderActivityEntry).join("\n");

	return `
		<section class="section reveal" id="stance">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">02 / HOW I APPROACH WORK</p>
						<h2 class="section-title">
							<span data-i18n="ja">大切にしている 3 つのスタンス</span>
							<span data-i18n="en">Three Principles Behind Every Engagement</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">「何を作るか」より先に「なぜやるのか・本当にそれが最適か」を問い、実際に人が楽になる状態まで伴走します。</span>
							<span data-i18n="en">Before writing a single line of code, I clarify the real objective, test whether it is the optimal path, and carry it through to delivery.</span>
						</p>
					</div>
				</div>

				<div class="stance-grid">
					${stancesHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="activities">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">03 / VISION IN ACTION</p>
						<h2 class="section-title">
							<span data-i18n="ja">やっていることはすべて、「自由をつくる」につながっている</span>
							<span data-i18n="en">Everything I build points to the same goal</span>
						</h2>
					</div>
					<a href="/products" class="btn btn-secondary">
						<span data-i18n="ja">プロダクト詳細一覧 →</span>
						<span data-i18n="en">Explore All Products →</span>
					</a>
				</div>

				<div class="activity-timeline" aria-label="Activities and initiatives">
					${activitiesHtml}
				</div>
			</div>
		</section>`;
}

function renderCareerEntry(entry: CareerEntry): string {
	const currentAttr = entry.current ? ' data-current="true"' : "";
	const titleHtml = entry.url
		? `<a class="career-org-link" href="${escapeHtml(entry.url)}"${EXTERNAL_LINK_ATTRS}>${renderBilingual(entry.title)}</a>`
		: renderBilingual(entry.title);
	const roleHtml = entry.role
		? `<span class="career-role">${renderBilingual(entry.role)}</span>`
		: "";

	return `
		<li class="career-entry"${currentAttr}>
			<span class="career-dot" aria-hidden="true"></span>
			<span class="career-period">${escapeHtml(entry.period)}</span>
			<div class="career-main">
				<h3 class="career-title">${titleHtml}</h3>
				${roleHtml}
			</div>
		</li>`;
}

function renderAboutCareerSection(): string {
	const careerHtml = PROFILE.career.map(renderCareerEntry).join("\n");

	return `
		<section class="section reveal" id="career">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">04 / CAREER</p>
						<h2 class="section-title">
							<span data-i18n="ja">経歴</span>
							<span data-i18n="en">Career &amp; Background</span>
						</h2>
					</div>
				</div>

				<div class="career-panel">
					<ol class="career-timeline" aria-label="Career history">
						${careerHtml}
					</ol>
				</div>
			</div>
		</section>`;
}

function renderAboutCapabilitiesAndContactSections(
	lang: SupportedLang,
	options: { turnstileSiteKey?: string; contactSent?: boolean },
): string {
	const layersHtml = PROFILE.capabilityLayers
		.map(renderCapabilityLayer)
		.join("\n");
	const emailChannel = PROFILE.contactChannels.find(
		(channel) => channel.id === "email",
	);
	const contactHtml = renderContactCards(PROFILE.contactChannels);

	return `
		<section class="section reveal" id="capabilities">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">05 / CAPABILITIES AS MEANS</p>
						<h2 class="section-title">
							<span data-i18n="ja">夢を現実に届けるための「武器」</span>
							<span data-i18n="en">The Layers I Bridge to Deliver</span>
						</h2>
						<p class="section-desc">
							<span data-i18n="ja">技術は目的ではなく、人の負担を減らし構想を形にするための手段です。上流の意思決定から実装・デリバリーまで一気通貫で扱えるからこそ、「絵に描いた餅」で終わらない伴走ができます。</span>
							<span data-i18n="en">Engineering is my craft, not my ceiling. Bridging strategy, product design, and hands-on implementation lets me turn ideas into real outcomes without losing clarity across layers.</span>
						</p>
					</div>
					<a href="/docs" class="btn btn-secondary">
						<span data-i18n="ja">開発ガイドライン（/docs） →</span>
						<span data-i18n="en">Engineering Guidelines →</span>
					</a>
				</div>

				<div class="capability-layers">
					${layersHtml}
				</div>
			</div>
		</section>

		<section class="section reveal" id="contact">
			<div class="container">
				<div class="about-cta-panel">
					<p class="eyebrow-label eyebrow-label-primary">06 / LET'S TALK</p>
					<h2 class="section-title">
						<span data-i18n="ja">「こんなことを実現したい」から、話しませんか。</span>
						<span data-i18n="en">Let's start with what you want to make possible.</span>
					</h2>
					<p class="section-desc">
						<span data-i18n="ja">「システムを作るべきかまだ分からない」「AI で日々の業務を楽にしたいが、どこから始めるのが最適か相談したい」——そんな構想段階からでも大歓迎です。本当に最適な形を一緒に見極め、届くところまで伴走します。</span>
						<span data-i18n="en">Even if you aren't sure whether software or AI is the right answer yet, reach out. We can sort out what is truly optimal together and chart a clear path to real delivery.</span>
					</p>

					<div class="hero-actions about-cta-actions">
						<a href="/work" class="btn btn-primary">
							<span data-i18n="ja">お仕事の進め方・メニューを見る →</span>
							<span data-i18n="en">See How We Can Work Together →</span>
						</a>
						${
							emailChannel
								? `<button type="button" class="btn btn-secondary" data-copy-text="${escapeHtml(emailChannel.value)}">${escapeHtml(emailChannel.value)} · copy</button>`
								: ""
						}
					</div>

					${renderContactForm({
						pageId: "about",
						pagePath: "/about",
						lang,
						turnstileSiteKey: options.turnstileSiteKey,
						contactSent: options.contactSent,
					})}

					<div class="contact-grid about-contact-grid">
						${contactHtml}
					</div>
				</div>
			</div>
		</section>`;
}

export function renderAboutPage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
	options: { turnstileSiteKey?: string; contactSent?: boolean } = {},
): string {
	const bodyHtml = `
		${renderAboutHeroAndPhilosophySections()}
		${renderAboutStanceAndActivitiesSections()}
		${renderAboutCareerSection()}
		${renderAboutCapabilitiesAndContactSections(lang, options)}
	`;

	const alternatePaths = buildBilingualAlternates("/about");
	return renderLayout({
		title:
			lang === "en"
				? "About — kyosuke | Freeing People Through Systems & AI"
				: "私について・スタンス — kyosuke | システムと AI でヒトを楽に、もっと自由に",
		description: lang === "en" ? PROFILE.heroLead.en : PROFILE.heroLead.ja,
		lang,
		activeNav: "about",
		modeLabel: "ABOUT",
		bufferName: "kyosuke/about.md",
		siteUrl: env.SITE_URL,
		canonicalPath: lang === "en" ? alternatePaths.en : alternatePaths.ja,
		alternatePaths,
		ogType: "profile",
		jsonLd: buildPersonJsonLd(env.SITE_URL),
		mcpUrl: env.MCP_URL,
		bodyHtml,
		extraScripts: renderContactFormScript(
			CONTACT_FORM_JS_HREF,
			options.turnstileSiteKey,
		),
	});
}
