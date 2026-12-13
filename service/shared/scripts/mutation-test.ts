import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import type * as TypeScript from "typescript";

const serviceRequire = createRequire(join(process.cwd(), "package.json"));
const ts = serviceRequire("typescript") as typeof TypeScript;

type ServiceTarget = "mcp" | "web";

interface Mutant {
	id: number;
	filePath: string;
	relPath: string;
	line: number;
	mutator: string;
	original: string;
	replacement: string;
	start: number;
	end: number;
}

interface MutantOutcome {
	mutant: Mutant;
	status: "killed" | "survived" | "timeout";
}

const REPO_ROOT = resolve(import.meta.dir, "../../..");
const DEFAULT_CONCURRENCY = 4;
const MUTANT_TIMEOUT_MS = 10_000;

const SERVICE_CONFIG: Record<
	ServiceTarget,
	{
		targets: readonly string[];
		testArgs: readonly string[];
	}
> = {
	mcp: {
		targets: [
			"service/shared/lang.ts",
			"service/shared/url.ts",
			"service/shared/text-asset.ts",
			"service/shared/documents.ts",
			"service/shared/skills-catalog.ts",
			"service/shared/skills.ts",
			"service/mcp/src/lib/auth.ts",
			"service/mcp/src/lib/http.ts",
			"service/mcp/src/config/env.ts",
			"service/mcp/src/data/assets.ts",
			"service/mcp/src/data/rules.ts",
			"service/mcp/src/handlers/bundle.ts",
			"service/mcp/src/handlers/mcp.ts",
		],
		testArgs: [
			"tests/shared.test.ts",
			"tests/unit.test.ts",
			"tests/scenario.test.ts",
		],
	},
	web: {
		targets: [
			"service/shared/lang.ts",
			"service/shared/url.ts",
			"service/shared/text-asset.ts",
			"service/shared/skills-catalog.ts",
			"service/shared/skills.ts",
			"service/web/src/config/env.ts",
			"service/web/src/lib/html.ts",
			"service/web/src/lib/contact.ts",
			"service/web/src/lib/security-headers.ts",
			"service/web/src/lib/seo.ts",
			"service/web/src/lib/route-suggest.ts",
			"service/web/src/lib/discovery.ts",
			"service/web/src/views/assets.ts",
			"service/web/src/handlers/contact.ts",
			"service/web/src/handlers/web.ts",
		],
		testArgs: [
			"tests/shared.test.ts",
			"tests/unit.test.ts",
			"tests/scenario.test.ts",
		],
	},
};

const BINARY_OPERATOR_MUTATIONS: Partial<
	Record<TypeScript.SyntaxKind, readonly [string, string][]>
> = {
	[ts.SyntaxKind.EqualsEqualsEqualsToken]: [["equality", "!=="]],
	[ts.SyntaxKind.ExclamationEqualsEqualsToken]: [["equality", "==="]],
	[ts.SyntaxKind.AmpersandAmpersandToken]: [["logical", "||"]],
	[ts.SyntaxKind.BarBarToken]: [["logical", "&&"]],
	[ts.SyntaxKind.LessThanToken]: [
		["relational", "<="],
		["relational", ">="],
	],
	[ts.SyntaxKind.LessThanEqualsToken]: [
		["relational", "<"],
		["relational", ">"],
	],
	[ts.SyntaxKind.GreaterThanToken]: [
		["relational", ">="],
		["relational", "<="],
	],
	[ts.SyntaxKind.GreaterThanEqualsToken]: [
		["relational", ">"],
		["relational", "<"],
	],
	[ts.SyntaxKind.CaretToken]: [["bitwise", "&"]],
	[ts.SyntaxKind.BarEqualsToken]: [["bitwise", "&="]],
};

function isInsideTypeNode(node: TypeScript.Node): boolean {
	let current: TypeScript.Node | undefined = node.parent;
	while (current) {
		if (
			ts.isTypeNode(current) ||
			ts.isInterfaceDeclaration(current) ||
			ts.isTypeAliasDeclaration(current)
		) {
			return true;
		}
		current = current.parent;
	}
	return false;
}

function isSimpleForLoopIncrementComparison(
	node: TypeScript.BinaryExpression,
): boolean {
	return ts.isForStatement(node.parent) && node.parent.condition === node;
}

