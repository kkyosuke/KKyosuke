import { DEFAULT_LANG, type SupportedLang } from "../../../shared/lang";
import {
	CONTACT_EMAIL_HREF,
	LEGAL_PATH,
	SECURITY_TXT_PATH,
} from "../config/constants";
import { type ResolvedWebEnv, resolveWebEnv } from "../config/env";
import {
	getServiceAddendaFor,
	LEGAL_DOCUMENTS,
	LEGAL_LAST_UPDATED,
	LEGAL_OPERATOR,
	LEGAL_SERVICE_SCOPE,
	type LegalDocument,
	type LegalSection,
	SERVICE_ADDENDA,
	type ServicePolicyAddendum,
} from "../data/legal";
import { renderSecurityTxt } from "../lib/discovery";
import {
	EXTERNAL_LINK_ATTRS,
	escapeHtml,
	renderExternalAttrs,
} from "../lib/html";
import { renderBilingual } from "./components";
import { renderLayout } from "./layout";
import {
	buildBilingualAlternates,
	buildLegalWebPageJsonLd,
} from "./seo-schemas";

function localizeInternalHref(href: string, lang: SupportedLang): string {
	if (lang !== "en") {
		return href;
	}
	const hashIndex = href.indexOf("#");
	const base = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
	if (/[?&]lang=/.test(base)) {
		return href;
	}
	const hash = hashIndex >= 0 ? href.slice(hashIndex) : "";
	const separator = base.includes("?") ? "&" : "?";
	return `${base}${separator}lang=en${hash}`;
}

function resolveSafeAddendumLink(
	item: ServicePolicyAddendum,
	lang: SupportedLang,
): { href: string; external: boolean } | undefined {
	if (!item.href) {
		return undefined;
	}
	if (item.href.startsWith("/") && !item.href.startsWith("//")) {
		return {
			href: localizeInternalHref(item.href, lang),
			external: Boolean(item.external),
		};
	}
	if (item.href.startsWith("https://")) {
		return { href: item.href, external: item.external ?? true };
	}
	return undefined;
}

function renderLegalNavTabs(activePath: string, lang: SupportedLang): string {
	const items = [
		{
			path: LEGAL_PATH,
			label: { ja: "一覧 (/legal)", en: "Overview (/legal)" },
		},
		...LEGAL_DOCUMENTS.map((doc) => ({
			path: doc.path,
			label: doc.shortTitle,
		})),
	];

	const linksHtml = items
		.map((item) => {
			const isActive = item.path === activePath;
			const activeSuffix = isActive ? " is-active" : "";
			const currentAttr = isActive ? ' aria-current="page"' : "";
			const href = localizeInternalHref(item.path, lang);
			return `<a href="${escapeHtml(href)}" class="legal-tab${activeSuffix}"${currentAttr}>${renderBilingual(item.label)}</a>`;
		})
		.join("\n");

	return `<nav class="legal-tabs" aria-label="Legal & policy navigation">${linksHtml}</nav>`;
}

function renderLegalSectionBlock(section: LegalSection): string {
	const paragraphsHtml = section.paragraphs
		.map((paragraph) => `<p>${renderBilingual(paragraph)}</p>`)
		.join("\n");
	const bulletsHtml = section.bullets
		? `<ul class="legal-list">${section.bullets
				.map((item) => `<li>${renderBilingual(item)}</li>`)
				.join("\n")}</ul>`
		: "";

	return `
		<article class="legal-article" id="${escapeHtml(section.id)}">
			<div class="legal-article-head">
				<span class="legal-article-num">${escapeHtml(section.num)}</span>
				<h2 class="legal-article-title">${renderBilingual(section.title)}</h2>
			</div>
			<div class="legal-paragraphs">
				${paragraphsHtml}
				${bulletsHtml}
			</div>
		</article>`;
}

