import type { SupportedLang } from "../../../shared/lang";
import { joinUrlPath } from "../../../shared/url";
import {
	CONTACT_EMAIL,
	LEGAL_PATH,
	PRIVACY_PATH,
	SECURITY_PATH,
	TERMS_PATH,
} from "../config/constants";
import type { ResolvedWebEnv } from "../config/env";
import { GUIDELINE_CATALOG, SETUP_CATALOG } from "../data/docs";
import { PRODUCT_GROUPS, PRODUCTS, type ProductEntry } from "../data/products";
import { PROFILE } from "../data/profile";
import { WORK_DATA } from "../data/work";
import {
	renderLlmsTxt,
	renderSitemapXml,
	type SitemapEntry,
} from "../lib/discovery";
import type { RouteCandidate } from "../lib/route-suggest";
import type { SeoAlternatePaths } from "../lib/seo";

export function buildBilingualAlternates(basePath: string): SeoAlternatePaths {
	const enPath = basePath === "/" ? "/?lang=en" : `${basePath}?lang=en`;
	return { ja: basePath, en: enPath, xDefault: basePath };
}

function localizedCanonicalPath(basePath: string, lang: SupportedLang): string {
	const alternates = buildBilingualAlternates(basePath);
	return lang === "en" ? alternates.en : alternates.ja;
}

function buildPersonEntity(siteUrl: string): Record<string, unknown> {
	return {
		"@type": "Person",
		name: PROFILE.name,
		alternateName: PROFILE.handle,
		url: siteUrl,
		jobTitle: PROFILE.role.en,
		description: PROFILE.heroLead.en,
		worksFor: {
			"@type": "Organization",
			name: PROFILE.affiliation.en,
		},
		sameAs: [PROFILE.links.github],
		email: `mailto:${CONTACT_EMAIL}`,
	};
}

export function buildPersonJsonLd(siteUrl: string): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		...buildPersonEntity(siteUrl),
	};
}

export function buildWebSiteJsonLd(siteUrl: string): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: PROFILE.domain,
		url: siteUrl,
		description: PROFILE.heroHeadline.en,
		inLanguage: ["ja", "en"],
		author: {
			"@type": "Person",
			name: PROFILE.name,
			url: siteUrl,
		},
	};
}

export function buildWorkServiceJsonLd(
	siteUrl: string,
	lang: SupportedLang,
): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "ProfessionalService",
		name:
			lang === "en"
				? "kyosuke — Delivery Partner & Advisory"
				: "kyosuke — 伴走開発・IT顧問・AI勉強会",
		url: joinUrlPath(siteUrl, localizedCanonicalPath("/work", lang)),
		description: WORK_DATA.lead[lang],
		provider: buildPersonEntity(siteUrl),
		serviceType: WORK_DATA.offerings.map((item) => item.title[lang]),
	};
}

export function buildProductsCollectionJsonLd(
	siteUrl: string,
	lang: SupportedLang,
): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "CollectionPage",
		name:
			lang === "en" ? "Products & OSS — kyosuke" : "サービス・制作物 — kyosuke",
		url: joinUrlPath(siteUrl, localizedCanonicalPath("/products", lang)),
		hasPart: PRODUCTS.map((product) => ({
			"@type": "SoftwareApplication",
			name: product.name,
			url: joinUrlPath(
				siteUrl,
				localizedCanonicalPath(`/products/${product.slug}`, lang),
			),
			description: product.tagline[lang],
			applicationCategory: product.categoryLabel[lang],
		})),
	};
}

export function buildSoftwareApplicationJsonLd(
	product: ProductEntry,
	siteUrl: string,
	lang: SupportedLang,
): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "SoftwareApplication",
		name: product.name,
		url: joinUrlPath(
			siteUrl,
			localizedCanonicalPath(`/products/${product.slug}`, lang),
		),
		description: product.overview[lang],
		applicationCategory: product.categoryLabel[lang],
		operatingSystem: "Cross-platform",
		author: {
			"@type": "Person",
			name: PROFILE.name,
			url: siteUrl,
		},
	};
}

export function buildTechArticleJsonLd(params: {
	title: string;
	description: string;
	path: string;
	lang: SupportedLang;
	siteUrl: string;
}): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "TechArticle",
		headline: params.title,
		description: params.description,
		inLanguage: params.lang,
		url: joinUrlPath(params.siteUrl, params.path),
		author: {
			"@type": "Person",
			name: PROFILE.name,
			url: params.siteUrl,
		},
	};
}

export function buildLegalWebPageJsonLd(params: {
	title: string;
	description: string;
	path: string;
	lang: SupportedLang;
	siteUrl: string;
	dateModified: string;
}): Record<string, unknown> {
	return {
		"@context": "https://schema.org",
		"@type": "WebPage",
		name: params.title,
		description: params.description,
		inLanguage: params.lang,
		url: joinUrlPath(params.siteUrl, params.path),
		dateModified: params.dateModified,
		publisher: {
			"@type": "Organization",
			name: PROFILE.tradeName,
			url: params.siteUrl,
			email: `mailto:${CONTACT_EMAIL}`,
			founder: {
				"@type": "Person",
				name: PROFILE.name,
				alternateName: PROFILE.handle,
				url: params.siteUrl,
			},
		},
	};
}

