import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { renderAllProjectBlueprintsMarkdown } from "../../../service/shared/blueprints";
import type { GuidelineTopic } from "../../../service/shared/catalog";
import {
	AGENT_SKILLS_DISCOVERY_SCHEMA,
	CLAUDE_MARKETPLACE_NAME,
	CLAUDE_PLUGIN_NAME,
	type GeneratedSkillBundleEntry,
	getSkillExpectedReferenceFiles,
	isSafeSkillRelativePath,
	SKILL_DEFINITIONS,
	type SkillName,
	type SkillsBundlePayload,
} from "../../../service/shared/skills-catalog";

const SKILL_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$|^[a-z0-9]$/;
const MAX_SKILL_NAME_LENGTH = 64;
const MAX_SKILL_DESCRIPTION_LENGTH = 1024;
const MAX_SKILL_MD_LINES = 500;
const TAR_BLOCK_SIZE = 512;

export interface GeneratedSkillFile {
	relativePath: string;
	absolutePath: string;
	content: string;
}

export interface SkillBuildResult {
	generatedFiles: readonly GeneratedSkillFile[];
	skillsBundleJson: string;
	skillCount: number;
}

export interface ParsedSkillFrontmatter {
	name: string;
	description: string;
	body: string;
}

function sha256Digest(bytes: Uint8Array): string {
	const hex = createHash("sha256").update(bytes).digest("hex");
	return `sha256:${hex}`;
}

function writeAsciiField(
	target: Uint8Array,
	offset: number,
	length: number,
	value: string,
): void {
	const encoded = new TextEncoder().encode(value);
	if (encoded.length > length) {
		throw new Error(`USTAR header field overflow: "${value}" > ${length}`);
	}
	target.set(encoded, offset);
}

function writeOctalField(
	target: Uint8Array,
	offset: number,
	length: number,
	value: number,
): void {
	const octal = value.toString(8).padStart(length - 1, "0");
	if (octal.length >= length) {
		throw new Error(`USTAR octal field overflow: ${value}`);
	}
	writeAsciiField(target, offset, length - 1, octal);
	target[offset + length - 1] = 0;
}

function assertSafeArchiveEntryPath(entryPath: string): void {
	if (!isSafeSkillRelativePath(entryPath)) {
		throw new Error(`Unsafe archive entry path: ${JSON.stringify(entryPath)}`);
	}
}

function createUstarHeader(entryPath: string, size: number): Uint8Array {
	assertSafeArchiveEntryPath(entryPath);
	const header = new Uint8Array(TAR_BLOCK_SIZE);
	writeAsciiField(header, 0, 100, entryPath);
	writeOctalField(header, 100, 8, 0o644);
	writeOctalField(header, 108, 8, 0);
	writeOctalField(header, 116, 8, 0);
	writeOctalField(header, 124, 12, size);
	writeOctalField(header, 136, 12, 0);
	header.fill(0x20, 148, 156);
	header[156] = 0x30; // '0' regular file
	writeAsciiField(header, 257, 6, "ustar");
	writeAsciiField(header, 263, 2, "00");
	writeOctalField(header, 329, 8, 0);
	writeOctalField(header, 337, 8, 0);

	let checksum = 0;
	for (const byte of header) {
		checksum += byte;
	}
	const checksumStr = checksum.toString(8).padStart(6, "0");
	writeAsciiField(header, 148, 6, checksumStr);
	header[154] = 0;
	header[155] = 0x20;
	return header;
}

