import { app } from "../index";
import { GUIDELINE_CATALOG, SETUP_CATALOG } from "../src/data/docs";
import { PRODUCTS } from "../src/data/products";
import { describe, expect, test } from "bun:test";

describe("Web E2E: live HTTP server crawl & zero broken internal links", () => {
	test("all public pages, internal links, stylesheets, legacy redirects, and contact API resolve over live HTTP", async () => {
		const deliveredEmails: Array<{
			to: unknown;
			replyTo: unknown;
			subject: string;
		}> = [];
		const server = Bun.serve({
			port: 0,
			fetch(request) {
				const origin = new URL(request.url).origin;
				return app.fetch(request, {
					SITE_URL: origin,
					MCP_URL: "https://mcp.kyosuke.dev",
					EMAIL: {
						async send(message) {
							deliveredEmails.push({
								to: message.to,
								replyTo: message.replyTo,
								subject: message.subject,
							});
							return { messageId: "e2e-msg-1" };
						},
					},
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

				for (const match of html.matchAll(
					/(?:href|src|data-vim-index-url)="(\/[^"#]*)/g,
				)) {
					if (match[1]) {
						discoveredInternalLinks.add(match[1]);
					}
				}
			}

			// Every single internal link (HTML routes + versioned CSS, JS, and lazy JSON index) must resolve with 200
			for (const prefix of [
				"/boot.js?v=",
				"/vim-app.js?v=",
				"/vim-index.json?v=",
				"/hero-spotlight.js?v=",
				"/contact-form.js?v=",
				"/jiku-runtime.js?v=",
			]) {
				expect(
					[...discoveredInternalLinks].some((link) => link.startsWith(prefix)),
				).toBe(true);
			}
			for (const link of discoveredInternalLinks) {
				const res = await fetch(`${baseUrl}${link}`);
				expect(res.status).toBe(200);
				expect(res.headers.get("x-content-type-options")).toBe("nosniff");
				expect(res.headers.get("x-frame-options")).toBe("DENY");
			}

			// Verify live 301 redirect chains follow through to HTTP 200
			const redirectOrigins = [
				"/contact",
				"/contact?lang=en",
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

			// Live POST /api/contact succeeds for same-origin and blocks cross-origin with zero side effects
			const validSubmit = await fetch(`${baseUrl}/api/contact`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: baseUrl,
				},
				body: JSON.stringify({
					name: "E2E Tester",
					email: "e2e@example.com",
					phone: "03-1234-5678",
					message:
						"Live HTTP E2E verification for the kyosuke.dev contact form.",
					pagePath: "/work",
					lang: "ja",
				}),
			});
			expect(validSubmit.status).toBe(200);
			expect(deliveredEmails.length).toBe(1);
			expect(deliveredEmails[0]).toEqual({
				to: "contact@kyosuke.dev",
				replyTo: "e2e@example.com",
				subject: "[kyosuke.dev] お問い合わせ: E2E Tester",
			});

			const blockedSubmit = await fetch(`${baseUrl}/api/contact`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Origin: "https://evil.example",
				},
				body: JSON.stringify({
					name: "Blocked",
					email: "blocked@example.com",
					message: "Cross-origin submission must not invoke EMAIL.send.",
				}),
			});
			expect(blockedSubmit.status).toBe(403);
			expect(deliveredEmails.length).toBe(1);

			// Verify Live Grep target query route (?q=...) and product architecture panel over live HTTP
			const docQueryRes = await fetch(`${baseUrl}/docs/ja/workflow?q=SSoT`);
			expect(docQueryRes.status).toBe(200);
			const docQueryHtml = await docQueryRes.text();
			expect(docQueryHtml).toContain('id="which-key-toggle"');
			expect(docQueryHtml).toContain('id="vim-search-bar"');
			expect(docQueryHtml).toContain('class="reader-outline"');
			expect(docQueryHtml).toContain('class="spec-document jiku-embedded"');

			const productDetailRes = await fetch(`${baseUrl}/products/adet-x`);
			expect(productDetailRes.status).toBe(200);
			const productDetailHtml = await productDetailRes.text();
			expect(productDetailHtml).toContain('class="panel arch-panel"');
			expect(productDetailHtml).toContain('class="arch-node"');

			// Verify well-known Agent Skills discovery index and archive SHA-256 digests over live HTTP
			const { createHash } = await import("node:crypto");
			const skillsIndexRes = await fetch(
				`${baseUrl}/.well-known/agent-skills/index.json`,
			);
			expect(skillsIndexRes.status).toBe(200);
			const skillsIndex = (await skillsIndexRes.json()) as {
				$schema: string;
				skills: Array<{ name: string; url: string; digest: string }>;
			};
			expect(skillsIndex.skills.length).toBe(4);
			for (const skill of skillsIndex.skills) {
				const archiveRes = await fetch(`${baseUrl}${skill.url}`);
				expect(archiveRes.status).toBe(200);
				const bytes = new Uint8Array(await archiveRes.arrayBuffer());
				const actualDigest = `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
				expect(actualDigest).toBe(skill.digest);
			}

			// Unknown path returns 404
			const notFoundRes = await fetch(`${baseUrl}/does-not-exist`);
			expect(notFoundRes.status).toBe(404);
		} finally {
			server.stop(true);
		}
	});
});
