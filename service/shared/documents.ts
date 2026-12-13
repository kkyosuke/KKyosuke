import {
	type GuidelineTopic,
	PLAYBOOK_TOPICS,
	type PlaybookTopic,
	type SetupTopic,
} from "./catalog";
import generatedJikuDocs from "./generated/jiku-docs.json";
import type { SupportedLang } from "./lang";

export const DOC_OUTPUT_FORMATS = ["markdown", "json", "jiku"] as const;
export type DocOutputFormat = (typeof DOC_OUTPUT_FORMATS)[number];
export const DEFAULT_DOC_OUTPUT_FORMAT: DocOutputFormat = "markdown";

interface GeneratedJikuDoc {
	specKey: string;
	title: string;
	description: string;
	sourcePath: string;
	markdown: string;
	jiku: string;
	json: Record<string, unknown>;
}

interface GeneratedJikuDocsPayload {
	guidelines: Record<SupportedLang, Record<GuidelineTopic, GeneratedJikuDoc>>;
	setup: Record<SetupTopic, GeneratedJikuDoc>;
}

const GENERATED_DOCS = generatedJikuDocs as unknown as GeneratedJikuDocsPayload;

function formatGeneratedDoc(
	doc: GeneratedJikuDoc,
	format: DocOutputFormat,
): string {
	if (format === "jiku") {
		return doc.jiku;
	}
	if (format === "json") {
		return JSON.stringify(doc.json, null, 2);
	}
	return doc.markdown;
}

export function getGuidelineContent(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
	format: DocOutputFormat = DEFAULT_DOC_OUTPUT_FORMAT,
): string {
	return formatGeneratedDoc(GENERATED_DOCS.guidelines[lang][topic], format);
}

export function getPlaybookContent(
	section: PlaybookTopic | "all" = "all",
	lang: SupportedLang = "ja",
	format: DocOutputFormat = DEFAULT_DOC_OUTPUT_FORMAT,
): string {
	if (section !== "all") {
		return getGuidelineContent(section, lang, format);
	}
	if (format === "json") {
		const specs = PLAYBOOK_TOPICS.map(
			(topic) => GENERATED_DOCS.guidelines[lang][topic].json,
		);
		return JSON.stringify(specs, null, 2);
	}
	const separator = format === "jiku" ? "\n\n" : "\n\n---\n\n";
	return PLAYBOOK_TOPICS.map((topic) =>
		getGuidelineContent(topic, lang, format),
	).join(separator);
}

export function getSetupGuideContent(
	topic: SetupTopic,
	format: DocOutputFormat = DEFAULT_DOC_OUTPUT_FORMAT,
): string {
	return formatGeneratedDoc(GENERATED_DOCS.setup[topic], format);
}
