import enCommitDoc from "../../../../docs/en/code/commit.md" with {
	type: "text",
};
import enIssueDoc from "../../../../docs/en/code/issue.md" with {
	type: "text",
};
import enPullRequestDoc from "../../../../docs/en/code/pull-request.md" with {
	type: "text",
};
import enReviewDoc from "../../../../docs/en/code/review.md" with {
	type: "text",
};
import jaCommitDoc from "../../../../docs/ja/code/commit.md" with {
	type: "text",
};
import jaIssueDoc from "../../../../docs/ja/code/issue.md" with {
	type: "text",
};
import jaPullRequestDoc from "../../../../docs/ja/code/pull-request.md" with {
	type: "text",
};
import jaReviewDoc from "../../../../docs/ja/code/review.md" with {
	type: "text",
};
import firebaseSetupDoc from "../../../../installation/firebase.md" with {
	type: "text",
};
import neovimSetupDoc from "../../../../installation/neovim.md" with {
	type: "text",
};
import nvmSetupDoc from "../../../../installation/nvm.md" with { type: "text" };
import macSetupDoc from "../../../../setup/README.md" with { type: "text" };
import serverInstructionsDoc from "../persona/instructions.md" with {
	type: "text",
};
import personaDoc from "../persona/persona.md" with { type: "text" };

export type SupportedLang = "ja" | "en";
export type GuidelineTopic = "commit" | "issue" | "pull-request" | "review";
export type SetupTopic = "mac" | "neovim" | "nvm" | "firebase";

export interface GuidelineMetadata {
	topic: GuidelineTopic;
	title: Record<SupportedLang, string>;
	description: Record<SupportedLang, string>;
	sourcePath: Record<SupportedLang, string>;
}

export interface SetupGuideMetadata {
	topic: SetupTopic;
	title: string;
	description: string;
	sourcePath: string;
	uri: string;
}

function normalizeTextAsset(asset: unknown): string {
	if (typeof asset === "string") {
		return asset;
	}
	if (
		asset &&
		typeof asset === "object" &&
		"default" in asset &&
		typeof (asset as { default?: unknown }).default === "string"
	) {
		return (asset as { default: string }).default;
	}
	return String(asset);
}

export const PERSONA_CONTENT = normalizeTextAsset(personaDoc);
export const SERVER_INSTRUCTIONS = normalizeTextAsset(serverInstructionsDoc);

const GUIDELINE_CONTENTS: Record<
	SupportedLang,
	Record<GuidelineTopic, string>
> = {
	ja: {
		commit: normalizeTextAsset(jaCommitDoc),
		issue: normalizeTextAsset(jaIssueDoc),
		"pull-request": normalizeTextAsset(jaPullRequestDoc),
		review: normalizeTextAsset(jaReviewDoc),
	},
	en: {
		commit: normalizeTextAsset(enCommitDoc),
		issue: normalizeTextAsset(enIssueDoc),
		"pull-request": normalizeTextAsset(enPullRequestDoc),
		review: normalizeTextAsset(enReviewDoc),
	},
};

export const GUIDELINE_LIST: readonly GuidelineMetadata[] = [
	{
		topic: "commit",
		title: {
			ja: "コミット規約",
			en: "Commit Conventions",
		},
		description: {
			ja: "Gitのコミットメッセージ形式（type/summary/body）と最小粒度のガイドライン。",
			en: "Guidelines for Git commit message formatting (type/summary/body) and commit granularity.",
		},
		sourcePath: {
			ja: "docs/ja/code/commit.md",
			en: "docs/en/code/commit.md",
		},
	},
	{
		topic: "issue",
		title: {
			ja: "Issue作成方針",
			en: "Issue Creation Policy",
		},
		description: {
			ja: "Issueの粒度・完了条件（DoD）・バグ報告および機能追加テンプレート。",
			en: "Guidelines for Issue granularity, Definition of Done, and bug/feature templates.",
		},
		sourcePath: {
			ja: "docs/ja/code/issue.md",
			en: "docs/en/code/issue.md",
		},
	},
	{
		topic: "pull-request",
		title: {
			ja: "Pull Request作成方針",
			en: "Pull Request Creation Policy",
		},
		description: {
			ja: "PRの粒度・タイトル/本文構成・一次ソース提示・テストエビデンス・セルフレビュー方針。",
			en: "Guidelines for PR granularity, title/body structure, primary sources, test evidence, and self-review.",
		},
		sourcePath: {
			ja: "docs/ja/code/pull-request.md",
			en: "docs/en/code/pull-request.md",
		},
	},
	{
		topic: "review",
		title: {
			ja: "コードレビュー観点",
			en: "Code Review Perspectives",
		},
		description: {
			ja: "レビューコメントプレフィックス（must/want/nits/Q）と8項目のコードチェック観点。",
			en: "Review comment prefixes (must/want/nits/Q) and the 8-point code review checklist.",
		},
		sourcePath: {
			ja: "docs/ja/code/review.md",
			en: "docs/en/code/review.md",
		},
	},
] as const;

const SETUP_CONTENTS: Record<SetupTopic, string> = {
	mac: normalizeTextAsset(macSetupDoc),
	neovim: normalizeTextAsset(neovimSetupDoc),
	nvm: normalizeTextAsset(nvmSetupDoc),
	firebase: normalizeTextAsset(firebaseSetupDoc),
};

export const SETUP_GUIDE_LIST: readonly SetupGuideMetadata[] = [
	{
		topic: "mac",
		title: "Mac Environment Setup",
		description:
			"Homebrew packages (Lazygit, Neovim, Colima, Docker, Hack Nerd Font), Go, Rust, and nvm setup memo.",
		sourcePath: "setup/README.md",
		uri: "kyosuke://setup/mac",
	},
	{
		topic: "neovim",
		title: "Neovim Installation",
		description: "Neovim setup notes using Lazy package manager and LuaRocks.",
		sourcePath: "installation/neovim.md",
		uri: "kyosuke://setup/neovim",
	},
	{
		topic: "nvm",
		title: "nvm Installation & Commands",
		description:
			"Node Version Manager installation, aliases, .nvmrc pinning, and zsh auto-switching.",
		sourcePath: "installation/nvm.md",
		uri: "kyosuke://setup/nvm",
	},
	{
		topic: "firebase",
		title: "Firebase CLI Setup",
		description:
			"Standalone firebase-tools installation, login, and project initialization.",
		sourcePath: "installation/firebase.md",
		uri: "kyosuke://setup/firebase",
	},
] as const;

export function getGuidelineContent(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
): string {
	return GUIDELINE_CONTENTS[lang][topic];
}

export function getGuidelineUri(
	topic: GuidelineTopic,
	lang: SupportedLang = "ja",
): string {
	return `kyosuke://guidelines/${lang}/${topic}`;
}

export function getSetupGuideContent(topic: SetupTopic): string {
	return SETUP_CONTENTS[topic];
}