export function buildDeterministicTarGz(
	entries: Readonly<Record<string, string>>,
): Uint8Array {
	const sortedPaths = Object.keys(entries).sort();
	const encoder = new TextEncoder();
	const chunks: Uint8Array[] = [];

	for (const entryPath of sortedPaths) {
		const text = entries[entryPath];
		if (text === undefined) continue;
		const contentBytes = encoder.encode(text);
		chunks.push(createUstarHeader(entryPath, contentBytes.length));
		chunks.push(contentBytes);
		const remainder = contentBytes.length % TAR_BLOCK_SIZE;
		if (remainder !== 0) {
			chunks.push(new Uint8Array(TAR_BLOCK_SIZE - remainder));
		}
	}
	// End-of-archive marker: two consecutive 512-byte zero blocks
	chunks.push(new Uint8Array(TAR_BLOCK_SIZE * 2));

	const totalSize = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
	const tarBytes = new Uint8Array(totalSize);
	let offset = 0;
	for (const chunk of chunks) {
		tarBytes.set(chunk, offset);
		offset += chunk.length;
	}

	const gzipped = new Uint8Array(gzipSync(tarBytes, { level: 9 }));
	// Normalize gzip header mtime (bytes 4..7 = 0) and OS byte (byte 9 = Unix 3)
	if (gzipped.length >= 10) {
		gzipped[4] = 0;
		gzipped[5] = 0;
		gzipped[6] = 0;
		gzipped[7] = 0;
		gzipped[9] = 3;
	}
	return gzipped;
}

function unquoteYamlScalar(raw: string): string {
	const trimmed = raw.trim();
	if (
		(trimmed.startsWith('"') && trimmed.endsWith('"')) ||
		(trimmed.startsWith("'") && trimmed.endsWith("'"))
	) {
		return trimmed.slice(1, -1);
	}
	return trimmed;
}

function parseFrontmatterFields(
	frontmatterLines: readonly string[],
): Record<string, string> {
	const fields: Record<string, string> = {};
	let index = 0;
	while (index < frontmatterLines.length) {
		const line = frontmatterLines[index] ?? "";
		const match = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
		if (!match?.[1]) {
			index += 1;
			continue;
		}
		const key = match[1];
		const rawValue = (match[2] ?? "").trim();
		if (
			rawValue === ">" ||
			rawValue === ">-" ||
			rawValue === "|" ||
			rawValue === "|-"
		) {
			const blockLines: string[] = [];
			index += 1;
			while (index < frontmatterLines.length) {
				const nextLine = frontmatterLines[index] ?? "";
				if (/^\s+/.test(nextLine)) {
					blockLines.push(nextLine.trim());
					index += 1;
				} else if (nextLine.trim() === "") {
					index += 1;
				} else {
					break;
				}
			}
			fields[key] = rawValue.startsWith(">")
				? blockLines.join(" ").trim()
				: blockLines.join("\n").trim();
			continue;
		}
		fields[key] = unquoteYamlScalar(rawValue);
		index += 1;
	}
	return fields;
}

