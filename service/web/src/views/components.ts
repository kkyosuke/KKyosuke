import type { GuidelineMetadata } from "../../../shared/catalog";
import type { LocalizedText, SupportedLang } from "../../../shared/lang";
import type { ContactChannel } from "../data/profile";
import { escapeHtml, renderExternalAttrs } from "../lib/html";

export function renderBilingual(text: LocalizedText, tag = "span"): string {
	return `<${tag} data-i18n="ja">${escapeHtml(text.ja)}</${tag}><${tag} data-i18n="en">${escapeHtml(text.en)}</${tag}>`;
}

export function renderBilingualLines(lines: {
	ja: readonly string[];
	en: readonly string[];
}): string {
	const jaHtml = lines.ja.map((line) => escapeHtml(line)).join("<br />");
	const enHtml = lines.en.map((line) => escapeHtml(line)).join("<br />");
	return `<span data-i18n="ja">${jaHtml}</span><span data-i18n="en">${enHtml}</span>`;
}

export function renderTagRow(
	tags: readonly string[],
	extraClassName?: string,
): string {
	const className = extraClassName ? `tag-row ${extraClassName}` : "tag-row";
	const itemsHtml = tags
		.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
		.join("");
	return `<div class="${className}">${itemsHtml}</div>`;
}

export interface PrincipleCardItem {
	code: string;
	label: string;
	title: LocalizedText;
	description: LocalizedText;
}

export function renderPrincipleCard(item: PrincipleCardItem): string {
	return `
		<article class="stance-card">
			<div class="stance-code">${escapeHtml(item.code)} / ${escapeHtml(item.label)}</div>
			<h3 class="stance-title">${renderBilingual(item.title)}</h3>
			<p class="stance-desc">${renderBilingual(item.description)}</p>
		</article>`;
}

export function renderContactCards(
	channels: readonly ContactChannel[],
): string {
	return channels
		.map((channel) => {
			const extAttrs = renderExternalAttrs(channel.external);
			const actionControl = channel.copyable
				? `<button type="button" class="copy-btn" data-copy-text="${escapeHtml(channel.value)}">copy</button>`
				: `<a href="${escapeHtml(channel.href)}" class="service-link"${extAttrs}>open ↗</a>`;

			return `
				<div class="contact-card">
					<div class="contact-card-head">
						<span class="meta-label">${renderBilingual(channel.label)}</span>
						${actionControl}
					</div>
					<a href="${escapeHtml(channel.href)}" class="contact-value yank-target"${extAttrs}>${escapeHtml(channel.value)}</a>
					<p class="contact-note">${renderBilingual(channel.note)}</p>
				</div>`;
		})
		.join("\n");
}

export function renderGuidelineCards(
	guidelines: readonly GuidelineMetadata[],
	lang: SupportedLang,
	headingTag: "h2" | "h3",
): string {
	return guidelines
		.map((guideline) => {
			const featuredSuffix =
				guideline.category === "playbook" ? " doc-card-featured" : "";
			const groupKey = guideline.category === "playbook" ? "playbook" : "rules";
			return `
			<a class="doc-card${featuredSuffix}" href="/docs/${lang}/${escapeHtml(guideline.topic)}" data-doc-slug="${escapeHtml(guideline.topic)}" data-doc-category="${groupKey}">
				<span class="doc-card-path">
					<span data-i18n="ja">${escapeHtml(guideline.sourcePath.ja)}</span>
					<span data-i18n="en">${escapeHtml(guideline.sourcePath.en)}</span>
				</span>
				<${headingTag} class="doc-card-title">${renderBilingual(guideline.title)}</${headingTag}>
				<p class="doc-card-desc">${renderBilingual(guideline.description)}</p>
				<span class="doc-card-cta">:open →</span>
			</a>`;
		})
		.join("\n");
}
