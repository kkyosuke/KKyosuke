import {
	GUIDELINE_CATEGORIES,
	GUIDELINE_TOPICS,
} from "../../../shared/catalog";
import type { SupportedLang } from "../../../shared/lang";
import { EXTERNAL_LINK_ATTRS, escapeHtml } from "./html";

const HEADING_RE = /^(#{1,6})\s+(.+)$/;
const HEADING_START_RE = /^#{1,6}\s+/;
const RELATIVE_DOC_LINK_RE = new RegExp(
	`^(?:\\./|\\.\\./(?:${GUIDELINE_CATEGORIES.join("|")})/)` +
		`(${GUIDELINE_TOPICS.join("|")})\\.md(?:#([^\\s#]+))?$`,
);

// Private Use Area sentinel avoids colliding with user Markdown content or Biome control-char rules
const PLACEHOLDER_SENTINEL = "\uE000";

export function slugifyHeading(text: string): string {
	return text
		.trim()
		.toLowerCase()
		.replace(/[`*_~()（）【】[\]]/g, "")
		.replace(/[^\p{L}\p{N}\s-]/gu, "")
		.replace(/\s+/g, "-");
}

export function sanitizeHref(rawHref: string, docLang?: SupportedLang): string {
	const href = rawHref.trim();

	// Rewrite relative doc links (e.g. `./commit.md`, `../playbook/workflow.md#step-1`) to in-site routes
	if (docLang) {
		const docMatch = href.match(RELATIVE_DOC_LINK_RE);
		if (docMatch?.[1]) {
			const fragment = docMatch[2] ? `#${docMatch[2]}` : "";
			return `/docs/${docLang}/${docMatch[1]}${fragment}`;
		}
	}

	if (
		href.startsWith("https://") ||
		href.startsWith("http://") ||
		(href.startsWith("/") && !href.startsWith("//")) ||
		href.startsWith("#")
	) {
		return href;
	}

	return "#";
}

function applyEmphasis(escapedText: string): string {
	let result = escapedText;
	result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
	result = result.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
	return result;
}

function renderInline(text: string, docLang?: SupportedLang): string {
	const sanitized = text.replaceAll(PLACEHOLDER_SENTINEL, "");
	const codeTokens: string[] = [];
	const linkTokens: string[] = [];

	// 1. Stash inline code spans first so bold/link parsing can cross `code` safely
	const withCodeTokens = sanitized.replace(
		/`([^`]+)`/g,
		(_match, code: string) => {
			const token = `${PLACEHOLDER_SENTINEL}CODE_${codeTokens.length}${PLACEHOLDER_SENTINEL}`;
			codeTokens.push(`<code>${escapeHtml(code)}</code>`);
			return token;
		},
	);

	// 2. Parse Markdown links on raw URLs (avoiding double-escaping `&` and protecting `*` in URLs)
	const withLinkTokens = withCodeTokens.replace(
		/\[([^\]]+)\]\(([^)]+)\)/g,
		(_match, rawLabel: string, rawUrl: string) => {
			const safeUrl = sanitizeHref(rawUrl, docLang);
			const isExternal =
				safeUrl.startsWith("https://") || safeUrl.startsWith("http://");
			const targetAttrs = isExternal ? EXTERNAL_LINK_ATTRS : "";
			const renderedLabel = applyEmphasis(escapeHtml(rawLabel));
			const token = `${PLACEHOLDER_SENTINEL}LINK_${linkTokens.length}${PLACEHOLDER_SENTINEL}`;
			linkTokens.push(
				`<a href="${escapeHtml(safeUrl)}"${targetAttrs}>${renderedLabel}</a>`,
			);
			return token;
		},
	);

	// 3. Escape remaining prose and apply bold / italic emphasis
	let html = applyEmphasis(escapeHtml(withLinkTokens));

	// 4. Restore stashed links and inline code spans
	html = html.replace(
		/\uE000LINK_(\d+)\uE000/g,
		(_match, idx: string) => linkTokens[Number(idx)] ?? "",
	);
	html = html.replace(
		/\uE000CODE_(\d+)\uE000/g,
		(_match, idx: string) => codeTokens[Number(idx)] ?? "",
	);

	return html;
}

/**
 * Splits a GFM pipe-table row respecting inline code spans (`a | b`) and escaped pipes (`\|`).
 */
export function parseTableCells(line: string): string[] {
	const trimmed = line.trim();
	const cells: string[] = [];
	let current = "";
	let inCode = false;

	let start = 0;
	if (trimmed.startsWith("|")) {
		start = 1;
	}

	// Trim trailing unescaped pipe only
	let end = trimmed.length;
	if (end > start && trimmed[end - 1] === "|") {
		let slashCount = 0;
		for (let k = end - 2; k >= start && trimmed[k] === "\\"; k--) {
			slashCount++;
		}
		if (slashCount % 2 === 0) {
			end--;
		}
	}

	for (let idx = start; idx < end; idx++) {
		const ch = trimmed[idx] ?? "";
		if (ch === "\\" && !inCode && idx + 1 < end && trimmed[idx + 1] === "|") {
			current += "|";
			idx++;
			continue;
		}
		if (ch === "`") {
			inCode = !inCode;
			current += ch;
			continue;
		}
		if (ch === "|" && !inCode) {
			cells.push(current.trim());
			current = "";
			continue;
		}
		current += ch;
	}

	cells.push(current.trim());
	return cells;
}

