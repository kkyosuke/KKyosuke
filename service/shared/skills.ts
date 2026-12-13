import rawSkillsBundle from "./generated/skills-bundle.json";
import {
	AGENT_SKILLS_DISCOVERY_SCHEMA,
	AGENT_SKILLS_WELL_KNOWN_PREFIX,
	type GeneratedSkillBundleEntry,
	LEGACY_SKILLS_WELL_KNOWN_PREFIX,
	SKILL_DEFINITIONS,
	SKILL_NAMES,
	type SkillName,
	type SkillsBundlePayload,
} from "./skills-catalog";

export const SKILLS_CACHE_CONTROL = "public, max-age=300";

export const SKILLS_BUNDLE = rawSkillsBundle as unknown as SkillsBundlePayload;

export interface AgentSkillsDiscoveryEntry {
	name: SkillName;
	type: "archive";
	description: string;
	url: string;
	digest: string;
}

export interface AgentSkillsDiscoveryIndex {
	$schema: string;
	skills: readonly AgentSkillsDiscoveryEntry[];
}

export interface LegacySkillsDiscoveryEntry {
	name: SkillName;
	description: string;
	files: readonly string[];
}

export interface LegacySkillsDiscoveryIndex {
	skills: readonly LegacySkillsDiscoveryEntry[];
}

export function findGeneratedSkill(
	name: string | undefined,
): GeneratedSkillBundleEntry | undefined {
	if (!name) {
		return undefined;
	}
	return SKILLS_BUNDLE.skills.find((skill) => skill.name === name);
}

export function findSkillFileContent(
	skillName: string | undefined,
	relativePath: string | undefined,
): string | undefined {
	if (!relativePath) {
		return undefined;
	}
	const skill = findGeneratedSkill(skillName);
	if (!skill || !Object.hasOwn(skill.contents, relativePath)) {
		return undefined;
	}
	return skill.contents[relativePath];
}

export function decodeSkillArchiveBytes(
	entry: GeneratedSkillBundleEntry,
): Uint8Array {
	const binary = atob(entry.archiveBase64);
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) {
		bytes[index] = binary.charCodeAt(index);
	}
	return bytes;
}

export function buildAgentSkillsDiscoveryIndex(): AgentSkillsDiscoveryIndex {
	return {
		$schema: AGENT_SKILLS_DISCOVERY_SCHEMA,
		skills: SKILLS_BUNDLE.skills.map((skill) => ({
			name: skill.name,
			type: "archive",
			description: skill.description,
			url: `${AGENT_SKILLS_WELL_KNOWN_PREFIX}/${skill.name}.tar.gz`,
			digest: skill.archiveDigest,
		})),
	};
}

export function buildLegacySkillsDiscoveryIndex(): LegacySkillsDiscoveryIndex {
	return {
		skills: SKILLS_BUNDLE.skills.map((skill) => ({
			name: skill.name,
			description: skill.description,
			files: [...skill.files],
		})),
	};
}

function buildSkillHeaders(
	contentType: string,
	extra?: Readonly<Record<string, string>>,
): Headers {
	const headers = new Headers({
		"Content-Type": contentType,
		"Cache-Control": SKILLS_CACHE_CONTROL,
		"X-Content-Type-Options": "nosniff",
		"Access-Control-Allow-Origin": "*",
		"Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
	});
	if (extra) {
		for (const [key, value] of Object.entries(extra)) {
			headers.set(key, value);
		}
	}
	return headers;
}

function respondNotFound(message = "Not Found"): Response {
	return new Response(message, {
		status: 404,
		headers: buildSkillHeaders("text/plain; charset=utf-8"),
	});
}

function respondWithTextOrHead(
	method: string,
	body: string,
	contentType: string,
	extra?: Readonly<Record<string, string>>,
): Response {
	const byteLength = new TextEncoder().encode(body).byteLength;
	const headers = buildSkillHeaders(contentType, {
		"Content-Length": String(byteLength),
		...extra,
	});
	return new Response(method === "HEAD" ? null : body, {
		status: 200,
		headers,
	});
}

function respondSkillFile(
	method: string,
	skillName: string,
	relativePath: string,
): Response {
	const skill = findGeneratedSkill(skillName);
	const content = findSkillFileContent(skillName, relativePath);
	if (!skill || content === undefined) {
		return respondNotFound("Skill file not found");
	}
	const extra =
		relativePath === "SKILL.md"
			? { ETag: `"${skill.skillMdDigest}"` }
			: undefined;
	return respondWithTextOrHead(
		method,
		content,
		"text/markdown; charset=utf-8",
		extra,
	);
}

