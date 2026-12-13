import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { describe, expect, test } from "bun:test";

const REPO_ROOT = resolve(import.meta.dir, "../../..");
const SERVICE_ROOT = resolve(REPO_ROOT, "service");
const WORKFLOWS_DIR = resolve(REPO_ROOT, ".github/workflows");
const ROOT_AGENTS_PATH = resolve(REPO_ROOT, "AGENTS.md");

export interface TypeScriptNodeLike {
	getStart(sourceFile?: TypeScriptSourceFileLike): number;
	getEnd(): number;
}

export interface TypeScriptFunctionDeclarationLike extends TypeScriptNodeLike {
	name?: { text: string };
}

export interface TypeScriptSourceFileLike extends TypeScriptNodeLike {
	getLineAndCharacterOfPosition(pos: number): { line: number };
}

export interface TypeScriptCompilerLike {
	ScriptTarget: { Latest: number };
	createSourceFile(
		fileName: string,
		sourceText: string,
		languageVersion: number,
		setParentNodes?: boolean,
	): TypeScriptSourceFileLike;
	isFunctionDeclaration(
		node: TypeScriptNodeLike,
	): node is TypeScriptFunctionDeclarationLike;
	forEachChild(
		node: TypeScriptNodeLike,
		cbNode: (node: TypeScriptNodeLike) => void,
	): void;
}

function collectTypeScriptFiles(directory: string): string[] {
	const results: string[] = [];
	for (const entry of readdirSync(directory)) {
		if (
			entry === "node_modules" ||
			entry === "tests" ||
			entry === "scripts" ||
			entry.startsWith(".")
		) {
			continue;
		}
		const fullPath = resolve(directory, entry);
		const stats = statSync(fullPath);
		if (stats.isDirectory()) {
			results.push(...collectTypeScriptFiles(fullPath));
		} else if (entry.endsWith(".ts") && !entry.endsWith(".d.ts")) {
			results.push(fullPath);
		}
	}
	return results.sort();
}

