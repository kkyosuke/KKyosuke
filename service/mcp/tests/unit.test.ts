import {
	DEFAULT_DOCS_URL,
	DEFAULT_HOME_URL,
	DEFAULT_MCP_URL,
} from "../src/config/constants";
import { resolveEnv } from "../src/config/env";
import {
	renderInstallScript,
	renderSessionStartScript,
	SERVER_INSTRUCTIONS,
} from "../src/data/assets";
import {
	getBlueprintUri,
	getProjectBlueprint,
	PROJECT_BLUEPRINT_TYPES,
	PROJECT_BLUEPRINTS,
	type ProjectBlueprintType,
	renderProjectBlueprintMarkdown,
} from "../src/data/blueprints";
import {
	buildSessionBundle,
	extractMatchingSnippet,
	searchRules,
} from "../src/data/rules";
import { mcpRoutes } from "../src/handlers/mcp";
import { isAuthorizedRequest, timingSafeCompare } from "../src/lib/auth";
import {
	createJsonRpcErrorBody,
	JSONRPC_ERROR_METHOD_NOT_ALLOWED,
	JSONRPC_ERROR_UNAUTHORIZED,
} from "../src/lib/http";
import { buildHookSetupPayload, buildInstallCommand } from "../src/mcp/tools";
import { describe, expect, test } from "bun:test";

describe("MCP unit: auth", () => {
	test("timingSafeCompare handles equal, unequal, empty, prefix, and UTF-8 strings", () => {
		expect(timingSafeCompare("secret-123", "secret-123")).toBe(true);
		expect(timingSafeCompare("", "")).toBe(true);
		expect(timingSafeCompare("日本語トークン", "日本語トークン")).toBe(true);

		expect(timingSafeCompare("secret-123", "secret-124")).toBe(false);
		expect(timingSafeCompare("secret", "secret-123")).toBe(false);
		expect(timingSafeCompare("secret-123", "secret")).toBe(false);
		expect(timingSafeCompare("", "a")).toBe(false);
		expect(timingSafeCompare("日本語A", "日本語B")).toBe(false);
	});

	test("isAuthorizedRequest enforces Bearer auth only when expectedToken is configured", () => {
		expect(isAuthorizedRequest(undefined, undefined)).toBe(true);
		expect(isAuthorizedRequest(undefined, "")).toBe(true);
		expect(isAuthorizedRequest("Basic abc", undefined)).toBe(true);

		expect(isAuthorizedRequest(undefined, "tok")).toBe(false);
		expect(isAuthorizedRequest("Basic tok", "tok")).toBe(false);
		expect(isAuthorizedRequest("bearer tok", "tok")).toBe(false);
		expect(isAuthorizedRequest("Bearer ", "tok")).toBe(false);
		expect(isAuthorizedRequest("Bearer    ", "tok")).toBe(false);
		expect(isAuthorizedRequest("Bearer wrong", "tok")).toBe(false);
		expect(isAuthorizedRequest("Bearer tok", "tok")).toBe(true);
		expect(isAuthorizedRequest("Bearer   tok  ", "tok")).toBe(true);
	});
});

