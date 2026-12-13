import { joinUrlPath } from "../../../shared/url";
import { escapeHtml } from "./html";

export interface SitemapAlternatePaths {
	ja: string;
	en: string;
	xDefault?: string;
}

export interface SitemapEntry {
	path: string;
	changefreq: "weekly" | "monthly";
	priority: string;
	alternates?: SitemapAlternatePaths;
}

export interface LlmsTxtInput {
	siteUrl: string;
	mcpUrl: string;
	domain: string;
	name: string;
	handle: string;
	roleEn: string;
	headlineEn: string;
	leadEn: string;
	contactEmail: string;
	offerings: readonly {
		titleEn: string;
		summaryEn: string;
	}[];
	products: readonly {
		name: string;
		slug: string;
		groupLabelEn: string;
		taglineEn: string;
	}[];
	guidelines: readonly {
		topic: string;
		category: string;
		titleEn: string;
		descriptionEn: string;
	}[];
	setupGuides: readonly {
		topic: string;
		title: string;
		descriptionEn: string;
	}[];
}

export function renderRobotsTxt(siteUrl: string): string {
	const sitemapUrl = joinUrlPath(siteUrl, "/sitemap.xml");
	const llmsUrl = joinUrlPath(siteUrl, "/llms.txt");
	return [
		"User-agent: *",
		"Allow: /",
		"Disallow: /api/",
		"",
		`Sitemap: ${sitemapUrl}`,
		`# AI Agent index: ${llmsUrl}`,
		"",
	].join("\n");
}

export function renderSitemapXml(
	siteUrl: string,
	entries: readonly SitemapEntry[],
): string {
	const urlsXml = entries
		.map((entry) => {
			const loc = escapeHtml(joinUrlPath(siteUrl, entry.path));
			const alternateLines: string[] = [];
			if (entry.alternates) {
				const jaHref = escapeHtml(joinUrlPath(siteUrl, entry.alternates.ja));
				const enHref = escapeHtml(joinUrlPath(siteUrl, entry.alternates.en));
				const xDefaultHref = escapeHtml(
					joinUrlPath(
						siteUrl,
						entry.alternates.xDefault ?? entry.alternates.ja,
					),
				);
				alternateLines.push(
					`\t\t<xhtml:link rel="alternate" hreflang="ja" href="${jaHref}" />`,
					`\t\t<xhtml:link rel="alternate" hreflang="en" href="${enHref}" />`,
					`\t\t<xhtml:link rel="alternate" hreflang="x-default" href="${xDefaultHref}" />`,
				);
			}
			return [
				"\t<url>",
				`\t\t<loc>${loc}</loc>`,
				...alternateLines,
				`\t\t<changefreq>${entry.changefreq}</changefreq>`,
				`\t\t<priority>${entry.priority}</priority>`,
				"\t</url>",
			].join("\n");
		})
		.join("\n");

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		urlsXml,
		"</urlset>",
		"",
	].join("\n");
}

export function renderLlmsTxt(input: LlmsTxtInput): string {
	const url = (path: string) => joinUrlPath(input.siteUrl, path);
	const installCmd = `curl -fsSL ${joinUrlPath(input.mcpUrl, "/install.sh")} | sh`;

	const productLines = input.products.map(
		(product) =>
			`- [${product.name}](${url(`/products/${product.slug}`)}) (${product.groupLabelEn}): ${product.taglineEn}`,
	);
	const offeringLines = input.offerings.map(
		(item) => `- **${item.titleEn}**: ${item.summaryEn}`,
	);
	const guidelineLines = input.guidelines.map(
		(doc) =>
			`- [${doc.titleEn}](${url(`/docs/en/${doc.topic}`)}) ([JA](${url(`/docs/ja/${doc.topic}`)})): ${doc.descriptionEn}`,
	);
	const setupLines = input.setupGuides.map(
		(guide) =>
			`- [${guide.title}](${url(`/docs/setup/${guide.topic}`)}): ${guide.descriptionEn}`,
	);

	return [
		`# ${input.domain} — ${input.name} (${input.handle})`,
		"",
		`> ${input.roleEn}. ${input.headlineEn} ${input.leadEn}`,
		"",
		"## Core Pages",
		"",
		`- [Home](${url("/")}): Terminal Craft hub with profile, products, work offerings, and Jiku engineering playbook.`,
		`- [About](${url("/about")}): Mission, philosophy, principles, career timeline, capabilities, and contact.`,
		`- [Products & OSS](${url("/products")}): In-house AccelHack services and personal Rust CLI tools / indie games.`,
		`- [Work With Me](${url("/work")}): Delivery partnership, strategic IT advisory, and Claude Code / AI workshops.`,
		`- [Engineering Handbook & Playbook](${url("/docs")}): Jiku-structured engineering standards synced with Remote Dev MCP.`,
		"",
		"## Offerings",
		"",
		...offeringLines,
		"",
		"## Products & Projects",
		"",
		...productLines,
		"",
		"## Engineering Playbook & Guidelines",
		"",
		...guidelineLines,
		"",
		"## Setup Guides",
		"",
		...setupLines,
		"",
		"## Engineering Remote MCP Server",
		"",
		`- Streamable HTTP Endpoint: ${joinUrlPath(input.mcpUrl, "/mcp")}`,
		`- Server Info: ${input.mcpUrl}`,
		`- One-liner setup (Agy / Claude Code / Codex): \`${installCmd}\``,
		`- Contact: mailto:${input.contactEmail}`,
		"",
	].join("\n");
}
