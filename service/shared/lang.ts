export const SUPPORTED_LANGS = ["ja", "en"] as const;

export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export type LocalizedText = Record<SupportedLang, string>;

export const DEFAULT_LANG: SupportedLang = "ja";

export function isSupportedLang(
	value: string | undefined,
): value is SupportedLang {
	return value === "ja" || value === "en";
}

export function resolveLang(value?: string): SupportedLang {
	return value === "en" ? "en" : DEFAULT_LANG;
}