function extractRelativeTsImports(filePath: string): string[] {
	const content = readFileSync(filePath, "utf8");
	const matches = content.matchAll(
		/(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+["'](\.[^"']+)["']/g,
	);
	const resolvedImports: string[] = [];

	for (const match of matches) {
		const specifier = match[1];
		if (
			!specifier ||
			specifier.endsWith(".md") ||
			specifier.endsWith(".css") ||
			specifier.endsWith(".sh") ||
			specifier.endsWith(".json") ||
			specifier.endsWith(".txt")
		) {
			continue;
		}
		const baseTarget = resolve(dirname(filePath), specifier);
		const candidate = existsSync(`${baseTarget}.ts`)
			? `${baseTarget}.ts`
			: existsSync(resolve(baseTarget, "index.ts"))
				? resolve(baseTarget, "index.ts")
				: baseTarget;
		if (candidate.endsWith(".ts") && existsSync(candidate)) {
			resolvedImports.push(candidate);
		}
	}

	return resolvedImports;
}

type LayerName =
	| "entrypoint"
	| "handlers"
	| "domain"
	| "data"
	| "lib"
	| "config"
	| "shared";

const LAYER_RANK: Record<LayerName, number> = {
	entrypoint: 5,
	handlers: 4,
	domain: 3,
	data: 2,
	lib: 1,
	config: 1,
	shared: 0,
};

function classifyFileLayer(filePath: string): {
	service: "shared" | "mcp" | "web";
	layer: LayerName;
} {
	const rel = relative(SERVICE_ROOT, filePath).replace(/\\/g, "/");
	if (rel.startsWith("shared/")) {
		return { service: "shared", layer: "shared" };
	}

	const service = rel.startsWith("mcp/") ? "mcp" : "web";
	const inner = rel.slice(service.length + 1);
	if (inner === "index.ts") return { service, layer: "entrypoint" };
	if (inner.startsWith("src/handlers/")) return { service, layer: "handlers" };
	if (inner.startsWith("src/mcp/") || inner.startsWith("src/views/")) {
		return { service, layer: "domain" };
	}
	if (inner.startsWith("src/data/")) return { service, layer: "data" };
	if (inner.startsWith("src/lib/")) return { service, layer: "lib" };
	if (inner.startsWith("src/config/")) return { service, layer: "config" };

	throw new Error(`Unclassified architecture path: ${rel}`);
}

function measureIndent(line: string): number {
	const match = line.match(/^(\s*)/);
	return match?.[1]?.length ?? 0;
}

function readEnclosingStepBlock(
	lines: readonly string[],
	usesLineIdx: number,
): string {
	let startIdx = usesLineIdx;
	while (startIdx > 0) {
		const current = lines[startIdx] ?? "";
		if (/^\s*-\s+/.test(current)) break;
		if (/^[a-zA-Z0-9_-]+:/.test(current)) break;
		startIdx--;
	}

	const startLine = lines[startIdx] ?? "";
	const itemIndent = measureIndent(startLine);
	const block: string[] = [startLine];

	for (let idx = startIdx + 1; idx < lines.length; idx++) {
		const candidate = lines[idx] ?? "";
		if (candidate.trim().length === 0) {
			block.push(candidate);
			continue;
		}
		if (measureIndent(candidate) <= itemIndent) {
			break;
		}
		block.push(candidate);
	}

	return block.join("\n");
}

function validateTopLevelPermissions(
	fileName: string,
	lines: readonly string[],
): string[] {
	const permIdx = lines.findIndex((line) => /^permissions\s*:/.test(line));
	if (permIdx < 0) {
		return [`${fileName}: missing top-level permissions declaration`];
	}

	const headerLine = (lines[permIdx] ?? "").replace(/#.*$/, "").trim();
	const inlineValue = headerLine.slice("permissions:".length).trim();
	if (inlineValue.length > 0) {
		if (inlineValue === "{}" || inlineValue === "read-all") {
			return [];
		}
		return [
			`${fileName}:${permIdx + 1} top-level permissions must be least-privilege ({} or read-only), got "${inlineValue}"`,
		];
	}

	const violations: string[] = [];
	let entryCount = 0;
	for (let idx = permIdx + 1; idx < lines.length; idx++) {
		const raw = lines[idx] ?? "";
		const trimmed = raw.replace(/#.*$/, "").trim();
		if (trimmed.length === 0) continue;
		if (measureIndent(raw) === 0) break;
		entryCount++;
		const scopeMatch = trimmed.match(
			/^([a-zA-Z0-9_-]+)\s*:\s*([a-zA-Z0-9_-]+)$/,
		);
		if (
			!scopeMatch?.[2] ||
			(scopeMatch[2] !== "read" && scopeMatch[2] !== "none")
		) {
			violations.push(
				`${fileName}:${idx + 1} top-level permission must be read or none (${trimmed})`,
			);
		}
	}

	if (entryCount === 0) {
		violations.push(
			`${fileName}:${permIdx + 1} empty top-level permissions block`,
		);
	}
	return violations;
}

export function findWorkflowViolations(
	fileName: string,
	content: string,
): string[] {
	const lines = content.split(/\r?\n/);
	const violations = validateTopLevelPermissions(fileName, lines);

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i] ?? "";
		const usesMatch = line.match(/^\s*(?:-\s*)?uses:\s*([^\s#]+)/);
		if (!usesMatch?.[1]) continue;

		const ref = usesMatch[1].replace(/^["']|["']$/g, "");
		if (ref.startsWith("./")) continue;

		if (!/@[0-9a-f]{40}$/.test(ref)) {
			violations.push(
				`${fileName}:${i + 1} action must be pinned to 40-char commit SHA (${ref})`,
			);
		}

		if (ref.startsWith("actions/checkout@")) {
			const stepBlock = readEnclosingStepBlock(lines, i);
			if (
				!/^\s+persist-credentials:\s*(?:false|["']false["'])(?:\s+#.*)?\s*$/m.test(
					stepBlock,
				)
			) {
				violations.push(
					`${fileName}:${i + 1} actions/checkout must set persist-credentials: false`,
				);
			}
		}
	}

	return violations;
}

function collectWorkflowViolations(): string[] {
	const workflowFiles = readdirSync(WORKFLOWS_DIR)
		.filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"))
		.sort();

	if (workflowFiles.length === 0) {
		return ["No workflow files found under .github/workflows"];
	}

	return workflowFiles.flatMap((fileName) =>
		findWorkflowViolations(
			fileName,
			readFileSync(resolve(WORKFLOWS_DIR, fileName), "utf8"),
		),
	);
}

export function registerArchitectureTests(ts: TypeScriptCompilerLike): void {
	describe("Architecture hygiene: dependency direction, zero cycles, and thin entrypoints", () => {
		const sourceFiles = [
			...collectTypeScriptFiles(resolve(SERVICE_ROOT, "shared")),
			...collectTypeScriptFiles(resolve(SERVICE_ROOT, "mcp")),
			...collectTypeScriptFiles(resolve(SERVICE_ROOT, "web")),
		];

		test("enforces strictly unidirectional layer dependencies and service isolation", () => {
			const violations: string[] = [];

			for (const file of sourceFiles) {
				const source = classifyFileLayer(file);
				for (const importedFile of extractRelativeTsImports(file)) {
					const target = classifyFileLayer(importedFile);

					// Services must never cross-import each other; shared must never import a service
					if (source.service === "shared" && target.service !== "shared") {
						violations.push(
							`shared -> ${target.service}: ${relative(SERVICE_ROOT, file)} -> ${relative(SERVICE_ROOT, importedFile)}`,
						);
						continue;
					}
					if (
						source.service !== "shared" &&
						target.service !== "shared" &&
						source.service !== target.service
					) {
						violations.push(
							`cross-service: ${relative(SERVICE_ROOT, file)} -> ${relative(SERVICE_ROOT, importedFile)}`,
						);
						continue;
					}

					// Prevent service/web from bundling MCP's multi-format Jiku JSON or blueprint payloads
					const targetRel = relative(SERVICE_ROOT, importedFile).replace(
						/\\/g,
						"/",
					);
					if (
						source.service === "web" &&
						(targetRel === "shared/documents.ts" ||
							targetRel === "shared/blueprints.ts")
					) {
						violations.push(
							`web bundle bloat guard: ${relative(SERVICE_ROOT, file)} must not import ${targetRel}`,
						);
						continue;
					}

					// Strictly downward (or same-layer) dependencies only
					if (LAYER_RANK[target.layer] > LAYER_RANK[source.layer]) {
						violations.push(
							`upward dependency (${source.layer} -> ${target.layer}): ${relative(SERVICE_ROOT, file)} -> ${relative(SERVICE_ROOT, importedFile)}`,
						);
					}
				}
			}

			expect(violations).toEqual([]);
		});

		test("contains zero circular dependencies across shared, mcp, and web", () => {
			const graph = new Map<string, string[]>();
			for (const file of sourceFiles) {
				graph.set(file, extractRelativeTsImports(file));
			}

			const visited = new Set<string>();
			const inStack = new Set<string>();
			const cycles: string[] = [];

			function dfs(node: string, path: string[]): void {
				visited.add(node);
				inStack.add(node);

				for (const next of graph.get(node) ?? []) {
					if (inStack.has(next)) {
						const cycleStart = path.indexOf(next);
						const cycleNodes = [...path.slice(cycleStart), next].map((item) =>
							relative(SERVICE_ROOT, item),
						);
						cycles.push(cycleNodes.join(" -> "));
					} else if (!visited.has(next)) {
						dfs(next, [...path, next]);
					}
				}

				inStack.delete(node);
			}

			for (const file of sourceFiles) {
				if (!visited.has(file)) {
					dfs(file, [file]);
				}
			}

			expect(cycles).toEqual([]);
		});

		test("keeps service entrypoints thin and focused on middleware/route wiring", () => {
			const mcpEntryLines = readFileSync(
				resolve(SERVICE_ROOT, "mcp/index.ts"),
				"utf8",
			).split("\n").length;
			const webEntryLines = readFileSync(
				resolve(SERVICE_ROOT, "web/index.ts"),
				"utf8",
			).split("\n").length;

			expect(mcpEntryLines).toBeLessThan(60);
			expect(webEntryLines).toBeLessThan(60);
		});

		test("keeps every non-template function at or below 100 lines", () => {
			const oversized: string[] = [];

			for (const file of sourceFiles) {
				// vim-script.ts wraps an inline browser script string template
				if (file.endsWith("vim-script.ts")) {
					continue;
				}
				const sourceText = readFileSync(file, "utf8");
				const sourceFile = ts.createSourceFile(
					file,
					sourceText,
					ts.ScriptTarget.Latest,
					true,
				);
				const visit = (node: TypeScriptNodeLike) => {
					if (ts.isFunctionDeclaration(node)) {
						const startLine =
							sourceFile.getLineAndCharacterOfPosition(
								node.getStart(sourceFile),
							).line + 1;
						const endLine =
							sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
						const lineCount = endLine - startLine + 1;
						if (lineCount > 100) {
							const name = node.name?.text ?? "(anonymous)";
							oversized.push(
								`${relative(SERVICE_ROOT, file)}:${startLine} ${name} (${lineCount} lines)`,
							);
						}
					}
					ts.forEachChild(node, visit);
				};
				visit(sourceFile);
			}

			expect(oversized).toEqual([]);
		});

		test("enforces GitHub Actions 40-char SHA pinning, least-privilege permissions, and checkout hygiene", () => {
			expect(collectWorkflowViolations()).toEqual([]);

			const validSha = "11d5960a326750d5838078e36cf38b85af677262";
			expect(
				findWorkflowViolations(
					"bad-perms.yml",
					`permissions: write-all\njobs:\n  t:\n    steps:\n      - uses: actions/checkout@v4\n`,
				),
			).toHaveLength(3);

			expect(
				findWorkflowViolations(
					"top-write.yml",
					`permissions:\n  contents: write\njobs:\n  t:\n    steps:\n      - uses: actions/checkout@${validSha}\n        with:\n          # persist-credentials: false\n`,
				),
			).toHaveLength(2);

			expect(
				findWorkflowViolations(
					"with-before-uses.yml",
					`permissions: {}\njobs:\n  t:\n    steps:\n      - name: Checkout\n        with:\n          persist-credentials: false\n        uses: "actions/checkout@${validSha}"\n      - uses: "./.github/actions/local"\n`,
				),
			).toEqual([]);
		});

		test("keeps root AGENTS.md thin and pointing to existing canonical playbook docs", () => {
			expect(existsSync(ROOT_AGENTS_PATH)).toBe(true);
			const content = readFileSync(ROOT_AGENTS_PATH, "utf8");
			const lines = content.trim().split("\n");
			expect(lines.length).toBeGreaterThanOrEqual(5);
			expect(lines.length).toBeLessThanOrEqual(20);

			const linkedDocs = [...content.matchAll(/\]\((docs\/[^)]+)\)/g)]
				.map((match) => match[1]?.split("#")[0])
				.filter((path): path is string => Boolean(path));
			expect(linkedDocs.length).toBeGreaterThanOrEqual(4);
			for (const docPath of linkedDocs) {
				expect(existsSync(resolve(REPO_ROOT, docPath))).toBe(true);
			}
		});
	});
}
