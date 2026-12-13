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
import enCiCdDoc from "../../../../docs/en/playbook/ci-cd-and-security.md" with {
	type: "text",
};
import enDirectoryStructureDoc from "../../../../docs/en/playbook/directory-structure.md" with {
	type: "text",
};
import enQualityTestingDoc from "../../../../docs/en/playbook/quality-and-testing.md" with {
	type: "text",
};
import enWorkflowDoc from "../../../../docs/en/playbook/workflow.md" with {
	type: "text",
};
import enDocumentationDoc from "../../../../docs/en/rules/documentation.md" with {
	type: "text",
};
import enImplementationDoc from "../../../../docs/en/rules/implementation.md" with {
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
import jaCiCdDoc from "../../../../docs/ja/playbook/ci-cd-and-security.md" with {
	type: "text",
};
import jaDirectoryStructureDoc from "../../../../docs/ja/playbook/directory-structure.md" with {
	type: "text",
};
import jaQualityTestingDoc from "../../../../docs/ja/playbook/quality-and-testing.md" with {
	type: "text",
};
import jaWorkflowDoc from "../../../../docs/ja/playbook/workflow.md" with {
	type: "text",
};
import jaDocumentationDoc from "../../../../docs/ja/rules/documentation.md" with {
	type: "text",
};
import jaImplementationDoc from "../../../../docs/ja/rules/implementation.md" with {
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

export const GUIDELINE_CATEGORIES = ["playbook", "rules", "code"] as const;
export type GuidelineCategory = (typeof GUIDELINE_CATEGORIES)[number];

export const GUIDELINE_SLUGS = [
	"workflow",
	"directory-structure",
	"quality-and-testing",
	"ci-cd-and-security",
	"implementation",
	"documentation",
	"commit",
	"issue",
	"pull-request",
	"review",
] as const;

export type GuidelineSlug = (typeof GUIDELINE_SLUGS)[number];

export type SetupSlug = "mac" | "neovim" | "nvm" | "firebase";

export interface GuidelineDocEntry {
	slug: GuidelineSlug;
	category: GuidelineCategory;
	title: LocalizedText;
	summary: LocalizedText;
	githubPath: Record<SupportedLang, string>;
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
		slug: "workflow",
		category: "playbook",
		title: {
			ja: "開発の進め方・AI 協働ワークフロー",
			en: "Development Workflow & AI Collaboration",
		},
		summary: {
			ja: "作業隔離から設計・Draft PR・独立 AI 差分レビュー（1〜3回）・Stacked PRs・Squash Merge までの 7 ステップ標準プロセス。",
			en: "7-step end-to-end workflow: worktree isolation, auth modeling, Draft PR, independent AI diff review, Stacked PRs, and Squash Merge.",
		},
		githubPath: {
			ja: "docs/ja/playbook/workflow.md",
			en: "docs/en/playbook/workflow.md",
		},
		content: {
			ja: normalizeAsset(jaWorkflowDoc),
			en: normalizeAsset(enWorkflowDoc),
		},
	},
	{
		slug: "directory-structure",
		category: "playbook",
		title: {
			ja: "標準ディレクトリ構成・レイヤー設計",
			en: "Standard Directory Structure & Layer Architecture",
		},
		summary: {
			ja: "Full-stack Monorepo・Next.js SaaS・Workers/MCP・Rust CLI/Workspace の標準構成、DAG 依存方向、doc/ 設計と図表正本。",
			en: "Canonical blueprints for Monorepos, Next.js SaaS, Workers/MCP, and Rust CLIs/Workspaces, one-way DAG rules, and doc/ layout.",
		},
		githubPath: {
			ja: "docs/ja/playbook/directory-structure.md",
			en: "docs/en/playbook/directory-structure.md",
		},
		content: {
			ja: normalizeAsset(jaDirectoryStructureDoc),
			en: normalizeAsset(enDirectoryStructureDoc),
		},
	},
	{
		slug: "quality-and-testing",
		category: "playbook",
		title: {
			ja: "品質保証・テスト・機械強制ルール",
			en: "Quality Assurance, Testing & Mechanical Enforcement",
		},
		summary: {
			ja: "アーキテクチャ境界/循環ゼロテスト・権限マトリクス 4 ケース・標的ミューテーション・CLS 検証・カバレッジ負債台帳。",
			en: "Architecture & cycle guard tests, 4-case authz matrix, targeted mutation testing, CLS checks, and coverage debt ledgers.",
		},
		githubPath: {
			ja: "docs/ja/playbook/quality-and-testing.md",
			en: "docs/en/playbook/quality-and-testing.md",
		},
		content: {
			ja: normalizeAsset(jaQualityTestingDoc),
			en: normalizeAsset(enQualityTestingDoc),
		},
	},
	{
		slug: "ci-cd-and-security",
		category: "playbook",
		title: {
			ja: "CI/CD・インフラ・セキュリティ運用",
			en: "CI/CD, Infrastructure & Security Operations",
		},
		summary: {
			ja: "開発環境の本番隔離・GitHub Actions 40桁 SHA 固定・Build/Deploy 権限分離・2重リリースゲート・forward-only DB 移行。",
			en: "Fail-safe local isolation, 40-char SHA-pinned Actions, Build/Deploy separation, double release gates, and forward-only migrations.",
		},
		githubPath: {
			ja: "docs/ja/playbook/ci-cd-and-security.md",
			en: "docs/en/playbook/ci-cd-and-security.md",
		},
		content: {
			ja: normalizeAsset(jaCiCdDoc),
			en: normalizeAsset(enCiCdDoc),
		},
	},
	{
		slug: "implementation",
		category: "rules",
		title: {
			ja: "実装方式・実装ルール",
			en: "Implementation Patterns & Rules",
		},
		summary: {
			ja: "責務分離・レイヤー構成・命名規則（Util禁止）・TypeScript/Workers標準・閉じたバリデーションとテスト方針。",
			en: "Layering, naming (ban Util/Utils), strict TypeScript/Workers defaults, closed validation, and testing standards.",
		},
		githubPath: {
			ja: "docs/ja/rules/implementation.md",
			en: "docs/en/rules/implementation.md",
		},
		content: {
			ja: normalizeAsset(jaImplementationDoc),
			en: normalizeAsset(enImplementationDoc),
		},
	},
	{
		slug: "documentation",
		category: "rules",
		title: {
			ja: "ドキュメントの書き方",
			en: "Documentation Guidelines",
		},
		summary: {
			ja: "結論ファースト・一次ソース明記・.drawio.svg 図表正本・README / 設計書 / ADR テンプレートと記法ルール。",
			en: "Conclusion-first principles, primary-source citations, .drawio.svg diagrams, and README / design doc / ADR templates.",
		},
		githubPath: {
			ja: "docs/ja/rules/documentation.md",
			en: "docs/en/rules/documentation.md",
		},
		content: {
			ja: normalizeAsset(jaDocumentationDoc),
			en: normalizeAsset(enDocumentationDoc),
		},
	},
	{
		slug: "commit",
		category: "code",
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
		content: {
			ja: normalizeAsset(jaCommitDoc),
			en: normalizeAsset(enCommitDoc),
		},
	},
	{
		slug: "issue",
		category: "code",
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
		content: {
			ja: normalizeAsset(jaIssueDoc),
			en: normalizeAsset(enIssueDoc),
		},
	},
	{
		slug: "pull-request",
		category: "code",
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
		content: {
			ja: normalizeAsset(jaPullRequestDoc),
			en: normalizeAsset(enPullRequestDoc),
		},
	},
	{
		slug: "review",
		category: "code",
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

export function getGuidelinesByCategory(
	category: GuidelineCategory,
): readonly GuidelineDocEntry[] {
	return GUIDELINE_DOCS.filter((doc) => doc.category === category);
}

export function findGuidelineDoc(slug: string): GuidelineDocEntry | undefined {
	return GUIDELINE_DOCS.find((doc) => doc.slug === slug);
}

export function findSetupDoc(slug: string): SetupDocEntry | undefined {
	return SETUP_DOCS.find((doc) => doc.slug === slug);
}
