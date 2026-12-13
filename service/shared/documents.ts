import enCommitDoc from "../../docs/en/code/commit.md" with { type: "text" };
import enIssueDoc from "../../docs/en/code/issue.md" with { type: "text" };
import enPullRequestDoc from "../../docs/en/code/pull-request.md" with {
	type: "text",
};
import enReviewDoc from "../../docs/en/code/review.md" with { type: "text" };
import enCiCdDoc from "../../docs/en/playbook/ci-cd-and-security.md" with {
	type: "text",
};
import enDirectoryStructureDoc from "../../docs/en/playbook/directory-structure.md" with {
	type: "text",
};
import enQualityTestingDoc from "../../docs/en/playbook/quality-and-testing.md" with {
	type: "text",
};
import enWorkflowDoc from "../../docs/en/playbook/workflow.md" with {
	type: "text",
};
import enDocumentationDoc from "../../docs/en/rules/documentation.md" with {
	type: "text",
};
import enImplementationDoc from "../../docs/en/rules/implementation.md" with {
	type: "text",
};
import jaCommitDoc from "../../docs/ja/code/commit.md" with { type: "text" };
import jaIssueDoc from "../../docs/ja/code/issue.md" with { type: "text" };
import jaPullRequestDoc from "../../docs/ja/code/pull-request.md" with {
	type: "text",
};
import jaReviewDoc from "../../docs/ja/code/review.md" with { type: "text" };
import jaCiCdDoc from "../../docs/ja/playbook/ci-cd-and-security.md" with {
	type: "text",
};
import jaDirectoryStructureDoc from "../../docs/ja/playbook/directory-structure.md" with {
	type: "text",
};
import jaQualityTestingDoc from "../../docs/ja/playbook/quality-and-testing.md" with {
	type: "text",
};
import jaWorkflowDoc from "../../docs/ja/playbook/workflow.md" with {
	type: "text",
};
import jaDocumentationDoc from "../../docs/ja/rules/documentation.md" with {
	type: "text",
};
import jaImplementationDoc from "../../docs/ja/rules/implementation.md" with {
	type: "text",
};
import firebaseSetupDoc from "../../installation/firebase.md" with {
	type: "text",
};
import neovimSetupDoc from "../../installation/neovim.md" with { type: "text" };
import nvmSetupDoc from "../../installation/nvm.md" with { type: "text" };
import macSetupDoc from "../../setup/README.md" with { type: "text" };
import {
	type GuidelineTopic,
	PLAYBOOK_TOPICS,
	type PlaybookTopic,
	type SetupTopic,
} from "./catalog";
import type { SupportedLang } from "./lang";
import { normalizeTextAsset } from "./text-asset";

const GUIDELINE_CONTENTS: Record<
	SupportedLang,
	Record<GuidelineTopic, string>
> = {
	ja: {
		workflow: normalizeTextAsset(jaWorkflowDoc),
		"directory-structure": normalizeTextAsset(jaDirectoryStructureDoc),
		"quality-and-testing": normalizeTextAsset(jaQualityTestingDoc),
		"ci-cd-and-security": normalizeTextAsset(jaCiCdDoc),
		implementation: normalizeTextAsset(jaImplementationDoc),
		documentation: normalizeTextAsset(jaDocumentationDoc),
		commit: normalizeTextAsset(jaCommitDoc),
		issue: normalizeTextAsset(jaIssueDoc),
		"pull-request": normalizeTextAsset(jaPullRequestDoc),
		review: normalizeTextAsset(jaReviewDoc),
	},
	en: {
		workflow: normalizeTextAsset(enWorkflowDoc),
		"directory-structure": normalizeTextAsset(enDirectoryStructureDoc),
		"quality-and-testing": normalizeTextAsset(enQualityTestingDoc),
		"ci-cd-and-security": normalizeTextAsset(enCiCdDoc),
		implementation: normalizeTextAsset(enImplementationDoc),
		documentation: normalizeTextAsset(enDocumentationDoc),
		commit: normalizeTextAsset(enCommitDoc),
		issue: normalizeTextAsset(enIssueDoc),
		"pull-request": normalizeTextAsset(enPullRequestDoc),
		review: normalizeTextAsset(enReviewDoc),
	},
};

const SETUP_CONTENTS: Record<SetupTopic, string> = {
	mac: normalizeTextAsset(macSetupDoc),
	neovim: normalizeTextAsset(neovimSetupDoc),
	nvm: normalizeTextAsset(nvmSetupDoc),
	firebase: normalizeTextAsset(firebaseSetupDoc),
};

export function getGuidelineContent(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
): string {
	return GUIDELINE_CONTENTS[lang][topic];
}

export function getPlaybookContent(
	section: PlaybookTopic | "all" = "all",
	lang: SupportedLang = "ja",
): string {
	if (section !== "all") {
		return getGuidelineContent(section, lang);
	}
	return PLAYBOOK_TOPICS.map((topic) => getGuidelineContent(topic, lang)).join(
		"\n\n---\n\n",
	);
}

export function getSetupGuideContent(topic: SetupTopic): string {
	return SETUP_CONTENTS[topic];
}
