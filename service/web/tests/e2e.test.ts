import { app } from "../index";
import { GUIDELINE_CATALOG, SETUP_CATALOG } from "../src/data/docs";
import { PRODUCTS } from "../src/data/products";
import { describe, expect, test } from "bun:test";

describe("Web E2E: live HTTP server crawl & zero broken internal links", () => {
	test("all public pages, internal links, stylesheets, and legacy redirect targets resolve over live HTTP", async () => {
		const server = Bun.serve({
			port: 0,
			fetch(request) {
				const origin = new URL(request.url).origin;
				return app.fetch(request, {
					SITE_URL: origin,
					MCP_URL: "https://mcp.kyosuke.dev",
				});
			},
		});

		try {
			const baseUrl = server.url.origin;
			const seedPages = [
				"/",
				"/?lang=en",
				"/about",
				"/products",
				...PRODUCTS.map((product) => `/products/${product.slug}`),
				"/work",
				"/docs",
				...GUIDELINE_CATALOG.flatMap((guideline) => [
					`/docs/ja/${guideline.topic}`,
					`/docs/en/${guideline.topic}`,
				]),
				...SETUP_CATALOG.map((setupGuide) => `/docs/setup/${setupGuide.topic}`),
			];

			const discoveredInternalLinks = new Set<string>(seedPages);

			for (const path of seedPages) {
				const res = await fetch(`${baseUrl}${path}`);
				expect(res.status).toBe(200);
				expect(res.headers.get("content-type")).toContain("text/html");
				const html = await res.text();
				expect(html).toContain("<!DOCTYPE html>");
				expect(html).not.toContain("ai.kyosuke.dev");

				for (const match of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) {
					if (match[1]) {
						discoveredInternalLinks.add(match[1]);
					}
				}
			}

			// Every single internal link (HTML routes + versioned CSS & JS) must resolve with 200
			expect(
				[...discoveredInternalLinks].some((link) =>
					link.startsWith("/jiku-runtime.js?v="),
				),
			).toBe(true);
			for (const link of discoveredInternalLinks) {
				const res = await fetch(`${baseUrl}${link}`);
				expect(res.status).toBe(200);
			}

			// Verify live 301 redirect chains follow through to HTTP 200
			const redirectOrigins = [
				"/playbook",
				"/playbook?lang=en",
				"/ja/",
				"/en/index.html",
				"/ja/playbook/workflow.html",
				"/ja/code/commit.html",
				"/en/rules/implementation.html",
				"/setup/mac",
				"/products/gutara-games",
				"/products/gutara-games?lang=en",
			];
			for (const legacyPath of redirectOrigins) {
				const manualRes = await fetch(`${baseUrl}${legacyPath}`, {
					redirect: "manual",
				});
				expect(manualRes.status).toBe(301);

				const followedRes = await fetch(`${baseUrl}${legacyPath}`, {
					redirect: "follow",
				});
				expect(followedRes.status).toBe(200);
			}

			// Unknown path returns 404
			const notFoundRes = await fetch(`${baseUrl}/does-not-exist`);
			expect(notFoundRes.status).toBe(404);
		} finally {
			server.stop(true);
		}
	});
});
