import type { SupportedLang } from "../data/profile";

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

	// Rewrite relative doc links (e.g. `./commit.md`, `../code/commit.md`, `./documentation.md`) to in-site routes
	if (docLang) {
		const docMatch = href.match(
			/^(?:\.\/|\.\.\/(?:code|rules)\/)(commit|issue|pull-request|review|implementation|documentation)\.md$/,
		);
		if (docMatch?.[1]) {
			return `/docs/${docLang}/${docMatch[1]}`;
		}
	}

	if (
		href.startsWith("https://") ||
		href.startsWith("http://") ||
		href.startsWith("/") ||
		href.startsWith("#")
	) {
		return href;
	}

	return "#";
}

function renderInlineSegment(text: string, docLang?: SupportedLang): string {
	let escaped = escapeHtml(text);

	// Links [label](url)
	escaped = escaped.replace(
		/\[([^\]]+)\]\(([^)]+)\)/g,
		(_match, label: string, url: string) => {
			const safeUrl = sanitizeHref(url, docLang);
			const isExternal =
				safeUrl.startsWith("https://") || safeUrl.startsWith("http://");
			const targetAttrs = isExternal
				? ' target="_blank" rel="noopener noreferrer"'
				: "";
			return `<a href="${escapeHtml(safeUrl)}"${targetAttrs}>${label}</a>`;
		},
	);

	// Bold **text**
	escaped = escaped.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
	// Italic *text*
	escaped = escaped.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");

	return escaped;
}

function renderInline(text: string, docLang?: SupportedLang): string {
	const parts = text.split(/(`[^`]+`)/g);
	return parts
		.map((part) => {
			if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
				return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
			}
			return renderInlineSegment(part, docLang);
		})
		.join("");
}

/**
 * Lightweight, XSS-safe Markdown-to-HTML renderer for repository guidelines and setup notes.
 */
export function renderMarkdown(
	markdown: string,
	options?: { docLang?: SupportedLang },
): string {
	const lines = markdown.replace(/\r\n/g, "\n").split("\n");
	const htmlParts: string[] = [];
	let i = 0;

	while (i < lines.length) {
		const line = lines[i] ?? "";
		const trimmed = line.trim();

		if (trimmed === "") {
			i++;
			continue;
		}

		// Fenced code blocks
		if (trimmed.startsWith("```")) {
			const lang = trimmed.slice(3).trim();
			const codeLines: string[] = [];
			i++;
			while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
				codeLines.push(lines[i] ?? "");
				i++;
			}
			i++; // skip closing fence
			const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : "";
			htmlParts.push(
				`<pre class="md-pre"${langAttr}><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
			);
			continue;
		}

		// Horizontal rule
		if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
			htmlParts.push("<hr />");
			i++;
			continue;
		}

		// Headings (# .. ####)
		const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
		if (headingMatch?.[1] && headingMatch[2]) {
			const level = headingMatch[1].length;
			const rawHeading = headingMatch[2].trim();
			const id = slugifyHeading(rawHeading);
			const idAttr = id ? ` id="${escapeHtml(id)}"` : "";
			htmlParts.push(
				`<h${level}${idAttr}>${renderInline(rawHeading, options?.docLang)}</h${level}>`,
			);
			i++;
			continue;
		}

		// Blockquote (including GitHub-style `> [!NOTE]`)
		if (trimmed.startsWith(">")) {
			const quoteLines: string[] = [];
			while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
				quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
				i++;
			}
			const firstLine = quoteLines[0] ?? "";
			const alertMatch = firstLine.match(
				/^\[!(NOTE|TIP|IMPORTANT|WARNING)\]$/i,
			);
			if (alertMatch?.[1]) {
				const label = alertMatch[1].toUpperCase();
				const body = quoteLines
					.slice(1)
					.map((l) => renderInline(l, options?.docLang))
					.join("<br />");
				htmlParts.push(
					`<aside class="md-callout"><span class="md-callout-label">${escapeHtml(label)}</span><p>${body}</p></aside>`,
				);
			} else {
				const body = quoteLines
					.map((l) => renderInline(l, options?.docLang))
					.join("<br />");
				htmlParts.push(`<blockquote><p>${body}</p></blockquote>`);
			}
			continue;
		}

		// Unordered / nested list (supports `- ` and `* `, plus task checkboxes)
		if (/^\s*[-*]\s+/.test(line)) {
			const listHtml: string[] = ["<ul>"];
			while (i < lines.length && /^\s*[-*]\s+/.test(lines[i] ?? "")) {
				const currentLine = lines[i] ?? "";
				const indent = currentLine.match(/^(\s*)/)?.[1]?.length ?? 0;
				const content = currentLine.replace(/^\s*[-*]\s+/, "");

				const checkboxMatch = content.match(/^\[( |x|X)\]\s*(.*)$/);
				const renderedContent = checkboxMatch
					? `<span class="md-check" aria-hidden="true">${checkboxMatch[1]?.toLowerCase() === "x" ? "✓" : "☐"}</span> ${renderInline(checkboxMatch[2] ?? "", options?.docLang)}`
					: renderInline(content, options?.docLang);

				const cls = indent >= 2 ? ' class="md-li-nested"' : "";
				listHtml.push(`<li${cls}>${renderedContent}</li>`);
				i++;
			}
			listHtml.push("</ul>");
			htmlParts.push(listHtml.join("\n"));
			continue;
		}

		// Ordered list
		if (/^\s*\d+\.\s+/.test(line)) {
			const listHtml: string[] = ["<ol>"];
			while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? "")) {
				const content = (lines[i] ?? "").replace(/^\s*\d+\.\s+/, "");
				listHtml.push(`<li>${renderInline(content, options?.docLang)}</li>`);
				i++;
			}
			listHtml.push("</ol>");
			htmlParts.push(listHtml.join("\n"));
			continue;
		}

		// Paragraph
		const paraLines: string[] = [];
		while (i < lines.length) {
			const current = lines[i] ?? "";
			const curTrim = current.trim();
			if (
				curTrim === "" ||
				curTrim.startsWith("#") ||
				curTrim.startsWith("```") ||
				curTrim.startsWith(">") ||
				/^---+$/.test(curTrim) ||
				/^\s*[-*]\s+/.test(current) ||
				/^\s*\d+\.\s+/.test(current)
			) {
				break;
			}
			paraLines.push(curTrim);
			i++;
		}
		htmlParts.push(
			`<p>${paraLines.map((l) => renderInline(l, options?.docLang)).join("<br />")}</p>`,
		);
	}

	return htmlParts.join("\n");
}
