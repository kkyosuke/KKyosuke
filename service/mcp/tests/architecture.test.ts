import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { describe, expect, test } from "bun:test";

const REPO_ROOT = resolve(import.meta.dir, "../../..");
const SERVICE_ROOT = resolve(REPO_ROOT, "service");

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
		const ts = require("typescript") as typeof import("typescript");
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
			const visit = (node: import("typescript").Node) => {
				if (ts.isFunctionDeclaration(node)) {
					const startLine =
						sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
							.line + 1;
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
});