function isTableSeparatorCells(cells: readonly string[]): boolean {
	return (
		cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()))
	);
}

function isTableStart(lines: readonly string[], index: number): boolean {
	const header = (lines[index] ?? "").trim();
	const separator = (lines[index + 1] ?? "").trim();
	if (
		!header.includes("|") ||
		!separator.includes("|") ||
		header === "|" ||
		separator === "|"
	) {
		return false;
	}
	const headerCells = parseTableCells(header);
	const sepCells = parseTableCells(separator);
	return (
		headerCells.length > 0 &&
		headerCells.length === sepCells.length &&
		isTableSeparatorCells(sepCells)
	);
}

interface ParsedBlock {
	html: string;
	nextIndex: number;
}

function parseCodeBlock(
	lines: readonly string[],
	startIndex: number,
): ParsedBlock {
	const lang = (lines[startIndex] ?? "").trim().slice(3).trim();
	const codeLines: string[] = [];
	let index = startIndex + 1;
	while (
		index < lines.length &&
		!(lines[index] ?? "").trim().startsWith("```")
	) {
		codeLines.push(lines[index] ?? "");
		index++;
	}
	if (index < lines.length) {
		index++;
	}
	const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : "";
	return {
		html: `<pre class="md-pre"${langAttr}><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
		nextIndex: index,
	};
}

function parseTable(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): ParsedBlock {
	const headerCells = parseTableCells(lines[startIndex] ?? "");
	const sepCells = parseTableCells(lines[startIndex + 1] ?? "");
	const alignments = sepCells.map((cell) => {
		if (cell.startsWith(":") && cell.endsWith(":")) return "center";
		if (cell.endsWith(":")) return "right";
		return "left";
	});
	let index = startIndex + 2;

	const bodyRows: string[][] = [];
	while (index < lines.length) {
		const rowLine = (lines[index] ?? "").trim();
		if (rowLine === "" || !rowLine.includes("|") || rowLine === "|") {
			break;
		}
		bodyRows.push(parseTableCells(rowLine));
		index++;
	}

	const theadHtml = headerCells
		.map((cell, colIndex) => {
			const align = alignments[colIndex] ?? "left";
			return `<th style="text-align:${align}">${renderInline(cell, docLang)}</th>`;
		})
		.join("");

	const tbodyHtml = bodyRows
		.map((row) => {
			const cellsHtml = headerCells
				.map((_header, colIndex) => {
					const align = alignments[colIndex] ?? "left";
					return `<td style="text-align:${align}">${renderInline(row[colIndex] ?? "", docLang)}</td>`;
				})
				.join("");
			return `<tr>${cellsHtml}</tr>`;
		})
		.join("\n");

	return {
		html: `<div class="md-table-wrap"><table class="md-table"><thead><tr>${theadHtml}</tr></thead><tbody>${tbodyHtml}</tbody></table></div>`,
		nextIndex: index,
	};
}

function parseBlockquote(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): ParsedBlock {
	const quoteLines: string[] = [];
	let index = startIndex;
	while (index < lines.length && (lines[index] ?? "").trim().startsWith(">")) {
		quoteLines.push((lines[index] ?? "").trim().replace(/^>\s?/, ""));
		index++;
	}
	const firstLine = quoteLines[0] ?? "";
	const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]$/i);
	if (alertMatch?.[1]) {
		const label = alertMatch[1].toUpperCase();
		const body = quoteLines
			.slice(1)
			.map((line) => renderInline(line, docLang))
			.join("<br />");
		return {
			html: `<aside class="md-callout"><span class="md-callout-label">${escapeHtml(label)}</span><p>${body}</p></aside>`,
			nextIndex: index,
		};
	}
	const body = quoteLines
		.map((line) => renderInline(line, docLang))
		.join("<br />");
	return {
		html: `<blockquote><p>${body}</p></blockquote>`,
		nextIndex: index,
	};
}

function renderListItemText(content: string, docLang?: SupportedLang): string {
	const checkboxMatch = content.match(/^\[( |x|X)\]\s*(.*)$/);
	if (checkboxMatch) {
		const mark = checkboxMatch[1]?.toLowerCase() === "x" ? "✓" : "☐";
		return `<span class="md-check" aria-hidden="true">${mark}</span> ${renderInline(checkboxMatch[2] ?? "", docLang)}`;
	}
	return renderInline(content, docLang);
}

function parseUnorderedList(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): ParsedBlock {
	const listHtml: string[] = ["<ul>"];
	let index = startIndex;
	while (index < lines.length && /^\s*[-*]\s+/.test(lines[index] ?? "")) {
		const currentLine = lines[index] ?? "";
		const indent = currentLine.match(/^(\s*)/)?.[1]?.length ?? 0;
		const content = currentLine.replace(/^\s*[-*]\s+/, "");
		const classAttr = indent >= 2 ? ' class="md-li-nested"' : "";
		listHtml.push(
			`<li${classAttr}>${renderListItemText(content, docLang)}</li>`,
		);
		index++;
	}
	listHtml.push("</ul>");
	return { html: listHtml.join("\n"), nextIndex: index };
}

function parseOrderedList(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): ParsedBlock {
	const firstNumMatch = (lines[startIndex] ?? "").match(/^\s*(\d+)\.\s+/);
	const startNum = firstNumMatch?.[1] ? Number(firstNumMatch[1]) : 1;
	const openTag = startNum !== 1 ? `<ol start="${startNum}">` : "<ol>";
	const listHtml: string[] = [openTag];
	let index = startIndex;

	while (index < lines.length) {
		const currentLine = lines[index] ?? "";
		if (!/^\s*\d+\.\s+/.test(currentLine)) {
			break;
		}
		const content = currentLine.replace(/^\s*\d+\.\s+/, "");
		index++;

		// Attach indented sub-bullets directly inside the parent <li> so <ol> numbering stays continuous
		const subBullets: string[] = [];
		while (index < lines.length && /^\s+[-*]\s+/.test(lines[index] ?? "")) {
			const subContent = (lines[index] ?? "").replace(/^\s+[-*]\s+/, "");
			subBullets.push(`<li>${renderListItemText(subContent, docLang)}</li>`);
			index++;
		}

		const nestedHtml =
			subBullets.length > 0 ? `\n<ul>\n${subBullets.join("\n")}\n</ul>` : "";
		listHtml.push(
			`<li>${renderListItemText(content, docLang)}${nestedHtml}</li>`,
		);
	}

	listHtml.push("</ol>");
	return { html: listHtml.join("\n"), nextIndex: index };
}

function isBlockBoundary(lines: readonly string[], index: number): boolean {
	const current = lines[index] ?? "";
	const trimmed = current.trim();
	return (
		trimmed === "" ||
		HEADING_START_RE.test(trimmed) ||
		trimmed.startsWith("```") ||
		trimmed.startsWith(">") ||
		isTableStart(lines, index) ||
		/^---+$/.test(trimmed) ||
		/^\*\*\*+$/.test(trimmed) ||
		/^\s*[-*]\s+/.test(current) ||
		/^\s*\d+\.\s+/.test(current)
	);
}

