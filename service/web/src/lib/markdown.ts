import { GUIDELINE_CATEGORIES, GUIDELINE_SLUGS } from "../data/docs";
import type { SupportedLang } from "../data/profile";

const HEADING_RE = /^(#{1,6})\s+(.+)$/;
const HEADING_START_RE = /^#{1,6}\s+/;
const RELATIVE_DOC_LINK_RE = new RegExp(
	`^(?:\\./|\\.\\./(?:${GUIDELINE_CATEGORIES.join("|")})/)` +
		`(${GUIDELINE_SLUGS.join("|")})\\.md(?:#([^\\s#]+))?$`,
);

export function escapeHtml(input: string): string {
	return input
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function slugifyHeading(text: string): string {
	return text
		.trim()
		.toLowerCase()
		.replace(/[`*_~()（）【】[\]]/g, "")
		.replace(/[^\p{L}\p{N}\s-]/gu, "")
		.replace(/\s+/g, "-");
}

function sanitizeHref(rawHref: string, docLang?: SupportedLang): string {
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
	// Bold **text**
	result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
	// Italic *text*
	result = result.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
	return result;
}

const SENTINEL = "\uE000";

function renderInline(text: string, docLang?: SupportedLang): string {
	// Strip Private Use Area sentinel so placeholder tokens can never collide with user content
	const sanitized = text.replaceAll(SENTINEL, "");
	const codeTokens: string[] = [];
	const linkTokens: string[] = [];

	// 1. Stash inline code spans first so bold/link parsing can cross `code` safely
	const withCodeTokens = sanitized.replace(
		/`([^`]+)`/g,
		(_match, code: string) => {
			const token = `${SENTINEL}CODE_${codeTokens.length}${SENTINEL}`;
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
			const targetAttrs = isExternal
				? ' target="_blank" rel="noopener noreferrer"'
				: "";
			const renderedLabel = applyEmphasis(escapeHtml(rawLabel));
			const token = `${SENTINEL}LINK_${linkTokens.length}${SENTINEL}`;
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
function parseTableCells(line: string): string[] {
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

function renderCodeBlock(
	lines: readonly string[],
	startIndex: number,
): { html: string; nextIndex: number } {
	const lang = (lines[startIndex] ?? "").trim().slice(3).trim();
	const codeLines: string[] = [];
	let i = startIndex + 1;
	while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
		codeLines.push(lines[i] ?? "");
		i++;
	}
	if (i < lines.length) {
		i++; // skip closing fence
	}
	const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : "";
	return {
		html: `<pre class="md-pre"${langAttr}><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
		nextIndex: i,
	};
}

function renderTable(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): { html: string; nextIndex: number } {
	const headerCells = parseTableCells(lines[startIndex] ?? "");
	const sepCells = parseTableCells(lines[startIndex + 1] ?? "");
	const alignments = sepCells.map((cell) => {
		if (cell.startsWith(":") && cell.endsWith(":")) return "center";
		if (cell.endsWith(":")) return "right";
		return "left";
	});
	let i = startIndex + 2;

	const bodyRows: string[][] = [];
	while (i < lines.length) {
		const rowLine = (lines[i] ?? "").trim();
		if (rowLine === "" || !rowLine.includes("|") || rowLine === "|") {
			break;
		}
		bodyRows.push(parseTableCells(rowLine));
		i++;
	}

	const theadHtml = headerCells
		.map((cell, idx) => {
			const align = alignments[idx] ?? "left";
			return `<th style="text-align:${align}">${renderInline(cell, docLang)}</th>`;
		})
		.join("");

	const tbodyHtml = bodyRows
		.map((row) => {
			const cellsHtml = headerCells
				.map((_header, idx) => {
					const align = alignments[idx] ?? "left";
					return `<td style="text-align:${align}">${renderInline(row[idx] ?? "", docLang)}</td>`;
				})
				.join("");
			return `<tr>${cellsHtml}</tr>`;
		})
		.join("\n");

	return {
		html: `<div class="md-table-wrap"><table class="md-table"><thead><tr>${theadHtml}</tr></thead><tbody>${tbodyHtml}</tbody></table></div>`,
		nextIndex: i,
	};
}

function renderBlockquote(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): { html: string; nextIndex: number } {
	const quoteLines: string[] = [];
	let i = startIndex;
	while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
		quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
		i++;
	}
	const firstLine = quoteLines[0] ?? "";
	const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]$/i);
	if (alertMatch?.[1]) {
		const label = alertMatch[1].toUpperCase();
		const body = quoteLines
			.slice(1)
			.map((l) => renderInline(l, docLang))
			.join("<br />");
		return {
			html: `<aside class="md-callout"><span class="md-callout-label">${escapeHtml(label)}</span><p>${body}</p></aside>`,
			nextIndex: i,
		};
	}
	const body = quoteLines.map((l) => renderInline(l, docLang)).join("<br />");
	return {
		html: `<blockquote><p>${body}</p></blockquote>`,
		nextIndex: i,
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

function renderUnorderedList(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): { html: string; nextIndex: number } {
	const listHtml: string[] = ["<ul>"];
	let i = startIndex;
	while (i < lines.length && /^\s*[-*]\s+/.test(lines[i] ?? "")) {
		const currentLine = lines[i] ?? "";
		const indent = currentLine.match(/^(\s*)/)?.[1]?.length ?? 0;
		const content = currentLine.replace(/^\s*[-*]\s+/, "");
		const cls = indent >= 2 ? ' class="md-li-nested"' : "";
		listHtml.push(`<li${cls}>${renderListItemText(content, docLang)}</li>`);
		i++;
	}
	listHtml.push("</ul>");
	return { html: listHtml.join("\n"), nextIndex: i };
}

function renderOrderedList(
	lines: readonly string[],
	startIndex: number,
	docLang?: SupportedLang,
): { html: string; nextIndex: number } {
	const firstNumMatch = (lines[startIndex] ?? "").match(/^\s*(\d+)\.\s+/);
	const startNum = firstNumMatch?.[1] ? Number(firstNumMatch[1]) : 1;
	const openTag = startNum !== 1 ? `<ol start="${startNum}">` : "<ol>";
	const listHtml: string[] = [openTag];
	let i = startIndex;

	while (i < lines.length) {
		const currentLine = lines[i] ?? "";
		if (!/^\s*\d+\.\s+/.test(currentLine)) {
			break;
		}
		const content = currentLine.replace(/^\s*\d+\.\s+/, "");
		i++;

		// Attach indented sub-bullets directly inside the parent <li> so <ol> numbering stays continuous
		const subBullets: string[] = [];
		while (i < lines.length && /^\s+[-*]\s+/.test(lines[i] ?? "")) {
			const subContent = (lines[i] ?? "").replace(/^\s+[-*]\s+/, "");
			subBullets.push(`<li>${renderListItemText(subContent, docLang)}</li>`);
			i++;
		}

		const nestedHtml =
			subBullets.length > 0 ? `\n<ul>\n${subBullets.join("\n")}\n</ul>` : "";
		listHtml.push(
			`<li>${renderListItemText(content, docLang)}${nestedHtml}</li>`,
		);
	}

	listHtml.push("</ol>");
	return { html: listHtml.join("\n"), nextIndex: i };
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
	let i = 0;

	while (i < lines.length) {
		const line = lines[i] ?? "";
		const trimmed = line.trim();

		if (trimmed === "") {
			i++;
			continue;
		}

		if (trimmed.startsWith("```")) {
			const block = renderCodeBlock(lines, i);
			htmlParts.push(block.html);
			i = block.nextIndex;
			continue;
		}

		if (isTableStart(lines, i)) {
			const table = renderTable(lines, i, docLang);
			htmlParts.push(table.html);
			i = table.nextIndex;
			continue;
		}

		if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
			htmlParts.push("<hr />");
			i++;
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
			i++;
			continue;
		}

		if (trimmed.startsWith(">")) {
			const quote = renderBlockquote(lines, i, docLang);
			htmlParts.push(quote.html);
			i = quote.nextIndex;
			continue;
		}

		if (/^\s*[-*]\s+/.test(line)) {
			const list = renderUnorderedList(lines, i, docLang);
			htmlParts.push(list.html);
			i = list.nextIndex;
			continue;
		}

		if (/^\s*\d+\.\s+/.test(line)) {
			const list = renderOrderedList(lines, i, docLang);
			htmlParts.push(list.html);
			i = list.nextIndex;
			continue;
		}

		const paraLines: string[] = [];
		while (i < lines.length) {
			const current = lines[i] ?? "";
			const curTrim = current.trim();
			if (
				curTrim === "" ||
				HEADING_START_RE.test(curTrim) ||
				curTrim.startsWith("```") ||
				curTrim.startsWith(">") ||
				isTableStart(lines, i) ||
				/^---+$/.test(curTrim) ||
				/^\*\*\*+$/.test(curTrim) ||
				/^\s*[-*]\s+/.test(current) ||
				/^\s*\d+\.\s+/.test(current)
			) {
				break;
			}
			paraLines.push(curTrim);
			i++;
		}
		// Progress guard: if no block matcher consumed the line, render it as a plain paragraph line
		if (paraLines.length === 0) {
			paraLines.push(trimmed);
			i++;
		}
		htmlParts.push(
			`<p>${paraLines.map((l) => renderInline(l, docLang)).join("<br />")}</p>`,
		);
	}

	return htmlParts.join("\n");
}
