import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { app } from "../index";
import type { McpAppBindings } from "../src/config/env";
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

async function runSubprocess(
	cmd: string[],
	options?: {
		env?: Record<string, string | undefined>;
		stdin?: string;
	},
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
	const proc = Bun.spawn(cmd, {
		env: options?.env,
		stdin:
			options?.stdin !== undefined
				? new TextEncoder().encode(options.stdin)
				: "ignore",
		stdout: "pipe",
		stderr: "pipe",
	});
	const [exitCode, stdout, stderr] = await Promise.all([
		proc.exited,
		new Response(proc.stdout).text(),
		new Response(proc.stderr).text(),
	]);
	return { exitCode, stdout, stderr };
}

async function sendMcpRequest<T = Record<string, unknown>>(
	method: string,
	params: Record<string, unknown> = {},
	options?: {
		authHeader?: string;
		env?: McpAppBindings;
	},
): Promise<{ status: number; body: JsonRpcResponse<T> }> {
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
	return { status: response.status, body };
}

describe("mcp-kyosuke remote MCP server", () => {
	test("GET / returns server metadata and install commands without leaking secrets", async () => {
		const res = await app.fetch(new Request("http://localhost/"), {
			MCP_URL: "https://mcp.kyosuke.dev",
			MCP_AUTH_TOKEN: "super-secret-token",
		});
		expect(res.status).toBe(200);
		const json = (await res.json()) as {
			name: string;
			auth: string;
			links: { home: string; docs: string };
			capabilities: {
				prompts: string[];
				tools: string[];
				playbookSections: string[];
				blueprints: string[];
			};
		};
		expect(json.name).toBe("mcp-kyosuke");
		expect(json.auth).toBe("bearer");
		expect(json.links.home).toBe("https://kyosuke.dev");
		expect(json.links.docs).toBe("https://kyosuke.dev/docs");
		expect(json.capabilities.playbookSections.length).toBe(4);
		expect(json.capabilities.blueprints.length).toBe(5);
		expect(JSON.stringify(json)).toContain(
			"https://mcp.kyosuke.dev/install.sh",
		);
		expect(JSON.stringify(json)).not.toContain("super-secret-token");
		expect(JSON.stringify(json)).not.toContain("ai.kyosuke.dev");

		const toolsList = await sendMcpRequest<{
			tools: Array<{ name: string }>;
		}>("tools/list");
		expect(toolsList.status).toBe(200);
		expect(toolsList.body.result?.tools.map((t) => t.name)).toEqual(
			json.capabilities.tools,
		);

		const promptsList = await sendMcpRequest<{
			prompts: Array<{ name: string }>;
		}>("prompts/list");
		expect(promptsList.status).toBe(200);
		expect(promptsList.body.result?.prompts.map((p) => p.name)).toEqual(
			json.capabilities.prompts,
		);
	});

	test("initialize returns personalized server instructions with playbook and blueprint triggers", async () => {
		const { status, body } = await sendMcpRequest<{
			serverInfo: { name: string };
			instructions?: string;
		}>("initialize", {
			protocolVersion: "2025-03-26",
			capabilities: {},
			clientInfo: { name: "test-client", version: "1.0.0" },
		});

		expect(status).toBe(200);
		expect(body.result?.serverInfo.name).toBe("mcp-kyosuke");
		expect(body.result?.instructions).toContain("kyosuke");
		expect(body.result?.instructions).toContain("get_development_playbook");
		expect(body.result?.instructions).toContain("get_project_blueprint");
		expect(body.result?.instructions).toContain("search_rules");
		expect(body.result?.instructions).toContain("get_hook_setup");
	});

	test("prompts/list exposes personal mode, bootstrap/plan prompts, dev guidelines, and write-doc prompt", async () => {
		const { status, body } = await sendMcpRequest<{
			prompts: Array<{ name: string }>;
		}>("prompts/list");

		expect(status).toBe(200);
		const names = body.result?.prompts.map((p) => p.name) ?? [];
		expect(names).toEqual([
			"kyosuke-mode",
			"bootstrap-project",
			"plan-feature",
			"commit-message",
			"create-pr",
			"code-review",
			"create-issue",
			"write-doc",
		]);
	});

	test("prompts/get returns commit-message, write-doc, bootstrap-project, and plan-feature backed by repository docs", async () => {
		const commitRes = await sendMcpRequest<{
			messages: Array<{
				role: string;
				content: { type: string; text: string };
			}>;
		}>("prompts/get", {
			name: "commit-message",
			arguments: {
				changes: "Add personal MCP server",
				ticketId: "ISSUE-42",
				lang: "ja",
			},
		});

		expect(commitRes.status).toBe(200);
		const commitText = commitRes.body.result?.messages[0]?.content.text ?? "";
		expect(commitText).toContain("ISSUE-42");
		expect(commitText).toContain("# コミット規約");

		const docRes = await sendMcpRequest<{
			messages: Array<{
				role: string;
				content: { type: string; text: string };
			}>;
		}>("prompts/get", {
			name: "write-doc",
			arguments: {
				topic: "Personal MCP Hooks",
				docType: "adr",
				lang: "ja",
			},
		});

		expect(docRes.status).toBe(200);
		const docText = docRes.body.result?.messages[0]?.content.text ?? "";
		expect(docText).toContain("# ドキュメントの書き方");
		expect(docText).toContain("ADR");

		const bootstrapRes = await sendMcpRequest<{
			messages: Array<{
				role: string;
				content: { type: string; text: string };
			}>;
		}>("prompts/get", {
			name: "bootstrap-project",
			arguments: {
				projectName: "new-saas",
				projectType: "fullstack-monorepo",
				summary: "AI workflow SaaS",
				lang: "ja",
			},
		});
		expect(bootstrapRes.status).toBe(200);
		const bootstrapText =
			bootstrapRes.body.result?.messages[0]?.content.text ?? "";
		expect(bootstrapText).toContain("new-saas");
		expect(bootstrapText).toContain("AGENTS.md");
		expect(bootstrapText).toContain("apps/");
		expect(bootstrapText).toContain("# 開発の進め方・AI 協働ワークフロー");

		const planRes = await sendMcpRequest<{
			messages: Array<{
				role: string;
				content: { type: string; text: string };
			}>;
		}>("prompts/get", {
			name: "plan-feature",
			arguments: {
				feature: "Add tenant billing export",
				projectType: "nextjs-saas",
				lang: "en",
			},
		});
		expect(planRes.status).toBe(200);
		const planText = planRes.body.result?.messages[0]?.content.text ?? "";
		expect(planText).toContain("Add tenant billing export");
		expect(planText).toContain("# Development Workflow & AI Collaboration");
		expect(planText).toContain("Authorization Matrix");
	});

	test("prompts/get supports English code-review prompt with must/want/Q guidance", async () => {
		const { status, body } = await sendMcpRequest<{
			messages: Array<{
				role: string;
				content: { type: string; text: string };
			}>;
		}>("prompts/get", {
			name: "code-review",
			arguments: {
				diff: "const x = 42;",
				lang: "en",
			},
		});

		expect(status).toBe(200);
		const text = body.result?.messages[0]?.content.text ?? "";
		expect(text).toContain("# Code Review Perspectives");
		expect(text).toContain("Omit trivial `nits`");
	});

	test("tools/call supports persona, playbook, project blueprints, guidelines, search_rules, and hook setup", async () => {
		const personaRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_persona",
			arguments: {},
		});
		expect(personaRes.status).toBe(200);
		expect(personaRes.body.result?.content[0]?.text).toContain(
			"kyosuke Personal LLM Customization Profile",
		);

		const playbookAllRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "all", lang: "ja" },
		});
		expect(playbookAllRes.status).toBe(200);
		const playbookAllText = playbookAllRes.body.result?.content[0]?.text ?? "";
		expect(playbookAllText).toContain("# 開発の進め方・AI 協働ワークフロー");
		expect(playbookAllText).toContain("# 標準ディレクトリ構成・レイヤー設計");
		expect(playbookAllText).toContain("# 品質保証・テスト・機械強制ルール");
		expect(playbookAllText).toContain("# CI/CD・インフラ・セキュリティ運用");

		const playbookSectionRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "directory-structure", lang: "en" },
		});
		expect(playbookSectionRes.status).toBe(200);
		expect(playbookSectionRes.body.result?.content[0]?.text).toContain(
			"# Standard Directory Structure & Layer Architecture",
		);

		for (const projectType of [
			"fullstack-monorepo",
			"nextjs-saas",
			"cloudflare-workers-service",
			"rust-cli",
			"ts-library",
		] as const) {
			const bpJaRes = await sendMcpRequest<{
				content: Array<{ type: string; text: string }>;
			}>("tools/call", {
				name: "get_project_blueprint",
				arguments: { projectType, lang: "ja" },
			});
			expect(bpJaRes.status).toBe(200);
			const bpJaText = bpJaRes.body.result?.content[0]?.text ?? "";
			expect(bpJaText).toContain("## 標準ディレクトリ構成");
			expect(bpJaText).toContain("## そのまま使える `AGENTS.md`");

			const bpEnRes = await sendMcpRequest<{
				content: Array<{ type: string; text: string }>;
			}>("tools/call", {
				name: "get_project_blueprint",
				arguments: { projectType, lang: "en" },
			});
			expect(bpEnRes.status).toBe(200);
			const bpEnText = bpEnRes.body.result?.content[0]?.text ?? "";
			expect(bpEnText).toContain("## Standard Directory Structure");
			expect(bpEnText).not.toMatch(/[\u3040-\u30ff\u4e00-\u9faf]/);
		}

		const listRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "list_guidelines",
			arguments: {},
		});
		expect(listRes.status).toBe(200);
		const parsedList = JSON.parse(
			listRes.body.result?.content[0]?.text ?? "{}",
		) as {
			playbook: { sections: string[] };
			blueprints: Array<{ type: string }>;
			guidelines: Array<{ topic: string; category: string }>;
		};
		expect(parsedList.playbook.sections.length).toBe(4);
		expect(parsedList.blueprints.length).toBe(5);
		expect(parsedList.guidelines.length).toBe(10);

		const implRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "implementation", lang: "ja" },
		});
		expect(implRes.status).toBe(200);
		expect(implRes.body.result?.content[0]?.text).toContain(
			"# 実装方式・実装ルール",
		);

		const searchRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "search_rules",
			arguments: { query: "ADR", category: "rules", lang: "ja" },
		});
		expect(searchRes.status).toBe(200);
		const parsedSearch = JSON.parse(
			searchRes.body.result?.content[0]?.text ?? "{}",
		) as { count: number; hits: Array<{ topic: string }> };
		expect(parsedSearch.count).toBeGreaterThanOrEqual(1);
		expect(parsedSearch.hits.some((h) => h.topic === "documentation")).toBe(
			true,
		);

		const playbookSearchRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "search_rules",
			arguments: { query: "Tarjan", category: "playbook", lang: "ja" },
		});
		expect(playbookSearchRes.status).toBe(200);
		const parsedPlaybookSearch = JSON.parse(
			playbookSearchRes.body.result?.content[0]?.text ?? "{}",
		) as { count: number; hits: Array<{ topic: string }> };
		expect(parsedPlaybookSearch.count).toBeGreaterThanOrEqual(1);
		expect(
			parsedPlaybookSearch.hits.some((h) => h.topic === "quality-and-testing"),
		).toBe(true);

		const blueprintSearchRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "search_rules",
			arguments: {
				query: "fullstack-monorepo",
				category: "blueprint",
				lang: "en",
			},
		});
		expect(blueprintSearchRes.status).toBe(200);
		const parsedBlueprintSearch = JSON.parse(
			blueprintSearchRes.body.result?.content[0]?.text ?? "{}",
		) as {
			count: number;
			hits: Array<{ kind: string; topic: string; uri: string }>;
		};
		expect(parsedBlueprintSearch.count).toBe(1);
		expect(parsedBlueprintSearch.hits[0]?.kind).toBe("blueprint");
		expect(parsedBlueprintSearch.hits[0]?.uri).toBe(
			"kyosuke://blueprints/en/fullstack-monorepo",
		);

		const invalidToolArg = await sendMcpRequest<{
			isError?: boolean;
		}>("tools/call", {
			name: "get_project_blueprint",
			arguments: { projectType: "unknown-type" },
		});
		expect(
			invalidToolArg.body.error !== undefined ||
				invalidToolArg.body.result?.isError === true,
		).toBe(true);

		const hookSetupRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_hook_setup",
			arguments: { target: "all", scope: "global" },
		});
		expect(hookSetupRes.status).toBe(200);
		const parsedHookSetup = JSON.parse(
			hookSetupRes.body.result?.content[0]?.text ?? "{}",
		) as {
			oneLiner: string;
			genericMcpClient: { transport: string; url: string };
			filesManaged: { agy: string[]; claude: string[]; codex: string[] };
		};
		expect(parsedHookSetup.oneLiner).toContain("/install.sh");
		expect(parsedHookSetup.genericMcpClient.transport).toBe("streamable-http");
		expect(parsedHookSetup.genericMcpClient.url).toContain("/mcp");
		expect(parsedHookSetup.filesManaged.agy).toContain(
			"~/.gemini/config/hooks.json",
		);
		expect(parsedHookSetup.filesManaged.claude).toContain(
			"~/.claude/settings.json",
		);
		expect(parsedHookSetup.filesManaged.codex).toContain(
			"~/.codex/config.toml",
		);
	});

	test("tools/call supports Jiku multi-format output (markdown default, json SpecDocument, raw jiku)", async () => {
		const mdRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "workflow", lang: "ja" },
		});
		expect(mdRes.status).toBe(200);
		const mdText = mdRes.body.result?.content[0]?.text ?? "";
		expect(mdText).toContain("# 開発の進め方・AI 協働ワークフロー");
		expect(mdText).toContain("Spec Key: `PB-WORKFLOW-JA`");

		const jsonRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "quality-and-testing", lang: "en", format: "json" },
		});
		expect(jsonRes.status).toBe(200);
		const parsedSpec = JSON.parse(
			jsonRes.body.result?.content[0]?.text ?? "{}",
		) as {
			spec_key: string;
			lang: string;
			blocks: Array<{ id: string; type: string }>;
		};
		expect(parsedSpec.spec_key).toBe("PB-QUALITY-EN");
		expect(parsedSpec.lang).toBe("en");
		expect(parsedSpec.blocks.some((b) => b.type === "permission_matrix")).toBe(
			true,
		);

		const jikuRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "ci-cd-and-security", lang: "ja", format: "jiku" },
		});
		expect(jikuRes.status).toBe(200);
		const jikuText = jikuRes.body.result?.content[0]?.text ?? "";
		expect(jikuText).toContain("[spec PB-CICD-JA]");
		expect(jikuText).toContain("[[diagram #release-promotion]]");

		const playbookAllJsonRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_development_playbook",
			arguments: { section: "all", lang: "en", format: "json" },
		});
		expect(playbookAllJsonRes.status).toBe(200);
		const allSpecs = JSON.parse(
			playbookAllJsonRes.body.result?.content[0]?.text ?? "[]",
		) as Array<{ spec_key: string }>;
		expect(allSpecs.map((s) => s.spec_key)).toEqual([
			"PB-WORKFLOW-EN",
			"PB-STRUCTURE-EN",
			"PB-QUALITY-EN",
			"PB-CICD-EN",
		]);

		const setupJsonRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_setup_guide",
			arguments: { topic: "mac", format: "json" },
		});
		expect(setupJsonRes.status).toBe(200);
		const setupSpec = JSON.parse(
			setupJsonRes.body.result?.content[0]?.text ?? "{}",
		) as { spec_key: string; blocks: Array<{ type: string }> };
		expect(setupSpec.spec_key).toBe("SETUP-MAC");
		expect(setupSpec.blocks.some((b) => b.type === "runbook")).toBe(true);

		const setupJikuRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_setup_guide",
			arguments: { topic: "firebase", format: "jiku" },
		});
		expect(setupJikuRes.status).toBe(200);
		expect(setupJikuRes.body.result?.content[0]?.text).toContain(
			"[spec SETUP-FIREBASE]",
		);

		const invalidFormatRes = await sendMcpRequest<{ isError?: boolean }>(
			"tools/call",
			{
				name: "get_guideline",
				arguments: { topic: "commit", lang: "ja", format: "xml" },
			},
		);
		expect(
			invalidFormatRes.body.error !== undefined ||
				invalidFormatRes.body.result?.isError === true,
		).toBe(true);
	});

	test("resources/list and resources/read serve persona, playbooks, blueprints, guidelines, and setup guides", async () => {
		const listRes = await sendMcpRequest<{
			resources: Array<{ uri: string }>;
		}>("resources/list");
		expect(listRes.status).toBe(200);
		const uris = listRes.body.result?.resources.map((r) => r.uri) ?? [];
		expect(uris).toContain("kyosuke://persona");
		expect(uris).toContain("kyosuke://playbook/ja");
		expect(uris).toContain("kyosuke://playbook/en");
		expect(uris).toContain("kyosuke://blueprints/fullstack-monorepo");
		expect(uris).toContain("kyosuke://blueprints/en/fullstack-monorepo");
		expect(uris).toContain("kyosuke://blueprints/rust-cli");
		expect(uris).toContain("kyosuke://guidelines/ja/workflow");
		expect(uris).toContain("kyosuke://guidelines/en/directory-structure");
		expect(uris).toContain("kyosuke://guidelines/ja/implementation");
		expect(uris).toContain("kyosuke://guidelines/en/documentation");
		expect(uris).toContain("kyosuke://setup/mac");

		const readRes = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", {
			uri: "kyosuke://guidelines/en/documentation",
		});
		expect(readRes.status).toBe(200);
		expect(readRes.body.result?.contents[0]?.text).toContain(
			"# Documentation Guidelines",
		);

		const readPlaybookRes = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", {
			uri: "kyosuke://playbook/ja",
		});
		expect(readPlaybookRes.status).toBe(200);
		expect(readPlaybookRes.body.result?.contents[0]?.text).toContain(
			"# 標準ディレクトリ構成・レイヤー設計",
		);

		const readBlueprintRes = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", {
			uri: "kyosuke://blueprints/en/rust-cli",
		});
		expect(readBlueprintRes.status).toBe(200);
		const enRustText = readBlueprintRes.body.result?.contents[0]?.text ?? "";
		expect(enRustText).toContain("crates/");
		expect(enRustText).not.toMatch(/[\u3040-\u30ff\u4e00-\u9faf]/);

		const unknownResource = await sendMcpRequest("resources/read", {
			uri: "kyosuke://unknown/resource",
		});
		expect(unknownResource.body.error).toBeDefined();
	});

	test("Bearer token auth protects both /mcp and /bundle when MCP_AUTH_TOKEN is configured", async () => {
		const protectedEnv: McpAppBindings = {
			MCP_AUTH_TOKEN: "secret-personal-token",
		};

		const missingAuth = await sendMcpRequest(
			"prompts/list",
			{},
			{ env: protectedEnv },
		);
		expect(missingAuth.status).toBe(401);

		const bundleUnauth = await app.fetch(
			new Request("http://localhost/bundle"),
			protectedEnv,
		);
		expect(bundleUnauth.status).toBe(401);

		const bundleAuth = await app.fetch(
			new Request("http://localhost/bundle", {
				headers: { Authorization: "Bearer secret-personal-token" },
			}),
			protectedEnv,
		);
		expect(bundleAuth.status).toBe(200);
		const bundleText = await bundleAuth.text();
		expect(bundleText).toContain("kyosuke Personal LLM Customization Profile");
		expect(bundleText).toContain("get_project_blueprint");
		expect(bundleText).toContain("get_development_playbook");
		expect(bundleText).toContain("workflow");
		expect(bundleText).toContain("implementation");
		expect(bundleText).toContain("documentation");

		const bundleJson = await app.fetch(
			new Request("http://localhost/bundle?format=json&lang=en", {
				headers: { Authorization: "Bearer secret-personal-token" },
			}),
			protectedEnv,
		);
		expect(bundleJson.status).toBe(200);
		const parsed = (await bundleJson.json()) as {
			lang: string;
			playbookSections: string[];
			blueprints: string[];
			guidelines: Array<{ topic: string }>;
		};
		expect(parsed.lang).toBe("en");
		expect(parsed.playbookSections.length).toBe(4);
		expect(parsed.blueprints.length).toBe(5);
		expect(parsed.guidelines.length).toBe(10);

		const validMcp = await sendMcpRequest(
			"prompts/list",
			{},
			{ authHeader: "Bearer secret-personal-token", env: protectedEnv },
		);
		expect(validMcp.status).toBe(200);
	});

	test("GET /mcp and DELETE /mcp return 405 Method Not Allowed in stateless mode", async () => {
		const getRes = await app.fetch(new Request("http://localhost/mcp"), {});
		expect(getRes.status).toBe(405);
		expect(getRes.headers.get("Allow")).toBe("POST, OPTIONS");

		const deleteRes = await app.fetch(
			new Request("http://localhost/mcp", { method: "DELETE" }),
			{},
		);
		expect(deleteRes.status).toBe(405);
	});

	test("GET /install.sh and SessionStart hook configure Agy, Claude Code, and Codex idempotently and support offline cache + uninstall", async () => {
		const testToken = "e2e-hook-secret";
		const server = Bun.serve({
			port: 0,
			fetch(req) {
				const origin = new URL(req.url).origin;
				return app.fetch(req, {
					MCP_URL: origin,
					MCP_AUTH_TOKEN: testToken,
				});
			},
		});

		const fakeHome = mkdtempSync(join(tmpdir(), "kyosuke-mcp-test-"));
		try {
			const baseUrl = server.url.origin;
			const installRes = await fetch(`${baseUrl}/install.sh`);
			expect(installRes.status).toBe(200);
			const installScript = await installRes.text();
			expect(installScript).toContain(baseUrl);
			expect(installScript).not.toContain("__MCP_URL__");
			expect(installScript).not.toContain("__SESSION_START_SCRIPT__");
			expect(installScript).not.toContain(testToken);

			// Seed pre-existing user configs to verify non-destructive merging
			mkdirSync(join(fakeHome, ".gemini/config"), { recursive: true });
			mkdirSync(join(fakeHome, ".claude"), { recursive: true });
			mkdirSync(join(fakeHome, ".codex"), { recursive: true });
			writeFileSync(
				join(fakeHome, ".gemini/config/mcp_config.json"),
				JSON.stringify({ mcpServers: { existing: { url: "https://ex.dev" } } }),
			);
			writeFileSync(
				join(fakeHome, ".claude/settings.json"),
				JSON.stringify({
					hooks: {
						SessionStart: [
							{
								matcher: "",
								hooks: [{ type: "command", command: "echo existing-hook" }],
							},
						],
					},
				}),
			);
			writeFileSync(
				join(fakeHome, ".codex/config.toml"),
				'model = "gpt-5.4"\n',
			);

			const scriptPath = join(fakeHome, "install.sh");
			writeFileSync(scriptPath, installScript, { mode: 0o755 });

			// POSIX syntax check
			const syntaxCheck = await runSubprocess(["sh", "-n", scriptPath]);
			expect(syntaxCheck.exitCode).toBe(0);

			const envWithFakeHome = {
				...process.env,
				HOME: fakeHome,
				CODEX_HOME: join(fakeHome, ".codex"),
			};

			// 1. Dry-run must not modify existing configs
			const dryRun = await runSubprocess(["sh", scriptPath, "--dry-run"], {
				env: envWithFakeHome,
			});
			expect(dryRun.exitCode).toBe(0);
			expect(readFileSync(join(fakeHome, ".codex/config.toml"), "utf8")).toBe(
				'model = "gpt-5.4"\n',
			);

			// 2. Install twice to confirm idempotency across all 3 clients
			for (let run = 0; run < 2; run++) {
				const installProc = await runSubprocess(
					["sh", scriptPath, "--target", "all", "--scope", "global"],
					{ env: envWithFakeHome },
				);
				expect(installProc.exitCode).toBe(0);
			}

			// Verify Antigravity configs
			const agyMcp = JSON.parse(
				readFileSync(join(fakeHome, ".gemini/config/mcp_config.json"), "utf8"),
			) as { mcpServers: Record<string, { url: string }> };
			expect(agyMcp.mcpServers.existing?.url).toBe("https://ex.dev");
			expect(agyMcp.mcpServers.kyosuke?.url).toBe(`${baseUrl}/mcp`);

			const agyHooks = JSON.parse(
				readFileSync(join(fakeHome, ".gemini/config/hooks.json"), "utf8"),
			) as Record<string, { SessionStart: Array<{ command: string }> }>;
			expect(
				agyHooks["kyosuke-personal-mcp"]?.SessionStart[0]?.command,
			).toContain("--client agy");

			// Verify Claude Code configs (existing hook preserved + no duplicates)
			const claudeMcp = JSON.parse(
				readFileSync(join(fakeHome, ".claude.json"), "utf8"),
			) as {
				mcpServers: Record<
					string,
					{ type: string; url: string; headers: { Authorization: string } }
				>;
			};
			expect(claudeMcp.mcpServers.kyosuke?.type).toBe("http");
			const expectedAuthPlaceholder = ["Bearer $", "{KYOSUKE_MCP_TOKEN}"].join(
				"",
			);
			expect(claudeMcp.mcpServers.kyosuke?.headers.Authorization).toBe(
				expectedAuthPlaceholder,
			);

			const claudeSettings = JSON.parse(
				readFileSync(join(fakeHome, ".claude/settings.json"), "utf8"),
			) as {
				hooks: {
					SessionStart: Array<{ hooks: Array<{ command: string }> }>;
				};
			};
			expect(claudeSettings.hooks.SessionStart.length).toBe(2);

			// Verify Codex configs (existing model preserved + managed TOML block once)
			const codexToml = readFileSync(
				join(fakeHome, ".codex/config.toml"),
				"utf8",
			);
			expect(codexToml).toContain('model = "gpt-5.4"');
			expect(codexToml).toContain("[mcp_servers.kyosuke]");
			expect(codexToml).toContain('bearer_token_env_var = "KYOSUKE_MCP_TOKEN"');
			expect(codexToml.match(/\[mcp_servers\.kyosuke\]/g)?.length).toBe(1);

			const codexHooks = JSON.parse(
				readFileSync(join(fakeHome, ".codex/hooks.json"), "utf8"),
			) as {
				hooks: {
					SessionStart: Array<{ hooks: Array<{ command: string }> }>;
				};
			};
			expect(codexHooks.hooks.SessionStart.length).toBe(1);

			// 3. Execute installed SessionStart hook against live local server for all 3 clients
			const hookPath = join(fakeHome, ".kyosuke/hooks/session-start.sh");
			const hookEnv = {
				...envWithFakeHome,
				KYOSUKE_MCP_TOKEN: testToken,
			};

			const agyRun = await runSubprocess(["sh", hookPath, "--client", "agy"], {
				env: hookEnv,
				stdin: '{"hookEventName":"SessionStart"}',
			});
			expect(agyRun.exitCode).toBe(0);
			const agyOut = JSON.parse(agyRun.stdout) as {
				injectSteps: Array<{ systemMessage: { systemMessage: string } }>;
			};
			expect(agyOut.injectSteps[0]?.systemMessage.systemMessage).toContain(
				"kyosuke Personal LLM Customization Profile",
			);

			for (const client of ["claude", "codex"]) {
				const run = await runSubprocess(["sh", hookPath, "--client", client], {
					env: hookEnv,
					stdin: '{"source":"startup"}',
				});
				expect(run.exitCode).toBe(0);
				const parsedOut = JSON.parse(run.stdout) as {
					hookSpecificOutput: {
						hookEventName: string;
						additionalContext: string;
					};
				};
				expect(parsedOut.hookSpecificOutput.hookEventName).toBe("SessionStart");
				expect(parsedOut.hookSpecificOutput.additionalContext).toContain(
					"implementation",
				);
			}

			// 4. Stop server and confirm offline cache fallback still outputs valid JSON
			server.stop(true);
			const offlineRun = await runSubprocess(
				["sh", hookPath, "--client", "claude"],
				{
					env: {
						...hookEnv,
						KYOSUKE_HOOK_CONNECT_TIMEOUT: "1",
						KYOSUKE_HOOK_MAX_TIME: "1",
					},
					stdin: "",
				},
			);
			expect(offlineRun.exitCode).toBe(0);
			const offlineOut = JSON.parse(offlineRun.stdout) as {
				hookSpecificOutput: { additionalContext: string };
			};
			expect(offlineOut.hookSpecificOutput.additionalContext).toContain(
				"kyosuke Personal LLM Customization Profile",
			);

			// 5. Uninstall cleanly removes only kyosuke entries and preserves user config
			const uninstallProc = await runSubprocess(
				[
					"sh",
					scriptPath,
					"--target",
					"all",
					"--scope",
					"global",
					"--uninstall",
				],
				{ env: envWithFakeHome },
			);
			expect(uninstallProc.exitCode).toBe(0);

			const agyAfter = JSON.parse(
				readFileSync(join(fakeHome, ".gemini/config/mcp_config.json"), "utf8"),
			) as { mcpServers: Record<string, unknown> };
			expect(agyAfter.mcpServers.existing).toBeDefined();
			expect(agyAfter.mcpServers.kyosuke).toBeUndefined();

			const codexAfter = readFileSync(
				join(fakeHome, ".codex/config.toml"),
				"utf8",
			);
			expect(codexAfter).toContain('model = "gpt-5.4"');
			expect(codexAfter).not.toContain("[mcp_servers.kyosuke]");
		} finally {
			server.stop(true);
			rmSync(fakeHome, { recursive: true, force: true });
		}
	}, 15000);
});