export function renderServiceAddendaSection(
	docId: "terms" | "privacy",
	addenda: readonly ServicePolicyAddendum[] = SERVICE_ADDENDA,
	lang: SupportedLang = DEFAULT_LANG,
): string {
	const matched = getServiceAddendaFor(docId, addenda);
	const bodyHtml =
		matched.length > 0
			? matched
					.map((item) => {
						const safeLink = resolveSafeAddendumLink(item, lang);
						const suffix = safeLink?.external ? " ↗" : " →";
						const linkHtml = safeLink
							? `<a class="legal-inline-link" href="${escapeHtml(safeLink.href)}"${renderExternalAttrs(safeLink.external)}><span data-i18n="ja">詳細を見る${suffix}</span><span data-i18n="en">Read details${suffix}</span></a>`
							: "";
						return `
						<div class="legal-addenda-card" data-addendum-service="${escapeHtml(item.serviceId)}">
							<div class="legal-article-head">
								<span class="meta-label">${escapeHtml(item.effectiveDate)}</span>
								<h3 class="pillar-title">${renderBilingual(item.serviceName)}</h3>
							</div>
							<p class="pillar-desc">${renderBilingual(item.summary)}</p>
							${linkHtml}
						</div>`;
					})
					.join("\n")
			: `
				<div class="legal-addenda-card">
					<p class="pillar-desc">${renderBilingual(LEGAL_SERVICE_SCOPE.addendaNotice)}</p>
				</div>`;

	return `
		<article class="legal-article" id="service-addenda">
			<div class="legal-article-head">
				<span class="legal-article-num">++</span>
				<h2 class="legal-article-title">
					<span data-i18n="ja">サービス別特約</span>
					<span data-i18n="en">Service-Specific Addenda</span>
				</h2>
			</div>
			<div class="legal-paragraphs">
				${bodyHtml}
			</div>
		</article>`;
}

function renderSecurityTxtPanel(
	doc: LegalDocument,
	env: ResolvedWebEnv,
): string {
	const sectionNum = String(doc.sections.length + 1).padStart(2, "0");
	const securityTxtBody = renderSecurityTxt(
		env.SITE_URL,
		LEGAL_OPERATOR.contactEmail,
	);
	return `
		<article class="legal-article" id="security-txt">
			<div class="legal-article-head">
				<span class="legal-article-num">${sectionNum}</span>
				<h2 class="legal-article-title">
					<span data-i18n="ja">RFC 9116 準拠 security.txt</span>
					<span data-i18n="en">RFC 9116 security.txt</span>
				</h2>
			</div>
			<div class="legal-paragraphs">
				<p>
					<span data-i18n="ja">自動ツールおよびセキュリティ研究者向けに、<a class="legal-inline-link" href="${SECURITY_TXT_PATH}">${SECURITY_TXT_PATH}</a> にて機械可読な連絡先メタデータを配信しています。</span>
					<span data-i18n="en">Machine-readable security contact metadata is served at <a class="legal-inline-link" href="${SECURITY_TXT_PATH}">${SECURITY_TXT_PATH}</a>.</span>
				</p>
				<div class="panel arch-panel">
					<div class="panel-bar">
						<span class="mono">${SECURITY_TXT_PATH}</span>
						<button type="button" class="copy-btn" data-copy-text="${escapeHtml(securityTxtBody)}">yy copy</button>
					</div>
					<div class="code-panel-body">
						<pre class="legal-security-pre arch-pre"><code>${escapeHtml(securityTxtBody)}</code></pre>
					</div>
				</div>
			</div>
		</article>`;
}