function parseParagraph(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): ParsedBlock {
	const paragraphLines: string[] = [];
	let index = startIndex;
	while (index < lines.length && !isBlockBoundary(lines, index)) {
		paragraphLines.push((lines[index] ?? "").trim());
		index++;
	}
	// Progress guard: if no block matcher consumed the line, render it as a plain paragraph line
	if (paragraphLines.length === 0) {
		paragraphLines.push((lines[index] ?? "").trim());
		index++;
	}
	return {
		html: `<p>${paragraphLines.map((line) => renderInline(line, docLang)).join("<br />")}</p>`,
		nextIndex: index,
	};
}

/**
 * Lightweight, XSS-safe Markdown-to-HTML renderer for repository guidelines, playbooks, and setup notes.
 */
export function renderMarkdown(
	markdown: string,
	options?: { docLang?: SupportedLang },
): string {
	const lines = markdown.replace(/\r\n/g, "\n").split("\n");
	const htmlParts: string[] = [];
	const docLang = options?.docLang;
	let index = 0;

	while (index < lines.length) {
		const line = lines[index] ?? "";
		const trimmed = line.trim();

		if (trimmed === "") {
			index++;
			continue;
		}
		if (trimmed.startsWith("```")) {
			const block = parseCodeBlock(lines, index);
			htmlParts.push(block.html);
			index = block.nextIndex;
			continue;
		}
		if (isTableStart(lines, index)) {
			const table = parseTable(lines, index, docLang);
			htmlParts.push(table.html);
			index = table.nextIndex;
			continue;
		}
		if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
			htmlParts.push("<hr />");
			index++;
			continue;
		}
		const headingMatch = trimmed.match(HEADING_RE);
		if (headingMatch?.[1] && headingMatch[2]) {
			const level = headingMatch[1].length;
			const rawHeading = headingMatch[2].trim();
			const id = slugifyHeading(rawHeading);
			const idAttr = id ? ` id="${escapeHtml(id)}"` : "";
			htmlParts.push(
				`<h${level}${idAttr}>${renderInline(rawHeading, docLang)}</h${level}>`,
			);
			index++;
			continue;
		}
		if (trimmed.startsWith(">")) {
			const quote = parseBlockquote(lines, index, docLang);
			htmlParts.push(quote.html);
			index = quote.nextIndex;
			continue;
		}
		if (/^\s*[-*]\s+/.test(line)) {
			const list = parseUnorderedList(lines, index, docLang);
			htmlParts.push(list.html);
			index = list.nextIndex;
			continue;
		}
		if (/^\s*\d+\.\s+/.test(line)) {
			const list = parseOrderedList(lines, index, docLang);
			htmlParts.push(list.html);
			index = list.nextIndex;
			continue;
		}

		const paragraph = parseParagraph(lines, index, docLang);
		htmlParts.push(paragraph.html);
		index = paragraph.nextIndex;
	}

	return htmlParts.join("\n");
}
