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
	test("GET / returns server metadata without leaking secrets", async () => {
		const res = await app.fetch(new Request("http://localhost/"), {
			MCP_URL: "https://mcp.kyosuke.dev",
			MCP_AUTH_TOKEN: "super-secret-token",
		});
		expect(res.status).toBe(200);
		const json = (await res.json()) as {
			name: string;
			auth: string;
			links: { home: string; docs: string };
		};
		expect(json.name).toBe("mcp-kyosuke");
		expect(json.auth).toBe("bearer");
		expect(json.links.home).toBe("https://kyosuke.dev");
		expect(json.links.docs).toBe("https://kyosuke.dev/#docs");
		expect(JSON.stringify(json)).not.toContain("super-secret-token");
		expect(JSON.stringify(json)).not.toContain("ai.kyosuke.dev");
	});

	test("initialize returns personalized server instructions", async () => {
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
		expect(body.result?.instructions).toContain("get_guideline");
	});

	test("prompts/list exposes personal mode and all four dev guideline prompts", async () => {
		const { status, body } = await sendMcpRequest<{
			prompts: Array<{ name: string }>;
		}>("prompts/list");

		expect(status).toBe(200);
		const names = body.result?.prompts.map((p) => p.name) ?? [];
		expect(names).toEqual([
			"kyosuke-mode",
			"commit-message",
			"create-pr",
			"code-review",
			"create-issue",
		]);
	});

	test("prompts/get returns commit-message prompt backed by docs/ja/code/commit.md", async () => {
		const { status, body } = await sendMcpRequest<{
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

		expect(status).toBe(200);
		const text = body.result?.messages[0]?.content.text ?? "";
		expect(text).toContain("ISSUE-42");
		expect(text).toContain("# コミット規約");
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

	test("tools/call get_persona and get_guideline return expected markdown content", async () => {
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

		const guidelineRes = await sendMcpRequest<{
			content: Array<{ type: string; text: string }>;
		}>("tools/call", {
			name: "get_guideline",
			arguments: { topic: "pull-request", lang: "ja" },
		});
		expect(guidelineRes.status).toBe(200);
		expect(guidelineRes.body.result?.content[0]?.text).toContain(
			"# Pull Request作成方針",
		);
	});

	test("resources/list and resources/read serve persona, guidelines, and setup guides", async () => {
		const listRes = await sendMcpRequest<{
			resources: Array<{ uri: string }>;
		}>("resources/list");
		expect(listRes.status).toBe(200);
		const uris = listRes.body.result?.resources.map((r) => r.uri) ?? [];
		expect(uris).toContain("kyosuke://persona");
		expect(uris).toContain("kyosuke://guidelines/ja/review");
		expect(uris).toContain("kyosuke://guidelines/en/commit");
		expect(uris).toContain("kyosuke://setup/mac");

		const readRes = await sendMcpRequest<{
			contents: Array<{ uri: string; text: string }>;
		}>("resources/read", {
			uri: "kyosuke://guidelines/en/issue",
		});
		expect(readRes.status).toBe(200);
		expect(readRes.body.result?.contents[0]?.text).toContain(
			"# Issue Creation Policy",
		);
	});

	test("Bearer token auth blocks unauthorized requests when MCP_AUTH_TOKEN is configured", async () => {
		const protectedEnv: McpAppBindings = {
			MCP_AUTH_TOKEN: "secret-personal-token",
		};

		const missingAuth = await sendMcpRequest(
			"prompts/list",
			{},
			{ env: protectedEnv },
		);
		expect(missingAuth.status).toBe(401);

		const wrongAuth = await sendMcpRequest(
			"prompts/list",
			{},
			{ authHeader: "Bearer wrong-token", env: protectedEnv },
		);
		expect(wrongAuth.status).toBe(401);

		const validAuth = await sendMcpRequest(
			"prompts/list",
			{},
			{ authHeader: "Bearer secret-personal-token", env: protectedEnv },
		);
		expect(validAuth.status).toBe(200);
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
});
