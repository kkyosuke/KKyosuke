import {
	GUIDELINE_CATALOG,
	type GuidelineCategory,
	type GuidelineTopic,
	SETUP_CATALOG,
	type SetupTopic,
} from "../../../service/shared/catalog";
import {
	SUPPORTED_LANGS,
	type SupportedLang,
} from "../../../service/shared/lang";

export type { GuidelineCategory, GuidelineTopic, SetupTopic, SupportedLang };

export type DocManifestEntry =
	| {
			kind: "guideline";
			specKey: string;
			topic: GuidelineTopic;
			category: GuidelineCategory;
			lang: SupportedLang;
			sourcePath: string;
			webPath: string;
	  }
	| {
			kind: "setup";
			specKey: string;
			topic: SetupTopic;
			category: "setup";
			sourcePath: string;
			webPath: string;
	  };

export const DOC_MANIFEST: readonly DocManifestEntry[] = [
	...GUIDELINE_CATALOG.flatMap((guideline) =>
		SUPPORTED_LANGS.map(
			(lang): DocManifestEntry => ({
				kind: "guideline",
				specKey: guideline.specKey[lang],
				topic: guideline.topic,
				category: guideline.category,
				lang,
				sourcePath: guideline.sourcePath[lang],
				webPath: `/docs/${lang}/${guideline.topic}`,
			}),
		),
	),
	...SETUP_CATALOG.map(
		(setupGuide): DocManifestEntry => ({
			kind: "setup",
			specKey: setupGuide.specKey,
			topic: setupGuide.topic,
			category: "setup",
			sourcePath: setupGuide.sourcePath,
			webPath: `/docs/setup/${setupGuide.topic}`,
		}),
	),
] as const;

export const JIKU_SCAN_DIRS = ["docs", "setup", "installation"] as const;