function expandBilingualSitemapEntry(
	basePath: string,
	changefreq: "weekly" | "monthly",
	priority: string,
): SitemapEntry[] {
	const alternates = buildBilingualAlternates(basePath);
	return [
		{ path: alternates.ja, changefreq, priority, alternates },
		{ path: alternates.en, changefreq, priority, alternates },
	];
}

export function buildSiteSitemapEntries(): SitemapEntry[] {
	const corePages: SitemapEntry[] = [
		...expandBilingualSitemapEntry("/", "weekly", "1.0"),
		...expandBilingualSitemapEntry("/about", "monthly", "0.9"),
		...expandBilingualSitemapEntry("/products", "weekly", "0.9"),
		...expandBilingualSitemapEntry("/work", "monthly", "0.9"),
		...expandBilingualSitemapEntry("/docs", "weekly", "0.9"),
		...expandBilingualSitemapEntry(LEGAL_PATH, "monthly", "0.6"),
		...expandBilingualSitemapEntry(TERMS_PATH, "monthly", "0.6"),
		...expandBilingualSitemapEntry(PRIVACY_PATH, "monthly", "0.6"),
		...expandBilingualSitemapEntry(SECURITY_PATH, "monthly", "0.6"),
	];

	const productPages: SitemapEntry[] = PRODUCTS.flatMap((product) =>
		expandBilingualSitemapEntry(`/products/${product.slug}`, "monthly", "0.8"),
	);

	const guidelinePages: SitemapEntry[] = GUIDELINE_CATALOG.flatMap((doc) => {
		const alternates = {
			ja: `/docs/ja/${doc.topic}`,
			en: `/docs/en/${doc.topic}`,
			xDefault: `/docs/ja/${doc.topic}`,
		};
		const priority = doc.category === "playbook" ? "0.8" : "0.7";
		return [
			{
				path: alternates.ja,
				changefreq: "weekly" as const,
				priority,
				alternates,
			},
			{
				path: alternates.en,
				changefreq: "weekly" as const,
				priority,
				alternates,
			},
		];
	});

	const setupPages: SitemapEntry[] = SETUP_CATALOG.flatMap((guide) =>
		expandBilingualSitemapEntry(`/docs/setup/${guide.topic}`, "monthly", "0.6"),
	);

	return [...corePages, ...productPages, ...guidelinePages, ...setupPages];
}

export function buildSiteSitemapXml(siteUrl: string): string {
	return renderSitemapXml(siteUrl, buildSiteSitemapEntries());
}

export function buildSiteLlmsTxt(env: ResolvedWebEnv): string {
	const groupLabels = new Map(
		PRODUCT_GROUPS.map((group) => [group.id, group.shortLabel.en]),
	);
	return renderLlmsTxt({
		siteUrl: env.SITE_URL,
		mcpUrl: env.MCP_URL,
		domain: PROFILE.domain,
		name: PROFILE.name,
		tradeName: PROFILE.tradeName,
		handle: PROFILE.handle,
		roleEn: PROFILE.role.en,
		headlineEn: PROFILE.heroHeadline.en,
		leadEn: PROFILE.heroLead.en,
		contactEmail: CONTACT_EMAIL,
		offerings: WORK_DATA.offerings.map((item) => ({
			titleEn: item.title.en,
			summaryEn: item.summary.en,
		})),
		products: PRODUCTS.map((product) => ({
			name: product.name,
			slug: product.slug,
			groupLabelEn: groupLabels.get(product.group) ?? product.group,
			taglineEn: product.tagline.en,
		})),
		guidelines: GUIDELINE_CATALOG.map((doc) => ({
			topic: doc.topic,
			category: doc.category,
			titleEn: doc.title.en,
			descriptionEn: doc.description.en,
		})),
		setupGuides: SETUP_CATALOG.map((guide) => ({
			topic: guide.topic,
			title: guide.title,
			descriptionEn: guide.description.en,
		})),
	});
}

export function buildKnownRouteCandidates(): RouteCandidate[] {
	const core: RouteCandidate[] = [
		{ path: "/", label: "Home", category: "page" },
		{ path: "/about", label: "About", category: "page" },
		{ path: "/products", label: "Products & OSS", category: "page" },
		{ path: "/work", label: "Work With Me", category: "page" },
		{ path: "/docs", label: "Engineering Handbook", category: "docs" },
		{ path: LEGAL_PATH, label: "Legal & Policies", category: "legal" },
		{ path: TERMS_PATH, label: "Terms of Service", category: "legal" },
		{ path: PRIVACY_PATH, label: "Privacy Policy", category: "legal" },
		{ path: SECURITY_PATH, label: "Security Policy", category: "legal" },
	];
	const products: RouteCandidate[] = PRODUCTS.map((product) => ({
		path: `/products/${product.slug}`,
		label: product.name,
		category: "product",
	}));
	const guidelines: RouteCandidate[] = GUIDELINE_CATALOG.flatMap((doc) => [
		{
			path: `/docs/ja/${doc.topic}`,
			label: doc.title.ja,
			category: doc.category,
		},
		{
			path: `/docs/en/${doc.topic}`,
			label: doc.title.en,
			category: doc.category,
		},
	]);
	const setupGuides: RouteCandidate[] = SETUP_CATALOG.map((guide) => ({
		path: `/docs/setup/${guide.topic}`,
		label: guide.title,
		category: "setup",
	}));
	return [...core, ...products, ...guidelines, ...setupGuides];
}
