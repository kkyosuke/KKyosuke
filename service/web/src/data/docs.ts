import {
	findGuidelineMetadata,
	findSetupMetadata,
	GUIDELINE_CATALOG,
	type GuidelineMetadata,
	type GuidelineTopic,
	getGuidelinesByCategory,
	SETUP_CATALOG,
	type SetupGuideMetadata,
	type SetupTopic,
} from "../../../shared/catalog";
import type { SupportedLang } from "../../../shared/lang";
import generatedJikuDocs from "../generated/jiku-docs.json";

export type { GuidelineMetadata, SetupGuideMetadata };
export { GUIDELINE_CATALOG, getGuidelinesByCategory, SETUP_CATALOG };

interface GeneratedWebDoc {
	specKey: string;
	title: string;
	description: string;
	sourcePath: string;
	html: string;
}

interface GeneratedWebPayload {
	guidelines: Record<SupportedLang, Record<GuidelineTopic, GeneratedWebDoc>>;
	setup: Record<SetupTopic, GeneratedWebDoc>;
}

const JIKU_DOCS = generatedJikuDocs as unknown as GeneratedWebPayload;

export function findGuidelineDoc(topic: string): GuidelineMetadata | undefined {
	return findGuidelineMetadata(topic);
}

export function findSetupDoc(topic: string): SetupGuideMetadata | undefined {
	return findSetupMetadata(topic);
}

export function loadGuidelineHtml(
	guideline: GuidelineMetadata,
	lang: SupportedLang,
): string {
	return JIKU_DOCS.guidelines[lang][guideline.topic].html;
}

export function loadSetupHtml(setupGuide: SetupGuideMetadata): string {
	return JIKU_DOCS.setup[setupGuide.topic].html;
}
