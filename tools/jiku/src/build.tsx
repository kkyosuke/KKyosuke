import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import type { SpecDocument } from "@jiku-lang/jiku/document";
import { collectSpecLintWarnings } from "@jiku-lang/jiku/lint";
import { renderSpecMarkdown } from "@jiku-lang/jiku/markdown";
import { collectSpecReferences } from "@jiku-lang/jiku/references";
import {
	DocumentSections,
	documentNeedsInteractiveBlocks,
	documentNeedsMermaid,
	documentNeedsScreenFlow,
} from "@jiku-lang/jiku/renderer";
import { parseSpecJiku } from "@jiku-lang/jiku/spec-blocks";
import {
	hasReferenceTarget,
	isHttpReference,
	parseExternalReference,
	parseSpecReference,
} from "@jiku-lang/jiku/spec-link";
import { renderToStaticMarkup } from "react-dom/server";
import {
	DOC_MANIFEST,
	type DocManifestEntry,
	type GuidelineSlug,
	JIKU_SCAN_DIRS,
	type SetupSlug,
	type SupportedLang,
} from "./manifest";

export const REPO_ROOT = resolve(import.meta.dir, "../../..");

interface LoadedDoc {
	entry: DocManifestEntry;
	rawJiku: string;
	spec: SpecDocument;
}

export interface WebRenderedDoc {
	specKey: string;
	title: string;
	description: string;
	sourcePath: string;
	html: string;
}

export interface WebGeneratedPayload {
	guidelines: Record<SupportedLang, Record<GuidelineSlug, WebRenderedDoc>>;
	setup: Record<SetupSlug, WebRenderedDoc>;
}

export interface McpRenderedDoc {
	specKey: string;
	title: string;
	description: string;
	sourcePath: string;
	markdown: string;
	jiku: string;
	json: SpecDocument;
}

export interface McpGeneratedPayload {
	guidelines: Record<SupportedLang, Record<GuidelineSlug, McpRenderedDoc>>;
	setup: Record<SetupSlug, McpRenderedDoc>;
}

export interface BuildArtifacts {
	webDocsJson: string;
	webJikuCss: string;
	webJikuRuntimeJs: string;
	mcpDocsJson: string;
	docCount: number;
	runtimeModules: readonly string[];
}

async function collectJikuFilesUnder(dir: string): Promise<string[]> {
	const results: string[] = [];
	const entries = await readdir(dir, { withFileTypes: true });
	for (const entry of entries) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) {
			results.push(...(await collectJikuFilesUnder(fullPath)));
		} else if (entry.isFile() && entry.name.endsWith(".jiku")) {
			results.push(relative(REPO_ROOT, fullPath).replaceAll("\\", "/"));
		}
	}
	return results;
}

function hasUnrenderedMermaidPre(html: string): boolean {
	let pos = 0;
	while (pos < html.length) {
		const idx = html.indexOf("<pre", pos);
		if (idx === -1) return false;
		const nextChar = html[idx + 4];
		if (
			nextChar !== " " &&
			nextChar !== "\t" &&
			nextChar !== "\n" &&
			nextChar !== "\r" &&
			nextChar !== ">"
		) {
			pos = idx + 4;
			continue;
		}
		let end = idx + 4;
		let quote: string | null = null;
		while (end < html.length) {
			const ch = html[end];
			if (quote) {
				if (ch === quote) quote = null;
			} else if (ch === '"' || ch === "'") {
				quote = ch;
			} else if (ch === ">") {
				break;
			}
			end += 1;
		}
		const tag = html.slice(idx, end + 1);
		if (/\sdata-mermaid(?:=|\s|>)/.test(tag)) {
			if (!/\sdata-diagram-svg="[^"]+"/.test(tag)) return true;
		}
		pos = end + 1;
	}
	return false;
}

function buildLinkLabels(
	loadedDocs: readonly LoadedDoc[],
): Record<string, string> {
	const labels: Record<string, string> = {};
	for (const { spec } of loadedDocs) {
		labels[`spec://${spec.spec_key}`] = spec.title;
		for (const block of spec.blocks) {
			labels[`spec://${spec.spec_key}#${block.id}`] =
				`${spec.title} / ${block.title}`;
		}
	}
	return labels;
}

