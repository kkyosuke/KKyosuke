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

function renderLegalTabs(activePath: string, lang: SupportedLang): string {
	const items = [
		{ path: LEGAL_PATH, label: { ja: "一覧", en: "Overview" } },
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

	return `<nav class="legal-tabs" aria-label="Legal navigation">${linksHtml}</nav>`;
}

function renderLegalSection(section: LegalSection): string {
	const paragraphsHtml = section.paragraphs
		.map((paragraph) => `<p>${renderBilingual(paragraph)}</p>`)
		.join("\n");
	const bulletsHtml = section.bullets
		? `<ul class="legal-list">${section.bullets
				.map((item) => `<li>${renderBilingual(item)}</li>`)
				.join("\n")}</ul>`
		: "";

	return `
		<section class="legal-section" id="${escapeHtml(section.id)}">
			<h2 class="legal-section-title">
				<span class="legal-section-num">${escapeHtml(section.num)}</span>
				<span>${renderBilingual(section.title)}</span>
			</h2>
			${paragraphsHtml}
			${bulletsHtml}
		</section>`;
}

export function renderServiceAddendaSection(
	docId: "terms" | "privacy",
	addenda: readonly ServicePolicyAddendum[] = SERVICE_ADDENDA,
	lang: SupportedLang = DEFAULT_LANG,
): string {
	const matched = getServiceAddendaFor(docId, addenda);
	if (matched.length === 0) {
		return "";
	}
	const itemsHtml = matched
		.map((item) => {
			const safeLink = resolveSafeAddendumLink(item, lang);
			const suffix = safeLink?.external ? " ↗" : " →";
			const linkHtml = safeLink
				? ` <a class="legal-inline-link" href="${escapeHtml(safeLink.href)}"${renderExternalAttrs(safeLink.external)}><span data-i18n="ja">詳細${suffix}</span><span data-i18n="en">Details${suffix}</span></a>`
				: "";
			return `<li data-addendum-service="${escapeHtml(item.serviceId)}"><strong>${renderBilingual(item.serviceName)}</strong> (${escapeHtml(item.effectiveDate)}): ${renderBilingual(item.summary)}${linkHtml}</li>`;
		})
		.join("\n");

	return `
		<section class="legal-section" id="service-addenda">
			<h2 class="legal-section-title">
				<span class="legal-section-num">++</span>
				<span><span data-i18n="ja">サービス別特約</span><span data-i18n="en">Service-Specific Addenda</span></span>
			</h2>
			<ul class="legal-list">${itemsHtml}</ul>
		</section>`;
}

function renderSecurityTxtSection(
	doc: LegalDocument,
	env: ResolvedWebEnv,
): string {
	const num = String(doc.sections.length + 1).padStart(2, "0");
	const securityTxt = renderSecurityTxt(
		env.SITE_URL,
		LEGAL_OPERATOR.contactEmail,
	);
	return `
		<section class="legal-section" id="security-txt">
			<h2 class="legal-section-title">
				<span class="legal-section-num">${num}</span>
				<span>security.txt</span>
			</h2>
			<p>
				<span data-i18n="ja">RFC 9116 準拠のメタデータを <a class="legal-inline-link mono" href="${SECURITY_TXT_PATH}">${SECURITY_TXT_PATH}</a> で配信しています。</span>
				<span data-i18n="en">Machine-readable RFC 9116 metadata is served at <a class="legal-inline-link mono" href="${SECURITY_TXT_PATH}">${SECURITY_TXT_PATH}</a>.</span>
			</p>
			<pre class="legal-security-pre"><code>${escapeHtml(securityTxt)}</code></pre>
		</section>`;
}

export function renderLegalDocumentPage(
	doc: LegalDocument,
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
	addenda: readonly ServicePolicyAddendum[] = SERVICE_ADDENDA,
): string {
	const sectionsHtml = doc.sections.map(renderLegalSection).join("\n");
	const extraSectionHtml =
		doc.id === "security"
			? renderSecurityTxtSection(doc, env)
			: renderServiceAddendaSection(doc.id, addenda, lang);
	const homeHref = localizeInternalHref("/", lang);
	const legalHref = localizeInternalHref(LEGAL_PATH, lang);
	const contactHref = localizeInternalHref(
		LEGAL_OPERATOR.contactPagePath,
		lang,
	);

	const bodyHtml = `
		<section class="section">
			<div class="container legal-doc">
				<header class="legal-header">
					<nav class="breadcrumb" aria-label="Breadcrumb">
						<a href="${escapeHtml(homeHref)}">home</a>
						<span aria-hidden="true">/</span>
						<a href="${escapeHtml(legalHref)}">legal</a>
						<span aria-hidden="true">/</span>
						<span>${escapeHtml(doc.id)}</span>
					</nav>
					<h1 class="legal-title">${renderBilingual(doc.title)}</h1>
					<p class="legal-meta">${escapeHtml(LEGAL_OPERATOR.tradeName)} · <span data-i18n="ja">最終更新</span><span data-i18n="en">Updated</span>: ${escapeHtml(doc.lastUpdated)}</p>
					${renderLegalTabs(doc.path, lang)}
				</header>

				<div class="legal-body">
					${sectionsHtml}
					${extraSectionHtml}
				</div>

				<footer class="legal-foot">
					<p>
						<span data-i18n="ja">お問い合わせ: <a class="legal-inline-link mono" href="${CONTACT_EMAIL_HREF}">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a> / <a class="legal-inline-link" href="${escapeHtml(contactHref)}">お問い合わせフォーム</a></span>
						<span data-i18n="en">Contact: <a class="legal-inline-link mono" href="${CONTACT_EMAIL_HREF}">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a> / <a class="legal-inline-link" href="${escapeHtml(contactHref)}">Contact Form</a></span>
					</p>
					<p>${renderBilingual(doc.footnote)}</p>
				</footer>
			</div>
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

export function renderLegalHubPage(
	lang: SupportedLang = DEFAULT_LANG,
	env: ResolvedWebEnv = resolveWebEnv(),
): string {
	const homeHref = localizeInternalHref("/", lang);
	const contactHref = localizeInternalHref(
		LEGAL_OPERATOR.contactPagePath,
		lang,
	);
	const indexItemsHtml = LEGAL_DOCUMENTS.map(
		(doc, idx) => `
		<a class="legal-index-item" href="${escapeHtml(localizeInternalHref(doc.path, lang))}">
			<span class="legal-section-num">${String(idx + 1).padStart(2, "0")}</span>
			<div>
				<strong>${renderBilingual(doc.title)}</strong>
				<p>${renderBilingual(doc.description)}</p>
			</div>
			<span aria-hidden="true">→</span>
		</a>`,
	).join("\n");

	const bodyHtml = `
		<section class="section">
			<div class="container legal-doc">
				<header class="legal-header">
					<nav class="breadcrumb" aria-label="Breadcrumb">
						<a href="${escapeHtml(homeHref)}">home</a>
						<span aria-hidden="true">/</span>
						<span>legal</span>
					</nav>
					<h1 class="legal-title">
						<span data-i18n="ja">利用規約・ポリシー</span>
						<span data-i18n="en">Legal &amp; Policies</span>
					</h1>
					<p class="legal-meta">${escapeHtml(LEGAL_OPERATOR.tradeName)} (${escapeHtml(LEGAL_OPERATOR.representative)}) · <span data-i18n="ja">最終更新</span><span data-i18n="en">Updated</span>: ${escapeHtml(LEGAL_LAST_UPDATED)}</p>
					${renderLegalTabs(LEGAL_PATH, lang)}
				</header>

				<div class="legal-body">
					<div class="legal-index-list">
						${indexItemsHtml}
					</div>

					<section class="legal-section" id="scope">
						<h2 class="legal-section-title">
							<span class="legal-section-num">::</span>
							<span><span data-i18n="ja">対象サービスと運営区分</span><span data-i18n="en">Scope &amp; Operator</span></span>
						</h2>
						<p>${renderBilingual(LEGAL_SERVICE_SCOPE.personalSummary)}</p>
						<p>
							${renderBilingual(LEGAL_SERVICE_SCOPE.corporateSummary)}
							(<a class="legal-inline-link" href="${escapeHtml(LEGAL_OPERATOR.accelhackUrl)}"${EXTERNAL_LINK_ATTRS}>${renderBilingual(LEGAL_OPERATOR.accelhackName)} ↗</a>)
						</p>
					</section>
				</div>

				<footer class="legal-foot">
					<p>
						<span data-i18n="ja">お問い合わせ: <a class="legal-inline-link mono" href="${CONTACT_EMAIL_HREF}">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a> / <a class="legal-inline-link" href="${escapeHtml(contactHref)}">お問い合わせフォーム</a> / <a class="legal-inline-link mono" href="${SECURITY_TXT_PATH}">security.txt</a></span>
						<span data-i18n="en">Contact: <a class="legal-inline-link mono" href="${CONTACT_EMAIL_HREF}">${escapeHtml(LEGAL_OPERATOR.contactEmail)}</a> / <a class="legal-inline-link" href="${escapeHtml(contactHref)}">Contact Form</a> / <a class="legal-inline-link mono" href="${SECURITY_TXT_PATH}">security.txt</a></span>
					</p>
				</footer>
			</div>
		</section>`;

	const alternatePaths = buildBilingualAlternates(LEGAL_PATH);
	const canonicalPath = lang === "en" ? alternatePaths.en : alternatePaths.ja;
	const pageTitle =
		lang === "en"
			? `Legal & Policies — ${LEGAL_OPERATOR.tradeName}`
			: `利用規約・ポリシー — ${LEGAL_OPERATOR.tradeName}`;
	const description =
		lang === "en"
			? `Terms of Service, Privacy Policy, and Security Policy for ${LEGAL_OPERATOR.tradeName}.`
			: `${LEGAL_OPERATOR.tradeName} が提供する各種サービスの利用規約・プライバシーポリシー・セキュリティ案内。`;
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
