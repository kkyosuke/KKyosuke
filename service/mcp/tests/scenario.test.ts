import { app } from "../index";
import type { McpAppBindings } from "../src/config/env";
import { PROMPT_NAMES } from "../src/mcp/prompts";
import { TOOL_NAMES } from "../src/mcp/tools";
import { describe, expect, test } from "bun:test";

const MCP_HEADERS = {
	"Content-Type": "application/json",
	Accept: "application/json, text/event-stream",
};

interface JsonRpcResponse<T = Record<string, unknown>> {
	jsonrpc: "2.0";
	id: number | string | null;
	result?: T;
	error?: { code: number; message: string };
}

async function sendMcpRequest<T = Record<string, unknown>>(
	method: string,
	params: Record<string, unknown> = {},
	options?: {
		authHeader?: string;
		env?: McpAppBindings;
	},
): Promise<{ status: number; headers: Headers; body: JsonRpcResponse<T> }> {
	const headers: Record<string, string> = { ...MCP_HEADERS };
	if (options?.authHeader) {
		headers.Authorization = options.authHeader;
	}

	const request = new Request("http://localhost/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method,
			params,
		}),
	});

	const response = await app.fetch(request, options?.env ?? {});
	const body = (await response.json()) as JsonRpcResponse<T>;
	return { status: response.status, headers: response.headers, body };
}