export function parseAndValidateSkillMd(
	expectedName: SkillName,
	rawContent: string,
	availableReferenceFiles: ReadonlySet<string>,
): ParsedSkillFrontmatter {
	const normalized = rawContent.replace(/\r\n/g, "\n");
	const lines = normalized.split("\n");
	if (lines.length > MAX_SKILL_MD_LINES) {
		throw new Error(
			`${expectedName}/SKILL.md exceeds ${MAX_SKILL_MD_LINES} lines (${lines.length})`,
		);
	}
	if (lines[0]?.trim() !== "---") {
		throw new Error(
			`${expectedName}/SKILL.md must start with YAML frontmatter`,
		);
	}
	const closingIndex = lines.findIndex(
		(line, idx) => idx > 0 && line.trim() === "---",
	);
	if (closingIndex < 0) {
		throw new Error(
			`${expectedName}/SKILL.md has unterminated YAML frontmatter`,
		);
	}

	const fields = parseFrontmatterFields(lines.slice(1, closingIndex));
	const name = fields.name ?? "";
	const description = fields.description ?? "";

	if (name !== expectedName) {
		throw new Error(
			`${expectedName}/SKILL.md frontmatter name "${name}" must match directory "${expectedName}"`,
		);
	}
	if (
		name.length < 1 ||
		name.length > MAX_SKILL_NAME_LENGTH ||
		!SKILL_NAME_PATTERN.test(name)
	) {
		throw new Error(`Invalid Agent Skills name "${name}"`);
	}
	if (!description || description.length > MAX_SKILL_DESCRIPTION_LENGTH) {
		throw new Error(
			`${expectedName}/SKILL.md description must be 1..${MAX_SKILL_DESCRIPTION_LENGTH} chars (got ${description.length})`,
		);
	}

	const body = lines
		.slice(closingIndex + 1)
		.join("\n")
		.trim();
	if (!body) {
		throw new Error(`${expectedName}/SKILL.md body must not be empty`);
	}

	const referencedFiles = new Set<string>();
	for (const match of body.matchAll(/\]\((references\/[^)#\s]+)\)/g)) {
		const refPath = match[1];
		if (!refPath) continue;
		if (!availableReferenceFiles.has(refPath)) {
			throw new Error(
				`${expectedName}/SKILL.md references missing file: ${refPath}`,
			);
		}
		referencedFiles.add(refPath);
	}

	for (const expectedRef of availableReferenceFiles) {
		if (!referencedFiles.has(expectedRef)) {
			throw new Error(
				`${expectedName}/SKILL.md must link to generated reference: ${expectedRef}`,
			);
		}
	}

	return { name, description, body };
}

async function assertSkillsDirectoryParity(repoRoot: string): Promise<void> {
	const skillsRoot = join(repoRoot, "skills");
	const entries = await readdir(skillsRoot, { withFileTypes: true });
	const diskSkillDirs = entries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();
	const catalogSkillNames = SKILL_DEFINITIONS.map((def) => def.name).sort();

	if (JSON.stringify(diskSkillDirs) !== JSON.stringify(catalogSkillNames)) {
		throw new Error(
			`skills/ directories (${diskSkillDirs.join(", ")}) do not match SKILL_DEFINITIONS (${catalogSkillNames.join(", ")})`,
		);
	}
}

async function assertNoOrphanReferenceFiles(
	skillDir: string,
	skillName: SkillName,
	expectedRefs: ReadonlySet<string>,
): Promise<void> {
	const refsDir = join(skillDir, "references");
	let entries: import("node:fs").Dirent[];
	try {
		entries = await readdir(refsDir, { withFileTypes: true });
	} catch {
		return;
	}
	const orphans = entries
		.filter((entry) => entry.isFile())
		.map((entry) => `references/${entry.name}`)
		.filter((relPath) => !expectedRefs.has(relPath));
	if (orphans.length > 0) {
		throw new Error(
			`Orphan reference file(s) under skills/${skillName}/: ${orphans.join(", ")}`,
		);
	}
}

export async function validateClaudePluginManifests(
	repoRoot: string,
): Promise<void> {
	const marketplacePath = join(repoRoot, ".claude-plugin/marketplace.json");
	const pluginPath = join(repoRoot, ".claude-plugin/plugin.json");
	const [rawMarketplace, rawPlugin] = await Promise.all([
		readFile(marketplacePath, "utf8"),
		readFile(pluginPath, "utf8"),
	]);

	const marketplace = JSON.parse(rawMarketplace) as {
		name?: string;
		owner?: { name?: string };
		plugins?: Array<{
			name?: string;
			source?: string;
			version?: string;
		}>;
	};
	const plugin = JSON.parse(rawPlugin) as {
		name?: string;
		version?: string;
		description?: string;
		author?: { name?: string };
	};

	if (marketplace.name !== CLAUDE_MARKETPLACE_NAME) {
		throw new Error(
			`marketplace.json name must be "${CLAUDE_MARKETPLACE_NAME}"`,
		);
	}
	if (!marketplace.owner?.name) {
		throw new Error("marketplace.json owner.name is required");
	}
	const entry = marketplace.plugins?.[0];
	if (!entry || marketplace.plugins?.length !== 1) {
		throw new Error("marketplace.json must declare exactly one root plugin");
	}
	if (entry.name !== CLAUDE_PLUGIN_NAME || plugin.name !== CLAUDE_PLUGIN_NAME) {
		throw new Error(
			`marketplace entry name and plugin.json name must both equal "${CLAUDE_PLUGIN_NAME}"`,
		);
	}
	if (entry.source !== "./") {
		throw new Error('marketplace plugin source must be "./"');
	}
	if (entry.version !== undefined) {
		throw new Error(
			"marketplace entry must omit version when plugin.json defines version (avoids claude plugin validate warning)",
		);
	}
	if (!plugin.version || !plugin.description || !plugin.author?.name) {
		throw new Error(
			"plugin.json requires version, description, and author.name",
		);
	}
}

export async function buildSkillArtifacts(
	repoRoot: string,
	jaGuidelineMarkdownByTopic: Readonly<Record<GuidelineTopic, string>>,
): Promise<SkillBuildResult> {
	await assertSkillsDirectoryParity(repoRoot);
	await validateClaudePluginManifests(repoRoot);

	const generatedFiles: GeneratedSkillFile[] = [];
	const bundleEntries: GeneratedSkillBundleEntry[] = [];
	const blueprintsMarkdown = renderAllProjectBlueprintsMarkdown("ja");

	for (const definition of SKILL_DEFINITIONS) {
		const skillDir = join(repoRoot, "skills", definition.name);
		const expectedRefs = new Set(getSkillExpectedReferenceFiles(definition));
		await assertNoOrphanReferenceFiles(skillDir, definition.name, expectedRefs);

		const skillMdRaw = (
			await readFile(join(skillDir, "SKILL.md"), "utf8")
		).replace(/\r\n/g, "\n");
		const parsed = parseAndValidateSkillMd(
			definition.name,
			skillMdRaw,
			expectedRefs,
		);

		const fileContents: Record<string, string> = {
			"SKILL.md": skillMdRaw,
		};

		for (const topic of definition.guidelineTopics) {
			const relRefPath = `references/${topic}.md`;
			const markdown = jaGuidelineMarkdownByTopic[topic];
			const normalized = markdown.endsWith("\n") ? markdown : `${markdown}\n`;
			fileContents[relRefPath] = normalized;
			generatedFiles.push({
				relativePath: `skills/${definition.name}/${relRefPath}`,
				absolutePath: join(skillDir, relRefPath),
				content: normalized,
			});
		}

		if (definition.includeBlueprints) {
			const relRefPath = "references/blueprints.md";
			const normalized = blueprintsMarkdown.endsWith("\n")
				? blueprintsMarkdown
				: `${blueprintsMarkdown}\n`;
			fileContents[relRefPath] = normalized;
			generatedFiles.push({
				relativePath: `skills/${definition.name}/${relRefPath}`,
				absolutePath: join(skillDir, relRefPath),
				content: normalized,
			});
		}

		const sortedFileList = Object.keys(fileContents).sort();
		const sortedContents: Record<string, string> = {};
		for (const filePath of sortedFileList) {
			const content = fileContents[filePath];
			if (content !== undefined) {
				sortedContents[filePath] = content;
			}
		}

		const archiveBytes = buildDeterministicTarGz(sortedContents);
		bundleEntries.push({
			name: definition.name,
			description: parsed.description,
			files: sortedFileList,
			contents: sortedContents,
			skillMdDigest: sha256Digest(new TextEncoder().encode(skillMdRaw)),
			archiveDigest: sha256Digest(archiveBytes),
			archiveSize: archiveBytes.length,
			archiveBase64: Buffer.from(archiveBytes).toString("base64"),
		});
	}

	generatedFiles.sort((a, b) => a.relativePath.localeCompare(b.relativePath));

	const payload: SkillsBundlePayload = {
		schema: AGENT_SKILLS_DISCOVERY_SCHEMA,
		skills: bundleEntries,
	};

	return {
		generatedFiles,
		skillsBundleJson: `${JSON.stringify(payload, null, "\t")}\n`,
		skillCount: bundleEntries.length,
	};
}