export function resolveWebLink(
	href: string,
	currentSpec: SpecDocument,
	docsByKey: ReadonlyMap<string, Pick<LoadedDoc, "entry" | "spec">>,
): string {
	if (/[\p{Cc}\p{Cf}]/u.test(href)) {
		throw new Error(
			`Unsafe control character in link in ${currentSpec.spec_key}: ${JSON.stringify(href)}`,
		);
	}
	if (parseExternalReference(href)) return "";
	const ref = parseSpecReference(href);
	if (!ref) {
		if (
			isHttpReference(href) ||
			(href.startsWith("#") && href.length > 1) ||
			(href.startsWith("/") &&
				!href.startsWith("//") &&
				!href.startsWith("/\\"))
		) {
			return href;
		}
		throw new Error(
			`Unsafe or unsupported link in ${currentSpec.spec_key}: ${href}`,
		);
	}

	const target = docsByKey.get(ref.key);
	if (!target) {
		throw new Error(
			`Broken spec:// target key in ${currentSpec.spec_key}: ${href}`,
		);
	}
	if (!hasReferenceTarget(ref, target.spec)) {
		throw new Error(
			`Broken spec:// anchor in ${currentSpec.spec_key}: ${href}`,
		);
	}

	if (ref.key === currentSpec.spec_key) {
		return ref.anchor ? `#${ref.anchor}` : "#";
	}
	return ref.anchor
		? `${target.entry.webPath}#${ref.anchor}`
		: target.entry.webPath;
}

function renderEmbeddedDocumentHtml(
	spec: SpecDocument,
	docsByKey: ReadonlyMap<string, LoadedDoc>,
	linkLabels: Readonly<Record<string, string>>,
): string {
	const isEnglish = spec.lang === "en";
	return renderToStaticMarkup(
		<div
			className="spec-document jiku-embedded"
			lang={spec.lang}
			data-spec-key={spec.spec_key}
		>
			<header className="jiku-doc-header">
				<div className="jiku-doc-meta">
					<span className="jiku-spec-key">{spec.spec_key}</span>
					{spec.doc_status ? (
						<span className={`jiku-doc-status is-${spec.doc_status}`}>
							{spec.doc_status}
						</span>
					) : null}
					<span className="jiku-engine-badge">Jiku</span>
				</div>
				<h1 className="jiku-doc-title">{spec.title}</h1>
				{spec.description ? (
					<p className="jiku-doc-lead">{spec.description}</p>
				) : null}
				{spec.blocks.length >= 2 ? (
					<nav
						className="jiku-doc-toc"
						aria-label={isEnglish ? "Sections" : "セクション目次"}
					>
						<ol>
							{spec.blocks.map((block, index) => (
								<li key={block.id}>
									<a href={`#${block.id}`}>
										<span className="jiku-toc-num">
											{String(index + 1).padStart(2, "0")}
										</span>
										<span>{block.title}</span>
									</a>
								</li>
							))}
						</ol>
					</nav>
				) : null}
			</header>
			<DocumentSections
				spec={spec}
				resources={{
					imageSource: (asset) => {
						throw new Error(
							`Unbundled image asset "${asset}" in ${spec.spec_key}`,
						);
					},
					linkTarget: (href) => resolveWebLink(href, spec, docsByKey),
				}}
				linkLabels={linkLabels}
			/>
		</div>,
	);
}

async function bundleRuntimeScript(specifier: string): Promise<string> {
	const resolved = import.meta.resolveSync(specifier);
	const result = await Bun.build({
		entrypoints: [resolved],
		target: "browser",
		format: "iife",
		minify: true,
	});
	const output = result.outputs[0];
	if (!result.success || !output) {
		throw new Error(
			`Failed to bundle ${specifier}:\n${result.logs.join("\n")}`,
		);
	}
	return (await output.text()).trim();
}

async function buildJikuCss(): Promise<string> {
	const [controlsCss, typographyCss, documentCss] = await Promise.all([
		readFile(
			import.meta.resolveSync("@jiku-lang/jiku/ui/controls.css"),
			"utf8",
		),
		readFile(
			import.meta.resolveSync("@jiku-lang/jiku/renderer/typography.css"),
			"utf8",
		),
		readFile(
			import.meta.resolveSync("@jiku-lang/jiku/renderer/document.css"),
			"utf8",
		),
	]);
	return [
		"/* Generated by tools/jiku from @jiku-lang/jiku — do not hand-edit */",
		controlsCss.trim(),
		typographyCss.trim(),
		documentCss.trim(),
		"",
	].join("\n\n");
}