function collectMutantsFromFile(
	filePath: string,
	nextId: () => number,
): Mutant[] {
	const sourceText = readFileSync(filePath, "utf8");
	const sourceFile = ts.createSourceFile(
		filePath,
		sourceText,
		ts.ScriptTarget.Latest,
		true,
		ts.ScriptKind.TS,
	);
	const relPath = relative(REPO_ROOT, filePath).replace(/\\/g, "/");
	const mutants: Mutant[] = [];

	const addMutant = (
		mutator: string,
		start: number,
		end: number,
		replacement: string,
	) => {
		const original = sourceText.slice(start, end);
		if (original === replacement) {
			return;
		}
		const line = sourceFile.getLineAndCharacterOfPosition(start).line + 1;
		mutants.push({
			id: nextId(),
			filePath,
			relPath,
			line,
			mutator,
			original,
			replacement,
			start,
			end,
		});
	};

	const visit = (node: TypeScript.Node) => {
		if (isInsideTypeNode(node)) {
			return;
		}

		if (ts.isBinaryExpression(node)) {
			const operatorToken = node.operatorToken;
			const entries = BINARY_OPERATOR_MUTATIONS[operatorToken.kind];
			if (entries) {
				for (const [mutator, replacement] of entries) {
					// Avoid infinite loops by skipping `i < len` -> `i >= len` only when safe;
					// `i <= len` and `i >= len` are handled by timeout guard, but skip `i >= len` on for-loop if non-terminating
					if (
						isSimpleForLoopIncrementComparison(node) &&
						replacement === "<="
					) {
						continue;
					}
					addMutant(
						mutator,
						operatorToken.getStart(sourceFile),
						operatorToken.getEnd(),
						replacement,
					);
				}
			}
		} else if (
			ts.isPrefixUnaryExpression(node) &&
			node.operator === ts.SyntaxKind.ExclamationToken
		) {
			addMutant(
				"unary-negation",
				node.getStart(sourceFile),
				node.getEnd(),
				node.operand.getText(sourceFile),
			);
		} else if (node.kind === ts.SyntaxKind.TrueKeyword) {
			addMutant(
				"boolean-literal",
				node.getStart(sourceFile),
				node.getEnd(),
				"false",
			);
		} else if (node.kind === ts.SyntaxKind.FalseKeyword) {
			addMutant(
				"boolean-literal",
				node.getStart(sourceFile),
				node.getEnd(),
				"true",
			);
		} else if (ts.isIfStatement(node)) {
			const exprStart = node.expression.getStart(sourceFile);
			const exprEnd = node.expression.getEnd();
			const exprText = node.expression.getText(sourceFile);
			if (exprText !== "true" && exprText !== "false") {
				addMutant("conditional-true", exprStart, exprEnd, "true");
				addMutant("conditional-false", exprStart, exprEnd, "false");
			}
		}

		ts.forEachChild(node, visit);
	};

	visit(sourceFile);
	return mutants;
}

function createWorkerSandbox(service: ServiceTarget): string {
	const sandboxRoot = mkdtempSync(join(tmpdir(), `kyosuke-mut-${service}-`));

	// Symlink read-only repository docs and setup assets
	for (const topDir of ["docs", "setup", "installation"]) {
		const target = resolve(REPO_ROOT, topDir);
		if (existsSync(target)) {
			symlinkSync(target, join(sandboxRoot, topDir));
		}
	}

	const serviceDir = join(sandboxRoot, "service");
	mkdirSync(serviceDir, { recursive: true });

	// Copy shared source & tests (excluding scripts to stay lean)
	cpSync(resolve(REPO_ROOT, "service/shared"), join(serviceDir, "shared"), {
		recursive: true,
		filter: (src) => !src.includes(`${join("shared", "scripts")}`),
	});

	// Copy target service source & tests (excluding node_modules, which is symlinked)
	const srcServicePath = resolve(REPO_ROOT, "service", service);
	const dstServicePath = join(serviceDir, service);
	cpSync(srcServicePath, dstServicePath, {
		recursive: true,
		filter: (src) => !src.includes("node_modules"),
	});
	symlinkSync(
		join(srcServicePath, "node_modules"),
		join(dstServicePath, "node_modules"),
	);

	return sandboxRoot;
}

async function runTestsInSandbox(
	sandboxRoot: string,
	service: ServiceTarget,
	testArgs: readonly string[],
): Promise<"pass" | "fail" | "timeout"> {
	const cwd = join(sandboxRoot, "service", service);
	const proc = Bun.spawn(["bun", "test", ...testArgs], {
		cwd,
		stdout: "ignore",
		stderr: "ignore",
	});

	let timedOut = false;
	const timer = setTimeout(() => {
		timedOut = true;
		proc.kill();
	}, MUTANT_TIMEOUT_MS);

	const exitCode = await proc.exited;
	clearTimeout(timer);

	if (timedOut) {
		return "timeout";
	}
	return exitCode === 0 ? "pass" : "fail";
}