function renderLegalDocumentAside(
	doc: LegalDocument,
	lang: SupportedLang,
): string {
	const tocItems = doc.sections.map(
		(section) => `
			<li>
				<a class="legal-toc-link" href="#${escapeHtml(section.id)}">
					<span class="legal-toc-num">${escapeHtml(section.num)}</span>
					<span>${renderBilingual(section.title)}</span>
				</a>
			</li>`,
	);
	if (doc.id === "terms" || doc.id === "privacy") {
		tocItems.push(`
			<li>
				<a class="legal-toc-link" href="#service-addenda">
					<span class="legal-toc-num">++</span>
					<span><span data-i18n="ja">サービス別特約</span><span data-i18n="en">Service Addenda</span></span>
				</a>
			</li>`);
	} else {
		const securityTxtNum = String(doc.sections.length + 1).padStart(2, "0");
		tocItems.push(`
			<li>
				<a class="legal-toc-link" href="#security-txt">
					<span class="legal-toc-num">${securityTxtNum}</span>
					<span>security.txt</span>
				</a>
			</li>`);
	}

	const contactHref = localizeInternalHref(
		LEGAL_OPERATOR.contactPagePath,
		lang,
	);
	return `
		<aside class="legal-aside" aria-label="Document outline and contact">
			<nav class="legal-toc" aria-label="On this page">
				<div class="meta-label">ON THIS PAGE</div>
				<ol class="legal-toc-list">
					${tocItems.join("\n")}
				</ol>
			</nav>

			<div class="pillar-card case-cta-card">
				<div class="pillar-num">${escapeHtml(LEGAL_OPERATOR.tradeName)}</div>
				<h3 class="pillar-title">
					<span data-i18n="ja">お問い合わせ・ご請求窓口</span>
					<span data-i18n="en">Inquiries &amp; Requests</span>
				</h3>
				<p class="pillar-desc">
					<span data-i18n="ja">規約・個人情報の開示や削除請求、セキュリティ報告はこちらからご連絡ください。</span>
					<span data-i18n="en">Reach out for terms questions, data access/deletion requests, or security reports.</span>
				</p>
				<a href="${CONTACT_EMAIL_HREF}" class="contact-value">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a>
				<a href="${escapeHtml(contactHref)}" class="btn btn-primary case-cta-btn">
					<span data-i18n="ja">お問い合わせフォーム →</span>
					<span data-i18n="en">Contact Form →</span>
				</a>
			</div>
		</aside>`;
}

function renderLegalPagerNav(doc: LegalDocument, lang: SupportedLang): string {
	const currentIdx = LEGAL_DOCUMENTS.findIndex((item) => item.id === doc.id);
	const prevDoc =
		currentIdx > 0
			? LEGAL_DOCUMENTS[currentIdx - 1]
			: LEGAL_DOCUMENTS[LEGAL_DOCUMENTS.length - 1];
	const nextDoc =
		currentIdx >= 0 && currentIdx < LEGAL_DOCUMENTS.length - 1
			? LEGAL_DOCUMENTS[currentIdx + 1]
			: LEGAL_DOCUMENTS[0];

	return `
		<nav class="container case-nav" aria-label="Policy pagination">
			${
				prevDoc
					? `<a href="${escapeHtml(localizeInternalHref(prevDoc.path, lang))}" class="case-nav-link">
						<span class="meta-label">← PREV POLICY</span>
						<span class="case-nav-title">${renderBilingual(prevDoc.title)}</span>
					</a>`
					: ""
			}
			${
				nextDoc
					? `<a href="${escapeHtml(localizeInternalHref(nextDoc.path, lang))}" class="case-nav-link case-nav-next">
						<span class="meta-label">NEXT POLICY →</span>
						<span class="case-nav-title">${renderBilingual(nextDoc.title)}</span>
					</a>`
					: ""
			}
		</nav>`;
}