export async function buildAllArtifacts(): Promise<BuildArtifacts> {
	// 1. Verify manifest covers every .jiku file on disk (no orphan/unmanifested docs)
	const discoveredFiles = (
		await Promise.all(
			JIKU_SCAN_DIRS.map((dir) => collectJikuFilesUnder(join(REPO_ROOT, dir))),
		)
	)
		.flat()
		.sort();
	const manifestFiles = DOC_MANIFEST.map((entry) => entry.sourcePath).sort();
	if (JSON.stringify(discoveredFiles) !== JSON.stringify(manifestFiles)) {
		const extra = discoveredFiles.filter((f) => !manifestFiles.includes(f));
		const missing = manifestFiles.filter((f) => !discoveredFiles.includes(f));
		throw new Error(
			`Manifest mismatch with .jiku files on disk.\nExtra unmanifested: ${JSON.stringify(extra)}\nMissing from disk: ${JSON.stringify(missing)}`,
		);
	}

	// 2. Parse & lint all 24 Jiku files
	const loadedDocs: LoadedDoc[] = [];
	const docsByKey = new Map<string, LoadedDoc>();

	for (const entry of DOC_MANIFEST) {
		const absPath = join(REPO_ROOT, entry.sourcePath);
		const rawJiku = (await readFile(absPath, "utf8")).replaceAll("\r\n", "\n");
		const spec = parseSpecJiku(rawJiku);

		if (spec.spec_key !== entry.specKey) {
			throw new Error(
				`spec_key mismatch in ${entry.sourcePath}: expected "${entry.specKey}", got "${spec.spec_key}"`,
			);
		}
		if (docsByKey.has(spec.spec_key)) {
			throw new Error(`Duplicate spec_key: ${spec.spec_key}`);
		}

		const lintWarnings = collectSpecLintWarnings(spec);
		if (lintWarnings.length > 0) {
			const formatted = lintWarnings
				.map((w) => `  - [${w.rule}] #${w.blockId}: ${w.message}`)
				.join("\n");
			throw new Error(
				`Jiku lint warnings in ${entry.sourcePath} (${spec.spec_key}):\n${formatted}`,
			);
		}

		const loaded: LoadedDoc = { entry, rawJiku, spec };
		loadedDocs.push(loaded);
		docsByKey.set(spec.spec_key, loaded);
	}

	// 3. Validate all cross-document and intra-document spec:// references
	for (const { entry, spec } of loadedDocs) {
		for (const ref of collectSpecReferences(spec)) {
			const target = docsByKey.get(ref.key);
			if (!target) {
				throw new Error(
					`Broken spec:// reference in ${entry.sourcePath}: target spec "${ref.key}" does not exist (${ref.href})`,
				);
			}
			if (!hasReferenceTarget(ref, target.spec)) {
				throw new Error(
					`Broken spec:// anchor in ${entry.sourcePath}: "${ref.href}" not found in ${target.entry.sourcePath}`,
				);
			}
		}
	}

	// 4. Pre-render HTML for Web and Markdown/JSON/Jiku for MCP
	const linkLabels = buildLinkLabels(loadedDocs);
	const webGuidelines = {
		ja: {} as Record<GuidelineSlug, WebRenderedDoc>,
		en: {} as Record<GuidelineSlug, WebRenderedDoc>,
	};
	const webSetup = {} as Record<SetupSlug, WebRenderedDoc>;
	const mcpGuidelines = {
		ja: {} as Record<GuidelineSlug, McpRenderedDoc>,
		en: {} as Record<GuidelineSlug, McpRenderedDoc>,
	};
	const mcpSetup = {} as Record<SetupSlug, McpRenderedDoc>;

	let needsInteractive = false;
	let needsMermaid = false;
	let needsScreenFlow = false;
	let needsLenses = false;

	for (const { entry, rawJiku, spec } of loadedDocs) {
		const html = renderEmbeddedDocumentHtml(spec, docsByKey, linkLabels);
		if (hasUnrenderedMermaidPre(html)) {
			throw new Error(
				`Unrendered Mermaid fallback detected in ${entry.sourcePath} (${spec.spec_key}). Use diagrams supported by Jiku's built-in SVG renderer.`,
			);
		}

		if (documentNeedsInteractiveBlocks(spec)) needsInteractive = true;
		if (documentNeedsMermaid(spec)) needsMermaid = true;
		if (documentNeedsScreenFlow(spec)) needsScreenFlow = true;
		if (html.includes('data-doc-lenses=""')) needsLenses = true;

		const markdown = renderSpecMarkdown(spec, { linkLabels });

		const webDoc: WebRenderedDoc = {
			specKey: spec.spec_key,
			title: spec.title,
			description: spec.description ?? "",
			sourcePath: entry.sourcePath,
			html,
		};
		const mcpDoc: McpRenderedDoc = {
			specKey: spec.spec_key,
			title: spec.title,
			description: spec.description ?? "",
			sourcePath: entry.sourcePath,
			markdown,
			jiku: rawJiku,
			json: spec,
		};

		if (entry.kind === "guideline") {
			webGuidelines[entry.lang][entry.slug] = webDoc;
			mcpGuidelines[entry.lang][entry.slug] = mcpDoc;
		} else {
			webSetup[entry.slug] = webDoc;
			mcpSetup[entry.slug] = mcpDoc;
		}
	}

	// 5. Bundle only the required browser runtime scripts from @jiku-lang/jiku
	const runtimeModules: string[] = [
		"@jiku-lang/jiku/renderer/reader-hints.js",
		"@jiku-lang/jiku/renderer/spec-inspector.js",
		...(needsLenses ? ["@jiku-lang/jiku/renderer/document-lenses.js"] : []),
		"@jiku-lang/jiku/renderer/print.js",
		...(needsScreenFlow ? ["@jiku-lang/jiku/renderer/screen-flow.js"] : []),
		...(needsInteractive
			? ["@jiku-lang/jiku/renderer/interactive-blocks.js"]
			: []),
		...(needsMermaid ? ["@jiku-lang/jiku/renderer/diagrams.js"] : []),
	];

	const [webJikuCss, bundledScripts] = await Promise.all([
		buildJikuCss(),
		Promise.all(runtimeModules.map((mod) => bundleRuntimeScript(mod))),
	]);

	const webJikuRuntimeJs = `${bundledScripts.join(";\n")}\n`;

	const webPayload: WebGeneratedPayload = {
		guidelines: webGuidelines,
		setup: webSetup,
	};
	const mcpPayload: McpGeneratedPayload = {
		guidelines: mcpGuidelines,
		setup: mcpSetup,
	};

	return {
		webDocsJson: `${JSON.stringify(webPayload, null, "\t")}\n`,
		webJikuCss,
		webJikuRuntimeJs,
		mcpDocsJson: `${JSON.stringify(mcpPayload, null, "\t")}\n`,
		docCount: loadedDocs.length,
		runtimeModules,
	};
}

