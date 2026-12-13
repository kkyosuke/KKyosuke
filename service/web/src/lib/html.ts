export const EXTERNAL_LINK_ATTRS = ' target="_blank" rel="noopener noreferrer"';

export function escapeHtml(input: string): string {
	return input
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function renderExternalAttrs(isExternal?: boolean): string {
	return isExternal ? EXTERNAL_LINK_ATTRS : "";
}