export function renderLegalDocumentPage(
	doc: LegalDocument,
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
	addenda: readonly ServicePolicyAddendum[] = SERVICE_ADDENDA,
): string {
	const sectionsHtml = doc.sections.map(renderLegalSectionBlock).join("\n");
	const extraSectionHtml =
		doc.id === "security"
			? renderSecurityTxtPanel(doc, env)
			: renderServiceAddendaSection(doc.id, addenda, lang);
	const homeHref = localizeInternalHref("/", lang);
	const legalHref = localizeInternalHref(LEGAL_PATH, lang);

	const bodyHtml = `
		<section class="page-hero" data-blame="kkyosuke · ${escapeHtml(doc.bufferName)} · ${escapeHtml(LEGAL_OPERATOR.tradeName)}">
			<div class="container">
				<nav class="breadcrumb" aria-label="Breadcrumb">
					<a href="${escapeHtml(homeHref)}">home</a>
					<span aria-hidden="true">/</span>
					<a href="${escapeHtml(legalHref)}">legal</a>
					<span aria-hidden="true">/</span>
					<span>${escapeHtml(doc.id)}</span>
				</nav>

				<p class="eyebrow-label">${escapeHtml(doc.eyebrow)}</p>
				<h1 class="page-title">${renderBilingual(doc.title)}</h1>
				<p class="page-lead">${renderBilingual(doc.summary)}</p>
				${renderLegalNavTabs(doc.path, lang)}

				<div class="case-meta-grid">
					<div class="meta-cell">
						<span class="meta-label">OPERATOR</span>
						<span class="meta-value">${escapeHtml(LEGAL_OPERATOR.tradeName)}</span>
					</div>
					<div class="meta-cell">
						<span class="meta-label">UPDATED</span>
						<span class="meta-value mono">${escapeHtml(doc.lastUpdated)}</span>
					</div>
					<div class="meta-cell meta-cell-wide">
						<span class="meta-label">CONTACT</span>
						<span class="meta-value"><a class="legal-inline-link mono" href="${CONTACT_EMAIL_HREF}">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a></span>
					</div>
				</div>
			</div>
		</section>

		<section class="section">
			<div class="container legal-layout">
				<div class="legal-main">
					<div class="legal-callout" role="note">
						<span class="meta-label">NOTE</span>
						<p>${renderBilingual(doc.governingLanguageNote)}</p>
					</div>
					${sectionsHtml}
					${extraSectionHtml}
				</div>

				${renderLegalDocumentAside(doc, lang)}
			</div>

			${renderLegalPagerNav(doc, lang)}
		</section>`;

	const alternatePaths = buildBilingualAlternates(doc.path);
	const canonicalPath = lang === "en" ? alternatePaths.en : alternatePaths.ja;
	const pageTitle = `${doc.title[lang]} — ${LEGAL_OPERATOR.tradeName}`;
	return renderLayout({
		title: pageTitle,
		description: doc.description[lang],
		lang,
		activeNav: "none",
		modeLabel: doc.modeLabel,
		bufferName: doc.bufferName,
		siteUrl: env.SITE_URL,
		canonicalPath,
		alternatePaths,
		ogType: "website",
		jsonLd: buildLegalWebPageJsonLd({
			title: pageTitle,
			description: doc.description[lang],
			path: canonicalPath,
			lang,
			siteUrl: env.SITE_URL,
			dateModified: doc.lastUpdated,
		}),
		mcpUrl: env.MCP_URL,
		bodyHtml,
	});
}

function renderLegalHubCards(lang: SupportedLang): string {
	return LEGAL_DOCUMENTS.map(
		(doc, idx) => `
		<a class="pillar-card" href="${escapeHtml(localizeInternalHref(doc.path, lang))}">
			<div class="pillar-num">${String(idx + 1).padStart(2, "0")} // ${escapeHtml(doc.id.toUpperCase())}</div>
			<h2 class="pillar-title">${renderBilingual(doc.title)}</h2>
			<p class="pillar-desc">${renderBilingual(doc.summary)}</p>
			<span class="service-link">
				<span data-i18n="ja">本文を読む →</span>
				<span data-i18n="en">Read policy →</span>
			</span>
		</a>`,
	).join("\n");
}

