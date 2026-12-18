import type { LocalizedText } from "../../../shared/lang";

// Public contact categories. The product names match the portfolio, but
// allowing a new inquiry category is explicit at this boundary.
const PRODUCT_CONTACT_SERVICES = [
	{ id: "adet-x", name: "ADeT X" },
	{ id: "tenpla", name: "Tenpla" },
	{ id: "ai-pal", name: "AI Pal" },
	{ id: "usagi", name: "usagi" },
	{ id: "tora", name: "tora" },
	{ id: "gutara-arcade", name: "gutara arcade" },
] as const;

export type ContactService =
	| "general"
	| "taka"
	| (typeof PRODUCT_CONTACT_SERVICES)[number]["id"];

export const CONTACT_SERVICES: readonly {
	id: ContactService;
	label: LocalizedText;
}[] = [
	{ id: "general", label: { ja: "一般・その他", en: "General / other" } },
	{ id: "taka", label: { ja: "TAKA（鷹）", en: "TAKA" } },
	...PRODUCT_CONTACT_SERVICES.map(({ id, name }) => ({
		id,
		label: { ja: name, en: name },
	})),
];

export function findContactService(value: unknown) {
	return typeof value === "string"
		? CONTACT_SERVICES.find((service) => service.id === value)
		: undefined;
}
