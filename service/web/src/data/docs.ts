import {
	findGuidelineMetadata,
	findSetupMetadata,
	GUIDELINE_CATALOG,
	type GuidelineMetadata,
	getGuidelinesByCategory,
	SETUP_CATALOG,
	type SetupGuideMetadata,
} from "../../../shared/catalog";
import {
	getGuidelineContent,
	getSetupGuideContent,
} from "../../../shared/documents";
import type { SupportedLang } from "../../../shared/lang";

export type { GuidelineMetadata, SetupGuideMetadata };
export { GUIDELINE_CATALOG, getGuidelinesByCategory, SETUP_CATALOG };

export function findGuidelineDoc(topic: string): GuidelineMetadata | undefined {
	return findGuidelineMetadata(topic);
}

export function findSetupDoc(topic: string): SetupGuideMetadata | undefined {
	return findSetupMetadata(topic);
}

export function loadGuidelineMarkdown(
	guideline: GuidelineMetadata,
	lang: SupportedLang,
): string {
	return getGuidelineContent(guideline.topic, lang);
}

export function loadSetupMarkdown(setupGuide: SetupGuideMetadata): string {
	return getSetupGuideContent(setupGuide.topic);
}