describe("MCP unit: env resolution", () => {
	test("resolves defaults, Cloudflare bindings priority, non-string guards, and process.env fallback", () => {
		const prevMcpUrl = process.env.MCP_URL;
		const prevHomeUrl = process.env.HOME_URL;
		const prevDocsUrl = process.env.DOCS_URL;
		const prevToken = process.env.MCP_AUTH_TOKEN;
		try {
			delete process.env.MCP_URL;
			delete process.env.HOME_URL;
			delete process.env.DOCS_URL;
			delete process.env.MCP_AUTH_TOKEN;

			for (const invalidSource of [{}, undefined, null, "invalid", 42]) {
				expect(resolveEnv(invalidSource)).toEqual({
					MCP_URL: DEFAULT_MCP_URL,
					HOME_URL: DEFAULT_HOME_URL,
					DOCS_URL: DEFAULT_DOCS_URL,
					MCP_AUTH_TOKEN: undefined,
				});
			}

			// Explicit bindings win over process.env and stay isolated from it
			process.env.MCP_AUTH_TOKEN = "host-token";
			expect(
				resolveEnv({
					MCP_URL: "https://custom.mcp.dev",
					HOME_URL: "https://custom.home.dev",
					DOCS_URL: "https://custom.home.dev/docs",
				}),
			).toEqual({
				MCP_URL: "https://custom.mcp.dev",
				HOME_URL: "https://custom.home.dev",
				DOCS_URL: "https://custom.home.dev/docs",
				MCP_AUTH_TOKEN: undefined,
			});

			// Non-string binding fields fall back safely to defaults
			expect(
				resolveEnv({
					MCP_URL: 12345,
					HOME_URL: null,
					DOCS_URL: "",
					MCP_AUTH_TOKEN: "",
				}),
			).toEqual({
				MCP_URL: DEFAULT_MCP_URL,
				HOME_URL: DEFAULT_HOME_URL,
				DOCS_URL: DEFAULT_DOCS_URL,
				MCP_AUTH_TOKEN: undefined,
			});

			// Falls back to process.env when no known binding key exists on source
			process.env.MCP_URL = "https://env.mcp.dev";
			process.env.HOME_URL = "https://env.home.dev";
			process.env.DOCS_URL = "https://env.home.dev/docs";
			expect(resolveEnv({})).toEqual({
				MCP_URL: "https://env.mcp.dev",
				HOME_URL: "https://env.home.dev",
				DOCS_URL: "https://env.home.dev/docs",
				MCP_AUTH_TOKEN: "host-token",
			});
		} finally {
			if (prevMcpUrl === undefined) delete process.env.MCP_URL;
			else process.env.MCP_URL = prevMcpUrl;
			if (prevHomeUrl === undefined) delete process.env.HOME_URL;
			else process.env.HOME_URL = prevHomeUrl;
			if (prevDocsUrl === undefined) delete process.env.DOCS_URL;
			else process.env.DOCS_URL = prevDocsUrl;
			if (prevToken === undefined) delete process.env.MCP_AUTH_TOKEN;
			else process.env.MCP_AUTH_TOKEN = prevToken;
		}
	});
});

describe("MCP unit: http helpers & standalone route auth", () => {
	test("builds JSON-RPC 2.0 error envelopes", () => {
		expect(
			createJsonRpcErrorBody(JSONRPC_ERROR_UNAUTHORIZED, "Unauthorized"),
		).toEqual({
			jsonrpc: "2.0",
			error: { code: -32001, message: "Unauthorized" },
			id: null,
		});
		expect(
			createJsonRpcErrorBody(JSONRPC_ERROR_METHOD_NOT_ALLOWED, "Not Allowed"),
		).toEqual({
			jsonrpc: "2.0",
			error: { code: -32000, message: "Not Allowed" },
			id: null,
		});
	});

	test("mcpRoutes allows OPTIONS preflight through auth middleware without Bearer token", async () => {
		const res = await mcpRoutes.fetch(
			new Request("http://localhost/mcp", { method: "OPTIONS" }),
			{ MCP_AUTH_TOKEN: "secret-token" },
		);
		expect(res.status).not.toBe(401);
	});
});

