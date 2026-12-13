import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { app } from "../index";
import { describe, expect, test } from "bun:test";

async function runSubprocess(
	cmd: string[],
	options?: {
		cwd?: string;
		env?: Record<string, string | undefined>;
		stdin?: string;
	},
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
	const proc = Bun.spawn(cmd, {
		cwd: options?.cwd,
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

describe("MCP E2E: live HTTP server, installer, SessionStart hooks, offline fallback, and uninstall", () => {
	test("full lifecycle across Agy, Claude Code, and Codex (global + workspace + offline + uninstall)", async () => {
		const testToken = "e2e-hook-secret";
		const server = Bun.serve({
			port: 0,
			fetch(request) {
				const origin = new URL(request.url).origin;
				return app.fetch(request, {
					MCP_URL: origin,
					MCP_AUTH_TOKEN: testToken,
				});
			},
		});

		const fakeHome = mkdtempSync(join(tmpdir(), "kyosuke-mcp-e2e-"));
		const workspaceDir = join(fakeHome, "workspace");
		mkdirSync(workspaceDir, { recursive: true });

		try {
			const baseUrl = server.url.origin;

			// 1. Live HTTP endpoints return expected headers and zero secrets
			const installRes = await fetch(`${baseUrl}/install.sh`);
			expect(installRes.status).toBe(200);
			expect(installRes.headers.get("content-type")).toContain(
				"text/x-shellscript",
			);
			expect(installRes.headers.get("cache-control")).toBe(
				"public, max-age=300",
			);
			const installScript = await installRes.text();
			expect(installScript).toContain(baseUrl);
			expect(installScript).not.toContain("__MCP_URL__");
			expect(installScript).not.toContain("__SESSION_START_SCRIPT__");
			expect(installScript).not.toContain(testToken);

			const hookDownloadRes = await fetch(`${baseUrl}/hooks/session-start.sh`);
			expect(hookDownloadRes.status).toBe(200);
			const standaloneHook = await hookDownloadRes.text();
			expect(standaloneHook).toContain(baseUrl);
			expect(standaloneHook).not.toContain("__MCP_URL__");

			// 2. Seed pre-existing user configs to confirm non-destructive merging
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

			// POSIX syntax check on installer script
			const syntaxCheck = await runSubprocess(["sh", "-n", scriptPath]);
			expect(syntaxCheck.exitCode).toBe(0);

			const envWithFakeHome = {
				...process.env,
				HOME: fakeHome,
				CODEX_HOME: join(fakeHome, ".codex"),
			};

			// 3. Dry-run leaves existing configs untouched
			const dryRun = await runSubprocess(["sh", scriptPath, "--dry-run"], {
				env: envWithFakeHome,
			});
			expect(dryRun.exitCode).toBe(0);
			expect(readFileSync(join(fakeHome, ".codex/config.toml"), "utf8")).toBe(
				'model = "gpt-5.4"\n',
			);

			// 4. Global install twice verifies idempotency
			for (let run = 0; run < 2; run++) {
				const installProc = await runSubprocess(
					["sh", scriptPath, "--target", "all", "--scope", "global"],
					{ env: envWithFakeHome },
				);
				expect(installProc.exitCode).toBe(0);
			}

			// Verify Antigravity, Claude Code, and Codex configs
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

			const codexToml = readFileSync(
				join(fakeHome, ".codex/config.toml"),
				"utf8",
			);
			expect(codexToml).toContain('model = "gpt-5.4"');
			expect(codexToml).toContain("[mcp_servers.kyosuke]");
			expect(codexToml.match(/\[mcp_servers\.kyosuke\]/g)?.length).toBe(1);

			// 5. Workspace-scoped install creates local project configs
			const wsInstall = await runSubprocess(
				["sh", scriptPath, "--target", "all", "--scope", "workspace"],
				{ cwd: workspaceDir, env: envWithFakeHome },
			);
			expect(wsInstall.exitCode).toBe(0);
			expect(readFileSync(join(workspaceDir, ".mcp.json"), "utf8")).toContain(
				`${baseUrl}/mcp`,
			);
			expect(
				readFileSync(join(workspaceDir, ".agents/hooks.json"), "utf8"),
			).toContain("--client agy");
			expect(
				readFileSync(join(workspaceDir, ".codex/config.toml"), "utf8"),
			).toContain("[mcp_servers.kyosuke]");

			// 6. Execute SessionStart hook live for all 3 clients
			const hookPath = join(fakeHome, ".kyosuke/hooks/session-start.sh");
			const hookSyntax = await runSubprocess(["sh", "-n", hookPath]);
			expect(hookSyntax.exitCode).toBe(0);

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
				"開発ワークフロー・エンジニアリング標準",
			);
			expect(agyOut.injectSteps[0]?.systemMessage.systemMessage).not.toContain(
				"AccelHack",
			);
			expect(agyOut.injectSteps[0]?.systemMessage.systemMessage).not.toContain(
				"@kkyosuke",
			);

			for (const client of ["claude", "codex"]) {
				const clientRun = await runSubprocess(
					["sh", hookPath, "--client", client],
					{
						env: hookEnv,
						stdin: '{"source":"startup"}',
					},
				);
				expect(clientRun.exitCode).toBe(0);
				const parsedOut = JSON.parse(clientRun.stdout) as {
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

			// 7. Stop server: cached offline fallback succeeds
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
				"開発ワークフロー・エンジニアリング標準",
			);

			// 8. Without cache AND offline: hook fails open cleanly with `{}`
			rmSync(join(fakeHome, ".kyosuke/cache"), {
				recursive: true,
				force: true,
			});
			const failOpenRun = await runSubprocess(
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
			expect(failOpenRun.exitCode).toBe(0);
			expect(failOpenRun.stdout.trim()).toBe("{}");

			// 9. Uninstall removes kyosuke entries cleanly while preserving user configs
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
	}, 20000);

	test("installer Node.js fallback runtime merges and uninstalls configs identically when python3 is absent", async () => {
		const fakeHome = mkdtempSync(join(tmpdir(), "kyosuke-mcp-node-e2e-"));
		const binDir = join(fakeHome, "bin");
		mkdirSync(binDir, { recursive: true });

		try {
			// Build a minimal PATH exposing standard POSIX utilities and node, without python3
			const nodePath = Bun.which("node");
			if (!nodePath) {
				return;
			}
			for (const tool of ["sh", "mkdir", "dirname", "chmod", "cat", "rm"]) {
				const found = Bun.which(tool);
				if (found) {
					symlinkSync(found, join(binDir, tool));
				}
			}
			symlinkSync(nodePath, join(binDir, "node"));

			const installRes = await app.fetch(
				new Request("http://localhost/install.sh"),
				{ MCP_URL: "https://mcp.example.test" },
			);
			const scriptPath = join(fakeHome, "install.sh");
			writeFileSync(scriptPath, await installRes.text(), { mode: 0o755 });

			const nodeOnlyEnv = {
				HOME: fakeHome,
				CODEX_HOME: join(fakeHome, ".codex"),
				PATH: binDir,
			};

			const installRun = await runSubprocess(
				["sh", scriptPath, "--target", "all", "--scope", "global"],
				{ env: nodeOnlyEnv },
			);
			expect(installRun.exitCode).toBe(0);

			const claudeConfig = JSON.parse(
				readFileSync(join(fakeHome, ".claude.json"), "utf8"),
			) as { mcpServers: Record<string, { url: string }> };
			expect(claudeConfig.mcpServers.kyosuke?.url).toBe(
				"https://mcp.example.test/mcp",
			);

			const uninstallRun = await runSubprocess(
				[
					"sh",
					scriptPath,
					"--target",
					"all",
					"--scope",
					"global",
					"--uninstall",
				],
				{ env: nodeOnlyEnv },
			);
			expect(uninstallRun.exitCode).toBe(0);

			const claudeAfter = JSON.parse(
				readFileSync(join(fakeHome, ".claude.json"), "utf8"),
			) as { mcpServers: Record<string, unknown> };
			expect(claudeAfter.mcpServers.kyosuke).toBeUndefined();
		} finally {
			rmSync(fakeHome, { recursive: true, force: true });
		}
	}, 15000);

	test("installer --skills-only and --with-skills download, verify SHA-256 tar.gz archives, preserve custom skills, and uninstall cleanly across Python3 and Node.js runtimes", async () => {
		const { existsSync } = await import("node:fs");
		const server = Bun.serve({
			port: 0,
			fetch(request) {
				const origin = new URL(request.url).origin;
				return app.fetch(request, { MCP_URL: origin });
			},
		});

		const fakeHome = mkdtempSync(join(tmpdir(), "kyosuke-skills-e2e-"));
		const workspaceDir = join(fakeHome, "workspace");
		const nodeBinDir = join(fakeHome, "node-bin");
		mkdirSync(workspaceDir, { recursive: true });
		mkdirSync(nodeBinDir, { recursive: true });

		try {
			const baseUrl = server.url.origin;
			const installRes = await fetch(`${baseUrl}/install.sh`);
			expect(installRes.status).toBe(200);
			const installScript = await installRes.text();
			expect(installScript).not.toContain("__SKILL_NAMES__");

			const scriptPath = join(fakeHome, "install.sh");
			writeFileSync(scriptPath, installScript, { mode: 0o755 });
			const syntaxCheck = await runSubprocess(["sh", "-n", scriptPath]);
			expect(syntaxCheck.exitCode).toBe(0);

			// Seed custom user skills to verify non-destructive install & uninstall
			const agyCustom = join(
				fakeHome,
				".gemini/config/skills/my-custom/SKILL.md",
			);
			const claudeCustom = join(fakeHome, ".claude/skills/my-custom/SKILL.md");
			const codexCustom = join(fakeHome, ".agents/skills/my-custom/SKILL.md");
			for (const customPath of [agyCustom, claudeCustom, codexCustom]) {
				mkdirSync(join(customPath, ".."), { recursive: true });
				writeFileSync(customPath, "---\nname: my-custom\n---\nkeep me\n");
			}

			const envWithFakeHome = {
				...process.env,
				HOME: fakeHome,
				CODEX_HOME: join(fakeHome, ".codex"),
			};

			// 1. Conflicting flags must fail with non-zero exit code
			const conflictRun = await runSubprocess(
				["sh", scriptPath, "--with-skills", "--skills-only"],
				{ env: envWithFakeHome },
			);
			expect(conflictRun.exitCode).not.toBe(0);

			// 2. Dry-run --skills-only writes nothing
			const dryRun = await runSubprocess(
				["sh", scriptPath, "--skills-only", "--dry-run"],
				{ env: envWithFakeHome },
			);
			expect(dryRun.exitCode).toBe(0);
			expect(
				existsSync(
					join(fakeHome, ".gemini/config/skills/kk-dev-workflow/SKILL.md"),
				),
			).toBe(false);

			// 3. --skills-only installs all 4 kk-* skills across Agy, Claude, Codex without touching MCP/hooks
			const skillsOnlyRun = await runSubprocess(
				[
					"sh",
					scriptPath,
					"--target",
					"all",
					"--scope",
					"global",
					"--skills-only",
				],
				{ env: envWithFakeHome },
			);
			expect(skillsOnlyRun.exitCode).toBe(0);
			expect(existsSync(join(fakeHome, ".claude.json"))).toBe(false);
			expect(
				existsSync(join(fakeHome, ".kyosuke/hooks/session-start.sh")),
			).toBe(false);

			for (const root of [
				join(fakeHome, ".gemini/config/skills"),
				join(fakeHome, ".claude/skills"),
				join(fakeHome, ".agents/skills"),
			]) {
				expect(
					readFileSync(join(root, "my-custom/SKILL.md"), "utf8"),
				).toContain("keep me");
				expect(
					readFileSync(join(root, "kk-dev-workflow/SKILL.md"), "utf8"),
				).toContain("name: kk-dev-workflow");
				expect(
					readFileSync(
						join(root, "kk-dev-workflow/references/blueprints.md"),
						"utf8",
					),
				).toContain("fullstack-monorepo");
				expect(
					readFileSync(
						join(root, "kk-git-workflow/references/commit.md"),
						"utf8",
					),
				).toContain("# コミット規約");
				expect(
					readFileSync(
						join(root, "kk-code-review/references/review.md"),
						"utf8",
					),
				).toContain("# コードレビュー観点");
				expect(
					readFileSync(
						join(root, "kk-write-doc/references/documentation.md"),
						"utf8",
					),
				).toContain("# ドキュメントの書き方");
			}

			// 4. Workspace scope deduplicates ./.agents/skills across agy + codex and installs ./.claude/skills
			const wsSkillsRun = await runSubprocess(
				[
					"sh",
					scriptPath,
					"--target",
					"all",
					"--scope",
					"workspace",
					"--skills-only",
				],
				{ cwd: workspaceDir, env: envWithFakeHome },
			);
			expect(wsSkillsRun.exitCode).toBe(0);
			expect(
				existsSync(
					join(workspaceDir, ".agents/skills/kk-dev-workflow/SKILL.md"),
				),
			).toBe(true);
			expect(
				existsSync(
					join(workspaceDir, ".claude/skills/kk-code-review/SKILL.md"),
				),
			).toBe(true);
			expect(wsSkillsRun.stdout.match(/-> \.\/\.agents\/skills/g)?.length).toBe(
				1,
			);

			// 5. Node.js fallback runtime (no python3 in PATH) handles --with-skills install and uninstall
			const nodePath = Bun.which("node");
			if (nodePath) {
				for (const tool of ["sh", "mkdir", "dirname", "chmod", "cat", "rm"]) {
					const found = Bun.which(tool);
					if (found) {
						symlinkSync(found, join(nodeBinDir, tool));
					}
				}
				symlinkSync(nodePath, join(nodeBinDir, "node"));

				const nodeEnv = {
					HOME: fakeHome,
					CODEX_HOME: join(fakeHome, ".codex"),
					PATH: nodeBinDir,
				};
				const nodeInstall = await runSubprocess(
					[
						"sh",
						scriptPath,
						"--target",
						"all",
						"--scope",
						"global",
						"--with-skills",
					],
					{ env: nodeEnv },
				);
				expect(nodeInstall.exitCode).toBe(0);
				expect(existsSync(join(fakeHome, ".claude.json"))).toBe(true);
				expect(
					existsSync(
						join(
							fakeHome,
							".claude/skills/kk-write-doc/references/documentation.md",
						),
					),
				).toBe(true);

				// Stop server and verify offline --uninstall --with-skills still cleans kk-* while keeping custom skills
				server.stop(true);
				const offlineUninstall = await runSubprocess(
					[
						"sh",
						scriptPath,
						"--target",
						"all",
						"--scope",
						"global",
						"--with-skills",
						"--uninstall",
					],
					{ env: nodeEnv },
				);
				expect(offlineUninstall.exitCode).toBe(0);
				for (const root of [
					join(fakeHome, ".gemini/config/skills"),
					join(fakeHome, ".claude/skills"),
					join(fakeHome, ".agents/skills"),
				]) {
					expect(existsSync(join(root, "my-custom/SKILL.md"))).toBe(true);
					expect(existsSync(join(root, "kk-dev-workflow"))).toBe(false);
					expect(existsSync(join(root, "kk-git-workflow"))).toBe(false);
					expect(existsSync(join(root, "kk-code-review"))).toBe(false);
					expect(existsSync(join(root, "kk-write-doc"))).toBe(false);
				}
			}

			// 6. Tampered digest server fails closed without writing corrupted skill files
			const badServer = Bun.serve({
				port: 0,
				fetch(request) {
					const pathname = new URL(request.url).pathname;
					if (pathname === "/.well-known/agent-skills/index.json") {
						return new Response(
							JSON.stringify({
								$schema:
									"https://schemas.agentskills.io/discovery/0.2.0/schema.json",
								skills: [
									{
										name: "kk-code-review",
										type: "skill-md",
										description: "tampered",
										url: "/.well-known/agent-skills/kk-code-review/SKILL.md",
										digest: `sha256:${"0".repeat(64)}`,
									},
								],
							}),
							{ headers: { "Content-Type": "application/json" } },
						);
					}
					return new Response("---\nname: kk-code-review\n---\ntampered\n");
				},
			});
			try {
				const tamperedRun = await runSubprocess(
					[
						"sh",
						scriptPath,
						"--url",
						badServer.url.origin,
						"--target",
						"agy",
						"--scope",
						"global",
						"--skills-only",
					],
					{ env: envWithFakeHome },
				);
				expect(tamperedRun.exitCode).not.toBe(0);
				expect(
					existsSync(
						join(fakeHome, ".gemini/config/skills/kk-code-review/SKILL.md"),
					),
				).toBe(false);
			} finally {
				badServer.stop(true);
			}
		} finally {
			server.stop(true);
			rmSync(fakeHome, { recursive: true, force: true });
		}
	}, 20000);
});