function renderLegalScopeSection(): string {
	const examplesHtml = LEGAL_SERVICE_SCOPE.personalExamples
		.map((item) => `<li>${renderBilingual(item)}</li>`)
		.join("\n");

	return `
		<section class="section reveal" id="scope">
			<div class="container">
				<div class="section-header">
					<div>
						<p class="eyebrow-label">01 / SCOPE &amp; ENTITIES</p>
						<h2 class="section-title">
							<span data-i18n="ja">対象サービスと運営主体の区分</span>
							<span data-i18n="en">Covered Services &amp; Operator Distinction</span>
						</h2>
					</div>
				</div>

				<div class="legal-scope-grid">
					<article class="legal-scope-card">
						<div class="stance-code">PERSONAL // ${escapeHtml(LEGAL_OPERATOR.tradeName)}</div>
						<h3 class="stance-title">
							<span data-i18n="ja">${escapeHtml(LEGAL_OPERATOR.tradeName)} 提供サービス全般</span>
							<span data-i18n="en">All ${escapeHtml(LEGAL_OPERATOR.tradeName)} Services</span>
						</h3>
						<p class="stance-desc">${renderBilingual(LEGAL_SERVICE_SCOPE.personalSummary)}</p>
						<ul class="service-highlights">
							${examplesHtml}
						</ul>
						<p class="stance-desc">${renderBilingual(LEGAL_SERVICE_SCOPE.addendaNotice)}</p>
					</article>

					<article class="legal-scope-card">
						<div class="stance-code">CORPORATE // ACCELHACK INC.</div>
						<h3 class="stance-title">
							<span data-i18n="ja">${escapeHtml(LEGAL_OPERATOR.accelhackName.ja)} 提供サービス（別主体）</span>
							<span data-i18n="en">${escapeHtml(LEGAL_OPERATOR.accelhackName.en)} Services (Separate Entity)</span>
						</h3>
						<p class="stance-desc">${renderBilingual(LEGAL_SERVICE_SCOPE.corporateSummary)}</p>
						<div class="hero-actions">
							<a class="btn btn-secondary" href="${escapeHtml(LEGAL_OPERATOR.accelhackUrl)}"${EXTERNAL_LINK_ATTRS}>
								<span data-i18n="ja">${escapeHtml(LEGAL_OPERATOR.accelhackName.ja)} 公式サイト ↗</span>
								<span data-i18n="en">${escapeHtml(LEGAL_OPERATOR.accelhackName.en)} Official Site ↗</span>
							</a>
						</div>
					</article>
				</div>
			</div>
		</section>`;
}

function renderLegalHubHero(lang: SupportedLang): string {
	const homeHref = localizeInternalHref("/", lang);
	return `
		<section class="page-hero" data-blame="kkyosuke · legal/index.md · ${escapeHtml(LEGAL_OPERATOR.tradeName)}">
			<div class="container">
				<nav class="breadcrumb" aria-label="Breadcrumb">
					<a href="${escapeHtml(homeHref)}">home</a>
					<span aria-hidden="true">/</span>
					<span>legal</span>
				</nav>

				<p class="section-cmd"><span class="section-cmd-dim">$</span> ls -la ./legal</p>
				<h1 class="page-title">
					<span data-i18n="ja">利用規約・ポリシー・運営情報</span>
					<span data-i18n="en">Legal, Policies &amp; Security</span>
				</h1>
				<p class="page-lead">
					<span data-i18n="ja">個人屋号 ${escapeHtml(LEGAL_OPERATOR.tradeName)} が提供する各種サービス共通の利用規約、プライバシーポリシー、およびセキュリティ報告窓口をまとめています。</span>
					<span data-i18n="en">Shared Terms of Service, Privacy Policy, and Security Disclosure Policy for services operated independently under ${escapeHtml(LEGAL_OPERATOR.tradeName)}.</span>
				</p>
				${renderLegalNavTabs(LEGAL_PATH, lang)}

				<div class="case-meta-grid">
					<div class="meta-cell">
						<span class="meta-label">TRADE NAME</span>
						<span class="meta-value">${escapeHtml(LEGAL_OPERATOR.tradeName)}</span>
					</div>
					<div class="meta-cell">
						<span class="meta-label">OPERATOR</span>
						<span class="meta-value">${renderBilingual(LEGAL_OPERATOR.representative)}</span>
					</div>
					<div class="meta-cell">
						<span class="meta-label">UPDATED</span>
						<span class="meta-value mono">${escapeHtml(LEGAL_LAST_UPDATED)}</span>
					</div>
					<div class="meta-cell">
						<span class="meta-label">CONTACT</span>
						<span class="meta-value"><a class="legal-inline-link mono" href="${CONTACT_EMAIL_HREF}">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a></span>
					</div>
				</div>
			</div>
		</section>`;
}