describe("MCP unit: rules search, snippet extraction, and bundle/script rendering", () => {
	test("extractMatchingSnippet handles start, middle, end, and miss boundaries", () => {
		const prefixText = "A".repeat(100);
		const suffixText = "B".repeat(200);
		const middleDoc = `${prefixText} NEEDLE ${suffixText}`;
		const middleSnippet = extractMatchingSnippet(middleDoc, "needle");
		expect(middleSnippet.startsWith("...")).toBe(true);
		expect(middleSnippet.endsWith("...")).toBe(true);
		expect(middleSnippet).toContain("NEEDLE");

		const startDoc = `NEEDLE ${"C".repeat(200)}`;
		const startSnippet = extractMatchingSnippet(startDoc, "NEEDLE");
		expect(startSnippet.startsWith("...")).toBe(false);
		expect(startSnippet.endsWith("...")).toBe(true);

		const endDoc = `${"D".repeat(120)} NEEDLE`;
		const endSnippet = extractMatchingSnippet(endDoc, "NEEDLE");
		expect(endSnippet.startsWith("...")).toBe(true);
		expect(endSnippet.endsWith("...")).toBe(false);

		const missDoc = `Line1\n   Line2   ${"E".repeat(220)}`;
		const missSnippet = extractMatchingSnippet(missDoc, "absent");
		expect(missSnippet.startsWith("Line1 Line2")).toBe(true);
		expect(missSnippet.endsWith("...")).toBe(false);
		expect(missSnippet.length).toBeLessThanOrEqual(180);
		expect(missSnippet.length).toBeGreaterThan(150);
	});

	test("searchRules filters by category, language, and query accurately across playbook, blueprints, rules, code, and setup", () => {
		const allHits = searchRules("");
		expect(allHits.length).toBe(19); // 10 guidelines (4 playbook + 2 rules + 4 code) + 5 blueprints + 4 setup guides

		const playbookHits = searchRules("", { category: "playbook", lang: "ja" });
		expect(playbookHits.length).toBe(4);
		expect(playbookHits.every((hit) => hit.category === "playbook")).toBe(true);

		const blueprintHits = searchRules("monorepo", {
			category: "blueprint",
			lang: "en",
		});
		expect(blueprintHits.length).toBeGreaterThanOrEqual(1);
		expect(blueprintHits.every((hit) => hit.kind === "blueprint")).toBe(true);
		expect(
			blueprintHits.some(
				(hit) =>
					hit.topic === "fullstack-monorepo" &&
					hit.uri === "kyosuke://blueprints/en/fullstack-monorepo",
			),
		).toBe(true);

		const allBlueprints = searchRules("", {
			category: "blueprint",
			lang: "ja",
		});
		expect(allBlueprints.length).toBe(5);

		const codeHits = searchRules("", { category: "code", lang: "en" });
		expect(codeHits.length).toBe(4);
		expect(codeHits.every((hit) => hit.category === "code")).toBe(true);
		expect(
			codeHits.every((hit) => hit.uri.startsWith("kyosuke://guidelines/en/")),
		).toBe(true);

		const ruleHits = searchRules("mutation", { category: "rules", lang: "en" });
		expect(ruleHits.length).toBe(1);
		expect(ruleHits[0]?.topic).toBe("implementation");
		expect(ruleHits[0]?.snippet.toLowerCase()).toContain("mutation");

		const setupOnlyAll = searchRules("", { category: "setup", lang: "ja" });
		expect(setupOnlyAll.length).toBe(4);
		expect(setupOnlyAll.every((hit) => hit.kind === "setup")).toBe(true);

		const setupHits = searchRules("Colima", {
			category: "setup",
			lang: "ja",
		});
		expect(setupHits.length).toBe(1);
		expect(setupHits[0]?.topic).toBe("mac");
		expect(setupHits[0]?.kind === "setup").toBe(true);

		const specKeyHits = searchRules("SETUP-FIREBASE", {
			category: "setup",
			lang: "ja",
		});
		expect(specKeyHits.some((hit) => hit.topic === "firebase")).toBe(true);

		const jikuBlueprints = searchRules("jiku", {
			category: "blueprint",
			lang: "en",
		});
		expect(jikuBlueprints.length).toBe(5);

		const conciseDocHitsEn = searchRules("concise", {
			category: "rules",
			lang: "en",
		});
		expect(conciseDocHitsEn.some((hit) => hit.topic === "documentation")).toBe(
			true,
		);

		const historyDocHitsJa = searchRules("経緯", {
			category: "rules",
			lang: "ja",
		});
		expect(historyDocHitsJa.some((hit) => hit.topic === "documentation")).toBe(
			true,
		);

		const noHits = searchRules("nonexistent-token-xyz-999");
		expect(noHits).toEqual([]);
	});

	test("buildSessionBundle renders engineering standards, blueprint pointers, and guideline pointers in ja and en without personal info", () => {
		const jaBundle = buildSessionBundle("ja");
		expect(jaBundle).toContain("開発ワークフロー・エンジニアリング標準");
		expect(jaBundle).not.toContain("Engineering Workflow & Standards");
		expect(jaBundle).toContain("標準 7 ステップ");
		expect(jaBundle).toContain("Jiku");
		expect(jaBundle).toContain(".jiku");
		expect(jaBundle).toContain("ドキュメント簡潔化");
		expect(jaBundle).toContain("図・表");
		expect(jaBundle).toContain("[[decision_record]]");
		expect(jaBundle).toContain(
			'get_project_blueprint(projectType: "fullstack-monorepo", lang: "ja")',
		);
		expect(jaBundle).toContain(
			'get_guideline(topic: "implementation", lang: "ja")',
		);
		expect(jaBundle).toContain('get_guideline(topic: "workflow", lang: "ja")');
		expect(jaBundle).toContain('get_guideline(topic: "review", lang: "ja")');
		expect(jaBundle).not.toContain("AccelHack");
		expect(jaBundle).not.toContain("@kkyosuke");
		expect(jaBundle).not.toContain("get_persona");

		const enBundle = buildSessionBundle("en");
		expect(enBundle).toContain("Engineering Workflow & Standards");
		expect(enBundle).not.toContain("開発ワークフロー・エンジニアリング標準");
		expect(enBundle).toContain("Implementation Patterns & Rules");
		expect(enBundle).toContain("Jiku");
		expect(enBundle).toContain(".jiku");
		expect(enBundle).toContain("Concise docs");
		expect(enBundle).toContain("diagrams, tables");
		expect(enBundle).toContain("[[decision_record]]");
		expect(enBundle).toContain(
			'get_project_blueprint(projectType: "rust-cli", lang: "en")',
		);
		expect(enBundle).toContain(
			'get_guideline(topic: "documentation", lang: "en")',
		);
		expect(enBundle).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
		expect(enBundle).not.toContain("AccelHack");
		expect(enBundle).not.toContain("@kkyosuke");
		expect(SERVER_INSTRUCTIONS).toContain("get_project_blueprint");
		expect(SERVER_INSTRUCTIONS).toContain("SSoT");
		expect(SERVER_INSTRUCTIONS).toContain("@jiku-lang/jiku");
		expect(SERVER_INSTRUCTIONS).toContain("Concise documentation rules");
		expect(SERVER_INSTRUCTIONS).toContain("[[decision_record]]");
		expect(SERVER_INSTRUCTIONS).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
		expect(SERVER_INSTRUCTIONS).not.toContain("get_persona");
		expect(SERVER_INSTRUCTIONS).not.toContain("AccelHack");
	});

	test("renderSessionStartScript and renderInstallScript replace all placeholders cleanly", () => {
		const sessionScript = renderSessionStartScript(
			"https://mcp.example.dev///",
		);
		expect(sessionScript).toContain("https://mcp.example.dev");
		expect(sessionScript).not.toContain("https://mcp.example.dev/");
		expect(sessionScript).not.toContain("__MCP_URL__");

		const installScript = renderInstallScript("https://mcp.example.dev/");
		expect(installScript).toContain("https://mcp.example.dev");
		expect(installScript).toContain("kk-dev-workflow");
		expect(installScript).toContain("kk-write-doc");
		expect(installScript).not.toContain("__MCP_URL__");
		expect(installScript).not.toContain("__SESSION_START_SCRIPT__");
		expect(installScript).not.toContain("__SKILL_NAMES__");
	});
});