describe("MCP scenario: AI agent onboarding and full capability workflow", () => {
	test("agent discovers metadata, initializes, inspects tools/prompts/resources, searches rules, and retrieves guidelines", async () => {
		// 1. Inspect metadata endpoint and verify SSoT capability parity
		const metaRes = await app.fetch(new Request("http://localhost/"), {
			MCP_URL: "https://mcp.kyosuke.dev",
			MCP_AUTH_TOKEN: "super-secret-token",
		});
		expect(metaRes.status).toBe(200);
		const meta = (await metaRes.json()) as {
			name: string;
			auth: string;
			links: { home: string; docs: string };
			capabilities: {
				prompts: string[];
				tools: string[];
				playbookSections: string[];
				blueprints: string[];
				guidelines: string[];
				setupGuides: string[];
			};
		};
		expect(meta.name).toBe("mcp-kyosuke");
		expect(meta.auth).toBe("bearer");
		expect(meta.links.home).toBe("https://kyosuke.dev");
		expect(meta.links.docs).toBe("https://kyosuke.dev/docs");
		expect(meta.capabilities.playbookSections).toEqual([
			"workflow",
			"directory-structure",
			"quality-and-testing",
			"ci-cd-and-security",
		]);
		expect(meta.capabilities.blueprints).toEqual([
			"fullstack-monorepo",
			"nextjs-saas",
			"cloudflare-workers-service",
			"rust-cli",
			"ts-library",
		]);
		expect(JSON.stringify(meta)).not.toContain("super-secret-token");
		expect(JSON.stringify(meta)).not.toContain("ai.kyosuke.dev");

		// 2. Initialize MCP session
		const initRes = await sendMcpRequest<{
			serverInfo: { name: string };
			instructions?: string;
		}>("initialize", {
			protocolVersion: "2025-03-26",
			capabilities: {},
			clientInfo: { name: "scenario-agent", version: "1.0.0" },
		});
		expect(initRes.status).toBe(200);
		expect(initRes.body.result?.serverInfo.name).toBe("mcp-kyosuke");
		expect(initRes.body.result?.instructions).toContain(
			"get_project_blueprint",
		);
		expect(initRes.body.result?.instructions).toContain(
			"get_development_playbook",
		);
		expect(initRes.body.result?.instructions).toContain("search_rules");
		expect(initRes.body.result?.instructions).toContain("get_hook_setup");

		// 3. Verify live prompts/list and tools/list match metadata SSoT 100%
		const promptsList = await sendMcpRequest<{
			prompts: Array<{ name: string }>;
		}>("prompts/list");
		expect(promptsList.status).toBe(200);
		const livePromptNames =
			promptsList.body.result?.prompts.map((prompt) => prompt.name) ?? [];
		expect(livePromptNames).toEqual([...PROMPT_NAMES]);
		expect(meta.capabilities.prompts).toEqual(livePromptNames);

		const toolsList = await sendMcpRequest<{
			tools: Array<{ name: string }>;
		}>("tools/list");
		expect(toolsList.status).toBe(200);
		const liveToolNames =
			toolsList.body.result?.tools.map((tool) => tool.name) ?? [];
		expect(liveToolNames).toEqual([...TOOL_NAMES]);
		expect(meta.capabilities.tools).toEqual(liveToolNames);

		// 4. Call every tool in a realistic sequence
		const personaRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", { name: "get_persona", arguments: {} });
		expect(personaRes.body.result?.content[0]?.text).toContain(
			"kyosuke Personal LLM Customization Profile",
		);

		const playbookRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "workflow", lang: "ja" },
		});
		expect(playbookRes.body.result?.content[0]?.text).toContain("7 ステップ");
		expect(playbookRes.body.result?.content[0]?.text).toContain(
			"Spec Key: `PB-WORKFLOW-JA`",
		);

		const playbookJsonRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "all", lang: "ja", format: "json" },
		});
		const parsedPlaybookJson = JSON.parse(
			playbookJsonRes.body.result?.content[0]?.text ?? "[]",
		) as Array<{ spec_key: string }>;
		expect(parsedPlaybookJson.map((spec) => spec.spec_key)).toEqual([
			"PB-WORKFLOW-JA",
			"PB-STRUCTURE-JA",
			"PB-QUALITY-JA",
			"PB-CICD-JA",
		]);

		const playbookJikuRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "workflow", lang: "en", format: "jiku" },
		});
		expect(playbookJikuRes.body.result?.content[0]?.text).toContain(
			"[spec PB-WORKFLOW-EN]",
		);

		const blueprintRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_project_blueprint",
			arguments: { projectType: "fullstack-monorepo", lang: "en" },
		});
		const blueprintEn = blueprintRes.body.result?.content[0]?.text ?? "";
		expect(blueprintEn).toContain("TypeScript Full-stack Monorepo");
		expect(blueprintEn).toContain("doc/index.jiku");
		expect(blueprintEn).toContain("@jiku-lang/jiku");
		expect(blueprintEn).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);

		const listGuidelinesRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", { name: "list_guidelines", arguments: {} });
		const catalog = JSON.parse(
			listGuidelinesRes.body.result?.content[0]?.text ?? "{}",
		) as {
			sourceFormat: string;
			supportedFormats: string[];
			defaultFormat: string;
			persona: { uri: string };
			playbook: { uris: { ja: string; en: string }; sections: string[] };
			blueprints: Array<{ type: string }>;
			guidelines: Array<{ topic: string; specKey: { ja: string; en: string } }>;
			setupGuides: Array<{ topic: string; specKey: string }>;
		};
		expect(catalog.sourceFormat).toBe("jiku");
		expect(catalog.supportedFormats).toEqual(["markdown", "json", "jiku"]);
		expect(catalog.defaultFormat).toBe("markdown");
		expect(catalog.persona.uri).toBe("kyosuke://persona");
		expect(catalog.playbook.uris.ja).toBe("kyosuke://playbook/ja");
		expect(catalog.blueprints.length).toBe(5);
		expect(catalog.guidelines.length).toBe(10);
		expect(catalog.guidelines[0]?.specKey.ja).toBe("PB-WORKFLOW-JA");
		expect(catalog.setupGuides.length).toBe(4);
		expect(catalog.setupGuides[0]?.specKey).toBe("SETUP-MAC");

		const searchRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "search_rules",
			arguments: { query: "SSoT", category: "rules", lang: "ja" },
		});
		const parsedSearch = JSON.parse(
			searchRes.body.result?.content[0]?.text ?? "{}",
		) as { count: number; hits: Array<{ topic: string }> };
		expect(parsedSearch.count).toBeGreaterThanOrEqual(1);
		expect(
			parsedSearch.hits.some((hit) => hit.topic === "implementation"),
		).toBe(true);

		const implRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "implementation", lang: "ja" },
		});
		expect(implRes.body.result?.content[0]?.text).toContain(
			"# 実装方式・実装ルール",
		);

		const implJsonRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "implementation", lang: "ja", format: "json" },
		});
		const implSpec = JSON.parse(
			implJsonRes.body.result?.content[0]?.text ?? "{}",
		) as { spec_key: string; blocks: unknown[] };
		expect(implSpec.spec_key).toBe("RULE-IMPL-JA");
		expect(implSpec.blocks.length).toBeGreaterThan(0);

		const invalidFormatRes = await sendMcpRequest<{
			isError?: boolean;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "commit", lang: "ja", format: "xml" },
		});
		expect(
			Boolean(invalidFormatRes.body.error) ||
				Boolean(invalidFormatRes.body.result?.isError),
		).toBe(true);

		const setupGuideRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_setup_guide",
			arguments: { topic: "mac" },
		});
		expect(setupGuideRes.body.result?.content[0]?.text).toContain("Homebrew");

		const setupGuideJikuRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_setup_guide",
			arguments: { topic: "mac", format: "jiku" },
		});
		expect(setupGuideJikuRes.body.result?.content[0]?.text).toContain(
			"[spec SETUP-MAC]",
		);

		const hookSetupRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_hook_setup",
			arguments: { target: "all", scope: "global" },
		});
		const parsedHookSetup = JSON.parse(
			hookSetupRes.body.result?.content[0]?.text ?? "{}",
		) as {
			oneLiner: string;
			genericMcpClient: { transport: string; url: string };
			filesManaged: { agy: string[]; claude: string[]; codex: string[] };
		};
		expect(parsedHookSetup.oneLiner).toContain("/install.sh");
		expect(parsedHookSetup.genericMcpClient.transport).toBe("streamable-http");
		expect(parsedHookSetup.filesManaged.agy).toContain(
			"~/.gemini/config/hooks.json",
		);

		// 5. Inspect resources/list and resources/read across persona, playbook, blueprints, guidelines, and setup
		const resourcesList = await sendMcpRequest<{
			resources: Array<{ uri: string }>;
		}>("resources/list");
		const uris =
			resourcesList.body.result?.resources.map((resource) => resource.uri) ??
			[];
		expect(uris.length).toBe(42); // 1 persona + 2 playbook + 15 blueprints + 20 guidelines + 4 setup
		expect(uris).toContain("kyosuke://persona");
		expect(uris).toContain("kyosuke://playbook/ja");
		expect(uris).toContain("kyosuke://playbook/en");
		expect(uris).toContain("kyosuke://blueprints/fullstack-monorepo");
		expect(uris).toContain("kyosuke://blueprints/en/ts-library");
		expect(uris).toContain("kyosuke://guidelines/ja/workflow");
		expect(uris).toContain("kyosuke://guidelines/ja/implementation");
		expect(uris).toContain("kyosuke://guidelines/en/documentation");
		expect(uris).toContain("kyosuke://setup/mac");

		const readPersona = await sendMcpRequest<{
			contents: Array<{ uri: string; mimeType: string; text: string }>;
		}>("resources/read", { uri: "kyosuke://persona" });
		expect(readPersona.body.result?.contents[0]?.mimeType).toBe(
			"text/markdown",
		);
		expect(readPersona.body.result?.contents[0]?.text).toContain(
			"kyosuke Personal LLM Customization Profile",
		);

		const readPlaybook = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", { uri: "kyosuke://playbook/en" });
		expect(readPlaybook.body.result?.contents[0]?.text).toContain(
			"Development Workflow",
		);

		const readBlueprint = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", { uri: "kyosuke://blueprints/ja/rust-cli" });
		expect(readBlueprint.body.result?.contents[0]?.text).toContain("Rust");
		expect(readBlueprint.body.result?.contents[0]?.text).toContain(
			"document/index.jiku",
		);

		const readDoc = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", { uri: "kyosuke://guidelines/en/documentation" });
		expect(readDoc.body.result?.contents[0]?.text).toContain(
			"# Documentation Guidelines",
		);

		const readSetup = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", { uri: "kyosuke://setup/mac" });
		expect(readSetup.body.result?.contents[0]?.text).toContain("Homebrew");
	});

	test("all 8 prompts render accurately in both Japanese and English with optional arguments", async () => {
		const cases: Array<{
			name: string;
			args: Record<string, string>;
			expectedSnippets: string[];
		}> = [
			{
				name: "kyosuke-mode",
				args: { focus: "Cloudflare Workers", lang: "ja" },
				expectedSnippets: ["今回の作業テーマ", "Cloudflare Workers", "kyosuke"],
			},
			{
				name: "kyosuke-mode",
				args: { focus: "Rust CLI", lang: "en" },
				expectedSnippets: ["Current Session Focus", "Rust CLI"],
			},
			{
				name: "bootstrap-project",
				args: {
					projectName: "demo-saas",
					projectType: "nextjs-saas",
					summary: "Team SaaS",
					lang: "ja",
				},
				expectedSnippets: [
					"demo-saas",
					"Team SaaS",
					"nextjs-saas",
					"Jiku",
					".jiku",
				],
			},
			{
				name: "bootstrap-project",
				args: {
					projectName: "demo-lib",
					projectType: "ts-library",
					lang: "en",
				},
				expectedSnippets: [
					"demo-lib",
					"ts-library",
					"Project Blueprint",
					"Jiku",
					".jiku",
				],
			},
			{
				name: "plan-feature",
				args: {
					feature: "Add OAuth",
					projectType: "cloudflare-workers-service",
					lang: "ja",
				},
				expectedSnippets: ["Add OAuth", "7 ステップ", "品質保証"],
			},
			{
				name: "plan-feature",
				args: {
					feature: "Add OAuth",
					projectType: "fullstack-monorepo",
					lang: "en",
				},
				expectedSnippets: ["Add OAuth", "7-step workflow", "Quality & Testing"],
			},
			{
				name: "commit-message",
				args: { changes: "Refactor auth", ticketId: "ISSUE-42", lang: "ja" },
				expectedSnippets: ["ISSUE-42", "# コミット規約", "Refactor auth"],
			},
			{
				name: "commit-message",
				args: { changes: "Add tests", lang: "en" },
				expectedSnippets: ["# Commit Conventions", "Add tests"],
			},
			{
				name: "create-pr",
				args: {
					summary: "Clean architecture",
					changes: "Split handlers",
					ticketId: "#42",
					lang: "ja",
				},
				expectedSnippets: ["#42", "Split handlers", "# Pull Request作成方針"],
			},
			{
				name: "create-pr",
				args: { summary: "Clean architecture", lang: "en" },
				expectedSnippets: [
					"# Pull Request Creation Policy",
					"Clean architecture",
				],
			},
			{
				name: "code-review",
				args: { diff: "const x = 42;", lang: "en" },
				expectedSnippets: ["# Code Review Perspectives", "Omit trivial `nits`"],
			},
			{
				name: "code-review",
				args: {
					diff: "const x = 42;",
					context: "Refactored parser",
					includeNits: "true",
					lang: "ja",
				},
				expectedSnippets: [
					"# コードレビュー観点",
					"Refactored parser",
					"💬 nits",
				],
			},
			{
				name: "create-issue",
				args: {
					topic: "Auth bug",
					type: "bug",
					details: "Steps to repro",
					lang: "ja",
				},
				expectedSnippets: ["バグ報告", "Steps to repro", "# Issue作成方針"],
			},
			{
				name: "create-issue",
				args: { topic: "Add mutation testing", type: "feature", lang: "en" },
				expectedSnippets: [
					"Feature / Improvement / Task",
					"# Issue Creation Policy",
				],
			},
			{
				name: "write-doc",
				args: {
					topic: "Personal MCP Hooks",
					docType: "adr",
					context: "Workers constraint",
					lang: "ja",
				},
				expectedSnippets: [
					"# ドキュメントの書き方",
					"adr",
					"Workers constraint",
					"[[decision_record]]",
					".jiku",
				],
			},
			{
				name: "write-doc",
				args: { topic: "Service README", docType: "readme", lang: "en" },
				expectedSnippets: [
					"# Documentation Guidelines",
					"readme",
					"Markdown",
					".jiku",
				],
			},
		];

		for (const testCase of cases) {
			const res = await sendMcpRequest<{
				messages: Array<{
					role: string;
					content: { type: string; text: string };
				}>;
			}>("prompts/get", {
				name: testCase.name,
				arguments: testCase.args,
			});
			expect(res.status).toBe(200);
			const text = res.body.result?.messages[0]?.content.text ?? "";
			for (const snippet of testCase.expectedSnippets) {
				expect(text).toContain(snippet);
			}
		}
	});
});