function respondSkillArchive(method: string, skillName: string): Response {
	const skill = findGeneratedSkill(skillName);
	if (!skill) {
		return respondNotFound("Skill archive not found");
	}
	const bytes = decodeSkillArchiveBytes(skill);
	const headers = buildSkillHeaders("application/gzip", {
		"Content-Length": String(bytes.byteLength),
		"Content-Disposition": `inline; filename="${skill.name}.tar.gz"`,
		ETag: `"${skill.archiveDigest}"`,
	});
	return new Response(method === "HEAD" ? null : bytes, {
		status: 200,
		headers,
	});
}

function decodeSubPath(rawSubPath: string): string | undefined {
	try {
		return rawSubPath
			.split("/")
			.map((segment) => decodeURIComponent(segment))
			.join("/");
	} catch {
		return undefined;
	}
}

function splitSkillSubPath(
	subPath: string,
): { skillName: string; filePath: string } | undefined {
	const slashIndex = subPath.indexOf("/");
	if (slashIndex === -1) {
		return undefined;
	}
	return {
		skillName: subPath.slice(0, slashIndex),
		filePath: subPath.slice(slashIndex + 1),
	};
}

function handleAgentSkillsSubPath(method: string, subPath: string): Response {
	if (subPath === "index.json") {
		return respondWithTextOrHead(
			method,
			`${JSON.stringify(buildAgentSkillsDiscoveryIndex(), null, 2)}\n`,
			"application/json; charset=utf-8",
		);
	}
	const split = splitSkillSubPath(subPath);
	if (!split) {
		if (subPath.endsWith(".tar.gz")) {
			return respondSkillArchive(method, subPath.slice(0, -".tar.gz".length));
		}
		return respondNotFound();
	}
	return respondSkillFile(method, split.skillName, split.filePath);
}

function handleLegacySkillsSubPath(method: string, subPath: string): Response {
	if (subPath === "index.json") {
		return respondWithTextOrHead(
			method,
			`${JSON.stringify(buildLegacySkillsDiscoveryIndex(), null, 2)}\n`,
			"application/json; charset=utf-8",
		);
	}
	const split = splitSkillSubPath(subPath);
	if (!split) {
		return respondNotFound();
	}
	return respondSkillFile(method, split.skillName, split.filePath);
}

export function handleWellKnownSkillsRequest(
	request: Request,
): Response | null {
	const pathname = new URL(request.url).pathname;
	const isV2 =
		pathname === AGENT_SKILLS_WELL_KNOWN_PREFIX ||
		pathname.startsWith(`${AGENT_SKILLS_WELL_KNOWN_PREFIX}/`);
	const isV1 =
		pathname === LEGACY_SKILLS_WELL_KNOWN_PREFIX ||
		pathname.startsWith(`${LEGACY_SKILLS_WELL_KNOWN_PREFIX}/`);

	if (!isV2 && !isV1) {
		return null;
	}

	const method = request.method.toUpperCase();
	if (method === "OPTIONS") {
		return new Response(null, {
			status: 204,
			headers: buildSkillHeaders("text/plain; charset=utf-8"),
		});
	}
	if (method !== "GET" && method !== "HEAD") {
		return new Response("Method Not Allowed", {
			status: 405,
			headers: buildSkillHeaders("text/plain; charset=utf-8", {
				Allow: "GET, HEAD, OPTIONS",
			}),
		});
	}

	const prefix = isV2
		? AGENT_SKILLS_WELL_KNOWN_PREFIX
		: LEGACY_SKILLS_WELL_KNOWN_PREFIX;
	const rawSubPath = pathname.slice(prefix.length).replace(/^\/+/, "");
	const subPath = decodeSubPath(rawSubPath);
	if (!subPath) {
		return new Response("Not Found", {
			status: 404,
			headers: buildSkillHeaders("text/plain; charset=utf-8"),
		});
	}

	return isV2
		? handleAgentSkillsSubPath(method, subPath)
		: handleLegacySkillsSubPath(method, subPath);
}

export {
	AGENT_SKILLS_DISCOVERY_SCHEMA,
	AGENT_SKILLS_WELL_KNOWN_PREFIX,
	LEGACY_SKILLS_WELL_KNOWN_PREFIX,
	SKILL_DEFINITIONS,
	SKILL_NAMES,
};