describe("MCP unit: hook setup command & payload builder", () => {
	test("buildInstallCommand formats default, target, scope, and flag combinations", () => {
		expect(
			buildInstallCommand("https://mcp.kyosuke.dev/", "all", "global"),
		).toBe("curl -fsSL https://mcp.kyosuke.dev/install.sh | sh");
		expect(
			buildInstallCommand("https://mcp.kyosuke.dev", "agy", "global"),
		).toBe(
			"curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target agy",
		);
		expect(
			buildInstallCommand("https://mcp.kyosuke.dev", "claude", "workspace"),
		).toBe(
			"curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target claude --scope workspace",
		);
		expect(
			buildInstallCommand(
				"https://mcp.kyosuke.dev",
				"all",
				"global",
				"--dry-run",
			),
		).toBe(
			"curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target all --scope global --dry-run",
		);
		expect(
			buildInstallCommand(
				"https://mcp.kyosuke.dev",
				"codex",
				"workspace",
				"--uninstall",
			),
		).toBe(
			"curl -fsSL https://mcp.kyosuke.dev/install.sh | sh -s -- --target codex --scope workspace --uninstall",
		);
	});

	test("buildHookSetupPayload resolves global vs workspace target files, skills discovery, and generic MCP client config", () => {
		const globalPayload = buildHookSetupPayload(
			"https://mcp.kyosuke.dev/",
			"all",
			"global",
		);
		expect(globalPayload.mcpEndpoint).toBe("https://mcp.kyosuke.dev/mcp");
		expect(globalPayload.bundleEndpoint).toBe("https://mcp.kyosuke.dev/bundle");
		expect(globalPayload.withSkillsCommand).toContain("--with-skills");
		expect(globalPayload.skillsOnlyCommand).toContain("--skills-only");
		expect(globalPayload.skillsDiscovery.agentSkillsIndex).toBe(
			"https://mcp.kyosuke.dev/.well-known/agent-skills/index.json",
		);
		expect(globalPayload.skillsDiscovery.legacySkillsIndex).toBe(
			"https://mcp.kyosuke.dev/.well-known/skills/index.json",
		);
		expect(globalPayload.skillsDiscovery.npxSkillsRepo).toBe(
			"npx skills add kkyosuke/KKyosuke",
		);
		expect(globalPayload.skillsDiscovery.npxSkillsWellKnown).toBe(
			"npx skills add https://mcp.kyosuke.dev",
		);
		expect(globalPayload.skillsDiscovery.claudePluginInstall).toBe(
			"claude plugin install kk@kyosuke-skills",
		);
		expect(globalPayload.genericMcpClient.transport).toBe("streamable-http");
		expect(globalPayload.genericMcpClient.url).toBe(
			"https://mcp.kyosuke.dev/mcp",
		);
		expect(globalPayload.filesManaged.agy).toEqual([
			"~/.gemini/config/mcp_config.json",
			"~/.gemini/config/hooks.json",
		]);
		expect(globalPayload.filesManaged.claude).toEqual([
			"~/.claude.json",
			"~/.claude/settings.json",
		]);
		expect(globalPayload.filesManaged.codex).toEqual([
			"~/.codex/config.toml",
			"~/.codex/hooks.json",
		]);
		expect(globalPayload.skillsManaged).toEqual({
			agy: "~/.gemini/config/skills/kk-*",
			claude: "~/.claude/skills/kk-*",
			codex: "~/.agents/skills/kk-*",
		});

		const workspacePayload = buildHookSetupPayload(
			"https://mcp.kyosuke.dev",
			"claude",
			"workspace",
		);
		expect(workspacePayload.filesManaged.agy).toEqual(["./.agents/hooks.json"]);
		expect(workspacePayload.filesManaged.claude).toEqual([
			"./.mcp.json",
			"./.claude/settings.json",
		]);
		expect(workspacePayload.filesManaged.codex).toEqual([
			"./.codex/config.toml",
			"./.codex/hooks.json",
		]);
		expect(workspacePayload.skillsManaged).toEqual({
			agy: "./.agents/skills/kk-*",
			claude: "./.claude/skills/kk-*",
			codex: "./.agents/skills/kk-*",
		});
	});
});