describe("MCP scenario: auth protection, CORS, health, and stateless HTTP errors", () => {
	test("Bearer token protects /mcp and /bundle while CORS OPTIONS and health stay accessible", async () => {
		const protectedEnv: McpAppBindings = {
			MCP_AUTH_TOKEN: "secret-personal-token",
		};

		// Health stays public without leaking secrets
		const healthRes = await app.fetch(
			new Request("http://localhost/health"),
			protectedEnv,
		);
		expect(healthRes.status).toBe(200);
		expect(await healthRes.json()).toEqual({
			status: "ok",
			server: "mcp-kyosuke",
			version: "0.1.0",
		});

		// CORS preflight on /mcp must succeed without Bearer header
		const optionsRes = await app.fetch(
			new Request("http://localhost/mcp", { method: "OPTIONS" }),
			protectedEnv,
		);
		expect(optionsRes.status).toBe(204);
		expect(optionsRes.headers.get("access-control-allow-origin")).toBe("*");

		// Missing auth -> 401 with WWW-Authenticate challenge
		const missingAuth = await sendMcpRequest(
			"prompts/list",
			{},
			{ env: protectedEnv },
		);
		expect(missingAuth.status).toBe(401);
		expect(missingAuth.headers.get("www-authenticate")).toBe(
			'Bearer realm="mcp-kyosuke"',
		);
		expect(missingAuth.body.error?.code).toBe(-32001);

		const bundleUnauth = await app.fetch(
			new Request("http://localhost/bundle"),
			protectedEnv,
		);
		expect(bundleUnauth.status).toBe(401);
		expect(bundleUnauth.headers.get("www-authenticate")).toBe(
			'Bearer realm="mcp-kyosuke"',
		);

		// Valid auth -> 200 for Markdown bundle, JSON bundle, and /mcp
		const bundleMarkdown = await app.fetch(
			new Request("http://localhost/bundle", {
				headers: { Authorization: "Bearer secret-personal-token" },
			}),
			protectedEnv,
		);
		expect(bundleMarkdown.status).toBe(200);
		expect(bundleMarkdown.headers.get("content-type")).toContain(
			"text/markdown",
		);
		expect(bundleMarkdown.headers.get("cache-control")).toBe(
			"private, max-age=60",
		);
		const bundleText = await bundleMarkdown.text();
		expect(bundleText).toContain("kyosuke Personal LLM Customization Profile");
		expect(bundleText).toContain("implementation");
		expect(bundleText).toContain("get_project_blueprint");

		const bundleJson = await app.fetch(
			new Request("http://localhost/bundle?format=json&lang=en", {
				headers: { Authorization: "Bearer secret-personal-token" },
			}),
			protectedEnv,
		);
		expect(bundleJson.status).toBe(200);
		const parsedBundle = (await bundleJson.json()) as {
			lang: string;
			playbookSections: string[];
			blueprints: string[];
			guidelines: Array<{ topic: string }>;
		};
		expect(parsedBundle.lang).toBe("en");
		expect(parsedBundle.playbookSections.length).toBe(4);
		expect(parsedBundle.blueprints.length).toBe(5);
		expect(parsedBundle.guidelines.length).toBe(10);

		const validMcp = await sendMcpRequest(
			"prompts/list",
			{},
			{ authHeader: "Bearer secret-personal-token", env: protectedEnv },
		);
		expect(validMcp.status).toBe(200);
	});

	test("GET /mcp and DELETE /mcp return 405 Method Not Allowed with Allow header", async () => {
		const getRes = await app.fetch(new Request("http://localhost/mcp"), {});
		expect(getRes.status).toBe(405);
		expect(getRes.headers.get("allow")).toBe("POST, OPTIONS");
		const getBody = (await getRes.json()) as JsonRpcResponse;
		expect(getBody.error?.code).toBe(-32000);

		const deleteRes = await app.fetch(
			new Request("http://localhost/mcp", { method: "DELETE" }),
			{},
		);
		expect(deleteRes.status).toBe(405);
		expect(deleteRes.headers.get("allow")).toBe("POST, OPTIONS");
		const deleteBody = (await deleteRes.json()) as JsonRpcResponse;
		expect(deleteBody.error?.code).toBe(-32000);
	});
});