function parseCliArgs(argv: readonly string[]): {
	service: ServiceTarget;
	minScore: number;
	concurrency: number;
} {
	let service: ServiceTarget = "mcp";
	let minScore = 80;
	let concurrency = DEFAULT_CONCURRENCY;

	for (let index = 0; index < argv.length; index++) {
		const arg = argv[index];
		const next = argv[index + 1];
		if (arg === "--service" && (next === "mcp" || next === "web")) {
			service = next;
			index++;
		} else if (arg === "--min-score" && next) {
			minScore = Number(next);
			index++;
		} else if (arg === "--concurrency" && next) {
			concurrency = Math.max(1, Number(next));
			index++;
		}
	}

	return { service, minScore, concurrency };
}

async function main(): Promise<void> {
	const { service, minScore, concurrency } = parseCliArgs(
		process.argv.slice(2),
	);
	const config = SERVICE_CONFIG[service];

	let mutantCounter = 0;
	const nextId = () => ++mutantCounter;
	const mutants: Mutant[] = [];
	const originals = new Map<string, string>();

	for (const relTarget of config.targets) {
		const fullPath = resolve(REPO_ROOT, relTarget);
		originals.set(relTarget, readFileSync(fullPath, "utf8"));
		mutants.push(...collectMutantsFromFile(fullPath, nextId));
	}

	console.log(
		`[mutation:${service}] Generated ${mutants.length} mutants across ${config.targets.length} files (concurrency=${concurrency})`,
	);

	// Verify baseline passes inside a sandbox before mutating
	const baselineSandbox = createWorkerSandbox(service);
	try {
		const baselineResult = await runTestsInSandbox(
			baselineSandbox,
			service,
			config.testArgs,
		);
		if (baselineResult !== "pass") {
			console.error(
				`[mutation:${service}] Baseline test suite failed (${baselineResult}). Aborting.`,
			);
			process.exit(1);
		}
	} finally {
		rmSync(baselineSandbox, { recursive: true, force: true });
	}

	const queue = [...mutants];
	const outcomes: MutantOutcome[] = [];
	const workerCount = Math.min(concurrency, Math.max(1, mutants.length));

	const workers = Array.from({ length: workerCount }, async () => {
		const sandboxRoot = createWorkerSandbox(service);
		try {
			while (queue.length > 0) {
				const mutant = queue.shift();
				if (!mutant) break;

				const originalSource = originals.get(mutant.relPath) ?? "";
				const mutatedSource =
					originalSource.slice(0, mutant.start) +
					mutant.replacement +
					originalSource.slice(mutant.end);
				const sandboxFile = join(sandboxRoot, mutant.relPath);
				mkdirSync(dirname(sandboxFile), { recursive: true });
				writeFileSync(sandboxFile, mutatedSource, "utf8");

				const result = await runTestsInSandbox(
					sandboxRoot,
					service,
					config.testArgs,
				);
				// Restore original file before next mutant
				writeFileSync(sandboxFile, originalSource, "utf8");

				outcomes.push({
					mutant,
					status:
						result === "pass"
							? "survived"
							: result === "timeout"
								? "timeout"
								: "killed",
				});
			}
		} finally {
			rmSync(sandboxRoot, { recursive: true, force: true });
		}
	});

	await Promise.all(workers);

	const killed = outcomes.filter((item) => item.status === "killed").length;
	const timedOut = outcomes.filter((item) => item.status === "timeout").length;
	const survived = outcomes.filter((item) => item.status === "survived");
	const detected = killed + timedOut;
	const score = mutants.length > 0 ? (detected / mutants.length) * 100 : 100;

	console.log(
		`[mutation:${service}] Summary: ${detected}/${mutants.length} killed (${killed} failed, ${timedOut} timeout, ${survived.length} survived) — Mutation Score: ${score.toFixed(1)}%`,
	);

	if (survived.length > 0) {
		console.log(`[mutation:${service}] Surviving mutants:`);
		for (const item of survived.sort((a, b) => a.mutant.id - b.mutant.id)) {
			const { relPath, line, mutator, original, replacement } = item.mutant;
			console.log(
				`  - ${relPath}:${line} [${mutator}] ${JSON.stringify(original)} -> ${JSON.stringify(replacement)}`,
			);
		}
	}

	if (score < minScore) {
		console.error(
			`[mutation:${service}] Mutation score ${score.toFixed(1)}% is below threshold ${minScore}%`,
		);
		process.exit(1);
	}
}

await main();