export const OUTPUT_FILES = {
	webDocsJson: join(REPO_ROOT, "service/web/src/generated/jiku-docs.json"),
	webJikuCss: join(REPO_ROOT, "service/web/src/generated/jiku.css"),
	webJikuRuntimeJs: join(
		REPO_ROOT,
		"service/web/src/generated/jiku-runtime.txt",
	),
	mcpDocsJson: join(REPO_ROOT, "service/mcp/src/generated/jiku-docs.json"),
} as const;

async function writeOrCheckFile(
	filePath: string,
	expected: string,
	checkOnly: boolean,
): Promise<boolean> {
	if (checkOnly) {
		try {
			const actual = await readFile(filePath, "utf8");
			return actual === expected;
		} catch {
			return false;
		}
	}
	await mkdir(dirname(filePath), { recursive: true });
	await writeFile(filePath, expected, "utf8");
	return true;
}

async function main(): Promise<void> {
	const checkOnly = Bun.argv.includes("--check");
	const artifacts = await buildAllArtifacts();

	const targets: readonly [string, string][] = [
		[OUTPUT_FILES.webDocsJson, artifacts.webDocsJson],
		[OUTPUT_FILES.webJikuCss, artifacts.webJikuCss],
		[OUTPUT_FILES.webJikuRuntimeJs, artifacts.webJikuRuntimeJs],
		[OUTPUT_FILES.mcpDocsJson, artifacts.mcpDocsJson],
	];

	const drifted: string[] = [];
	for (const [filePath, content] of targets) {
		const ok = await writeOrCheckFile(filePath, content, checkOnly);
		if (!ok) {
			drifted.push(relative(REPO_ROOT, filePath));
		}
	}

	if (checkOnly && drifted.length > 0) {
		console.error(
			`Generated Jiku artifacts are out of date:\n${drifted.map((f) => `  - ${f}`).join("\n")}\nRun: cd tools/jiku && bun run generate`,
		);
		process.exit(1);
	}

	const summary = targets
		.map(
			([filePath, content]) =>
				`${relative(REPO_ROOT, filePath)} (${(Buffer.byteLength(content, "utf8") / 1024).toFixed(1)} KiB)`,
		)
		.join("\n  ");

	console.log(
		`[jiku] ${checkOnly ? "Verified" : "Generated"} ${artifacts.docCount} docs (runtime modules: ${artifacts.runtimeModules.length}):\n  ${summary}`,
	);
}

if (import.meta.main) {
	main().catch((error) => {
		console.error(
			error instanceof Error ? (error.stack ?? error.message) : String(error),
		);
		process.exit(1);
	});
}