function renderLegalHubContactSection(lang: SupportedLang): string {
	const contactHref = localizeInternalHref(
		LEGAL_OPERATOR.contactPagePath,
		lang,
	);
	return `
		<section class="section reveal" id="legal-contact">
			<div class="container">
				<div class="about-cta-panel">
					<p class="eyebrow-label eyebrow-label-primary">02 / SUPPORT &amp; REQUESTS</p>
					<h2 class="section-title">
						<span data-i18n="ja">規約・個人情報・セキュリティに関するお問い合わせ</span>
						<span data-i18n="en">Policy, Data Deletion &amp; Security Inquiries</span>
					</h2>
					<p class="section-desc">
						<span data-i18n="ja">各種サービスの利用規約に関するご質問、保有データの開示・削除のご請求、脆弱性のご報告は下記窓口より受け付けています。</span>
						<span data-i18n="en">For terms inquiries, personal data access/deletion requests, or coordinated security reports, reach out via the channels below.</span>
					</p>
					<div class="hero-actions about-cta-actions">
						<a href="${escapeHtml(contactHref)}" class="btn btn-primary">
							<span data-i18n="ja">お問い合わせフォームを開く →</span>
							<span data-i18n="en">Open Contact Form →</span>
						</a>
						<button type="button" class="btn btn-secondary" data-copy-text="${escapeHtml(LEGAL_OPERATOR.contactEmail)}">${escapeHtml(LEGAL_OPERATOR.contactEmail)} · copy</button>
						<a href="${SECURITY_TXT_PATH}" class="btn btn-ghost">security.txt →</a>
					</div>
				</div>
			</div>
		</section>`;
}

export function renderLegalHubPage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const bodyHtml = `
		${renderLegalHubHero(lang)}

		<section class="section">
			<div class="container">
				<div class="pillars-grid">
					${renderLegalHubCards(lang)}
				</div>
			</div>
		</section>

		${renderLegalScopeSection()}
		${renderLegalHubContactSection(lang)}`;

	const alternatePaths = buildBilingualAlternates(LEGAL_PATH);
	const canonicalPath = lang === "en" ? alternatePaths.en : alternatePaths.ja;
	const pageTitle =
		lang === "en"
			? `Legal & Policies — ${LEGAL_OPERATOR.tradeName}`
			: `利用規約・プライバシーポリシー・セキュリティ — ${LEGAL_OPERATOR.tradeName}`;
	const description =
		lang === "en"
			? `Shared Terms of Service, Privacy Policy, and Security Disclosure Policy for ${LEGAL_OPERATOR.tradeName}.`
			: `${LEGAL_OPERATOR.tradeName} が提供する各種サービスの利用規約・プライバシーポリシー・セキュリティポリシー一覧。`;
	return renderLayout({
		title: pageTitle,
		description,
		lang,
		activeNav: "none",
		modeLabel: "LEGAL",
		bufferName: "legal/index.md",
		siteUrl: env.SITE_URL,
		canonicalPath,
		alternatePaths,
		ogType: "website",
		jsonLd: buildLegalWebPageJsonLd({
			title: pageTitle,
			description,
			path: canonicalPath,
			lang,
			siteUrl: env.SITE_URL,
			dateModified: LEGAL_LAST_UPDATED,
		}),
		mcpUrl: env.MCP_URL,
		bodyHtml,
	});
}
