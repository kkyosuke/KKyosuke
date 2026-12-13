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
import type { LocalizedText, SupportedLang } from "./profile";

export type GuidelineSlug = "commit" | "issue" | "pull-request" | "review";
export type SetupSlug = "mac" | "neovim" | "nvm" | "firebase";

export interface GuidelineDocEntry {
	slug: GuidelineSlug;
	title: LocalizedText;
	summary: LocalizedText;
	githubPath: Record<SupportedLang, string>;
	pagesUrl: Record<SupportedLang, string>;
	content: Record<SupportedLang, string>;
}

export interface SetupDocEntry {
	slug: SetupSlug;
	title: string;
	summary: LocalizedText;
	githubPath: string;
	content: string;
}

function normalizeAsset(asset: unknown): string {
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

export const GUIDELINE_DOCS: readonly GuidelineDocEntry[] = [
	{
		slug: "commit",
		title: {
			ja: "コミット規約",
			en: "Commit Conventions",
		},
		summary: {
			ja: "最小粒度の分割方針と <type>: <summary> / Why を書くメッセージフォーマット。",
			en: "Atomic commit granularity and <type>: <summary> formatting with clear rationale.",
		},
		githubPath: {
			ja: "docs/ja/code/commit.md",
			en: "docs/en/code/commit.md",
		},
		pagesUrl: {
			ja: "https://kyosuke.dev/ja/code/commit",
			en: "https://kyosuke.dev/en/code/commit",
		},
		content: {
			ja: normalizeAsset(jaCommitDoc),
			en: normalizeAsset(enCommitDoc),
		},
	},
	{
		slug: "issue",
		title: {
			ja: "Issue作成方針",
			en: "Issue Creation Policy",
		},
		summary: {
			ja: "1 Issue = 1 目的、完了条件（DoD）の明文化、バグ報告・機能追加テンプレート。",
			en: "Single-goal Issues, explicit Definition of Done, and bug/feature templates.",
		},
		githubPath: {
			ja: "docs/ja/code/issue.md",
			en: "docs/en/code/issue.md",
		},
		pagesUrl: {
			ja: "https://kyosuke.dev/ja/code/issue",
			en: "https://kyosuke.dev/en/code/issue",
		},
		content: {
			ja: normalizeAsset(jaIssueDoc),
			en: normalizeAsset(enIssueDoc),
		},
	},
	{
		slug: "pull-request",
		title: {
			ja: "Pull Request作成方針",
			en: "Pull Request Creation Policy",
		},
		summary: {
			ja: "200〜400行目安の粒度、一次ソース提示、テストエビデンス、セルフレビューの指針。",
			en: "Small PR sizing, primary-source links, testing evidence, and self-review habits.",
		},
		githubPath: {
			ja: "docs/ja/code/pull-request.md",
			en: "docs/en/code/pull-request.md",
		},
		pagesUrl: {
			ja: "https://kyosuke.dev/ja/code/pull-request",
			en: "https://kyosuke.dev/en/code/pull-request",
		},
		content: {
			ja: normalizeAsset(jaPullRequestDoc),
			en: normalizeAsset(enPullRequestDoc),
		},
	},
	{
		slug: "review",
		title: {
			ja: "コードレビュー観点",
			en: "Code Review Perspectives",
		},
		summary: {
			ja: "must / want / nits / Q プレフィックスと8項目のコード品質チェックリスト。",
			en: "Comment prefixes (must / want / nits / Q) and an 8-point code review checklist.",
		},
		githubPath: {
			ja: "docs/ja/code/review.md",
			en: "docs/en/code/review.md",
		},
		pagesUrl: {
			ja: "https://kyosuke.dev/ja/code/review",
			en: "https://kyosuke.dev/en/code/review",
		},
		content: {
			ja: normalizeAsset(jaReviewDoc),
			en: normalizeAsset(enReviewDoc),
		},
	},
] as const;

export const SETUP_DOCS: readonly SetupDocEntry[] = [
	{
		slug: "mac",
		title: "Mac Environment Setup",
		summary: {
			ja: "Homebrew パッケージ（Lazygit, Neovim, Colima, Docker）・Go・Rust・nvm 構築メモ。",
			en: "Mac setup memorandum: Homebrew packages, Colima/Docker, Go, Rust, and nvm.",
		},
		githubPath: "setup/README.md",
		content: normalizeAsset(macSetupDoc),
	},
	{
		slug: "neovim",
		title: "Neovim",
		summary: {
			ja: "Lazy パッケージマネージャーと LuaRocks の導入メモ。",
			en: "Neovim installation notes with Lazy and LuaRocks.",
		},
		githubPath: "installation/neovim.md",
		content: normalizeAsset(neovimSetupDoc),
	},
	{
		slug: "nvm",
		title: "nvm",
		summary: {
			ja: "Node バージョン管理・エイリアス・.nvmrc 自動切り替えコマンド集。",
			en: "Node Version Manager setup, aliases, and .nvmrc auto-switching.",
		},
		githubPath: "installation/nvm.md",
		content: normalizeAsset(nvmSetupDoc),
	},
	{
		slug: "firebase",
		title: "Firebase CLI",
		summary: {
			ja: "スタンドアロン版 firebase-tools のインストールと初期化手順。",
			en: "Standalone firebase-tools installation, auth, and init steps.",
		},
		githubPath: "installation/firebase.md",
		content: normalizeAsset(firebaseSetupDoc),
	},
] as const;

export function findGuidelineDoc(slug: string): GuidelineDocEntry | undefined {
	return GUIDELINE_DOCS.find((doc) => doc.slug === slug);
}

export function findSetupDoc(slug: string): SetupDocEntry | undefined {
	return SETUP_DOCS.find((doc) => doc.slug === slug);
}