describe("MCP unit: project blueprints", () => {
	test("exposes all 5 project blueprints with canonical URIs, Jiku doc defaults, bilingual rendering, pure English output, and throws on unknown type", () => {
		expect(PROJECT_BLUEPRINTS.map((bp) => bp.type)).toEqual([
			...PROJECT_BLUEPRINT_TYPES,
		]);

		for (const type of PROJECT_BLUEPRINT_TYPES) {
			const blueprint = getProjectBlueprint(type);
			expect(blueprint.uri).toBe(getBlueprintUri(type));
			expect(getBlueprintUri(type, "ja")).toBe(
				`kyosuke://blueprints/ja/${type}`,
			);
			expect(getBlueprintUri(type, "en")).toBe(
				`kyosuke://blueprints/en/${type}`,
			);

			const jaMarkdown = renderProjectBlueprintMarkdown(type, "ja");
			const enMarkdown = renderProjectBlueprintMarkdown(type, "en");
			expect(jaMarkdown).toContain(blueprint.title.ja);
			expect(jaMarkdown).toContain("## 標準ディレクトリ構成");
			expect(jaMarkdown).toContain(".jiku");
			expect(jaMarkdown).toContain("@jiku-lang/jiku");
			expect(jaMarkdown).toContain("AGENTS.md");
			expect(enMarkdown).toContain(blueprint.title.en);
			expect(enMarkdown).toContain("## Standard Directory Structure");
			expect(enMarkdown).toContain(".jiku");
			expect(enMarkdown).toContain("@jiku-lang/jiku");
			expect(enMarkdown).toContain("AGENTS.md");
			expect(enMarkdown).not.toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
		}

		expect(() =>
			getProjectBlueprint("unknown-type" as ProjectBlueprintType),
		).toThrow("Unknown project blueprint: unknown-type");
	});
});
