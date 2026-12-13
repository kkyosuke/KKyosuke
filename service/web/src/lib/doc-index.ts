import { escapeHtml } from "./html";

export interface JikuSection {
	id: string;
	num: string;
	title: string;
	snippet: string;
}

export interface ReadingMeta {
	minutes: number;
	sections: number;
}

const ARCH_PATTERNS = [
	{ className: "syn-cm", pattern: "#.*$" },
	{ className: "arch-node", pattern: "\\[[^\\]]+\\]" },
	{
		className: "arch-arrow",
		pattern: "├──▶|└──▶|──▶|├──|└──|│|▼|↓|→",
	},
] as const;

const ARCH_REGEX = new RegExp(
	ARCH_PATTERNS.map((entry) => `(${entry.pattern})`).join("|"),
	"gm",
);

const SECTION_START_RE = /<section\b[^>]*\bid="([^"]+)"[^>]*>/gi;
const HEADING_RE = /<h2\b[^>]*>([\s\S]*?)<\/h2>/i;
const SECTION_NUM_RE =
	/<span\b[^>]*class="[^"]*section-number[^"]*"[^>]*>([\s\S]*?)<\/span>/i;

function decodeBasicEntities(text: string): string {
	return text
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&nbsp;/g, " ");
}

function stripHtmlToPlainText(html: string): string {
	return decodeBasicEntities(
		html
			.replace(/<script\b[\s\S]*?<\/script>/gi, " ")
			.replace(/<style\b[\s\S]*?<\/style>/gi, " ")
			.replace(/<[^>]+>/g, " "),
	)
		.replace(/\s+/g, " ")
		.trim();
}

/**
 * Formats ASCII architecture diagrams with Terminal Craft node, arrow, and comment coloring.
 */
export function formatArchitectureDiagram(diagram: string): string {
	ARCH_REGEX.lastIndex = 0;
	let result = "";
	let lastIndex = 0;
	for (const match of diagram.matchAll(ARCH_REGEX)) {
		const matchIndex = match.index ?? 0;
		if (matchIndex > lastIndex) {
			result += escapeHtml(diagram.slice(lastIndex, matchIndex));
		}
		const matchedText = match[0] ?? "";
		let className = "";
		for (let group = 1; group <= ARCH_PATTERNS.length; group++) {
			if (match[group] !== undefined) {
				className = ARCH_PATTERNS[group - 1]?.className ?? "";
				break;
			}
		}
		result += className
			? `<span class="${className}">${escapeHtml(matchedText)}</span>`
			: escapeHtml(matchedText);
		lastIndex = matchIndex + matchedText.length;
	}
	if (lastIndex < diagram.length) {
		result += escapeHtml(diagram.slice(lastIndex));
	}
	return result;
}

/**
 * Extracts section IDs, numbers, titles, and plain-text snippets from pre-rendered Jiku HTML.
 * Shared by the aerial.nvim-style sticky outline and Telescope Live Grep corpus.
 */
export function extractJikuSections(
	html: string,
	maxSnippetLength = 120,
): readonly JikuSection[] {
	const matches = [...html.matchAll(SECTION_START_RE)];
	const sections: JikuSection[] = [];

	for (let index = 0; index < matches.length; index++) {
		const current = matches[index];
		const id = current?.[1]?.trim();
		if (!current || !id) continue;

		const start = (current.index ?? 0) + current[0].length;
		const nextMatch = matches[index + 1];
		const rawEnd = nextMatch?.index ?? html.length;
		const closeIdx = html.indexOf("</section>", start);
		const end = closeIdx !== -1 && closeIdx < rawEnd ? closeIdx : rawEnd;
		const slice = html.slice(start, end);

		const headingMatch = slice.match(HEADING_RE);
		const rawHeading = headingMatch?.[1] ?? "";
		if (!rawHeading) continue;

		const numMatch = rawHeading.match(SECTION_NUM_RE);
		const num = stripHtmlToPlainText(numMatch?.[1] ?? "");
		const title = stripHtmlToPlainText(rawHeading.replace(SECTION_NUM_RE, ""));
		if (!title) continue;

		const bodyHtml = headingMatch
			? slice.slice((headingMatch.index ?? 0) + headingMatch[0].length)
			: slice;
		const plain = stripHtmlToPlainText(bodyHtml);
		const snippet =
			plain.length > maxSnippetLength
				? `${plain.slice(0, maxSnippetLength - 1)}…`
				: plain;

		sections.push({ id, num, title, snippet });
	}

	return sections;
}

/**
 * Estimates reading time and section count from pre-rendered Jiku HTML.
 */
export function estimateReadingMetaFromHtml(html: string): ReadingMeta {
	const sections = extractJikuSections(html).length;
	const plainLength = stripHtmlToPlainText(html).replace(/\s+/g, "").length;
	const minutes = Math.max(1, Math.round(plainLength / 500));
	return { minutes, sections };
}
