import generatedJikuDocs from "../generated/jiku-docs.json";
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

interface GeneratedWebDoc {
	specKey: string;
	title: string;
	description: string;
	sourcePath: string;
	html: string;
}

interface GeneratedWebPayload {
	guidelines: Record<SupportedLang, Record<GuidelineSlug, GeneratedWebDoc>>;
	setup: Record<SetupSlug, GeneratedWebDoc>;
}

const JIKU_DOCS = generatedJikuDocs as unknown as GeneratedWebPayload;

export interface GuidelineDocEntry {
	slug: GuidelineSlug;
	category: GuidelineCategory;
	specKey: Record<SupportedLang, string>;
	title: LocalizedText;
	summary: LocalizedText;
	githubPath: Record<SupportedLang, string>;
	html: Record<SupportedLang, string>;
}

export interface SetupDocEntry {
	slug: SetupSlug;
	specKey: string;
	title: string;
	summary: LocalizedText;
	githubPath: string;
	html: string;
}

function buildGuidelineEntry(
	slug: GuidelineSlug,
	category: GuidelineCategory,
	summary: LocalizedText,
): GuidelineDocEntry {
	const jaDoc = JIKU_DOCS.guidelines.ja[slug];
	const enDoc = JIKU_DOCS.guidelines.en[slug];
	return {
		slug,
		category,
		specKey: {
			ja: jaDoc.specKey,
			en: enDoc.specKey,
		},
		title: {
			ja: jaDoc.title,
			en: enDoc.title,
		},
		summary,
		githubPath: {
			ja: jaDoc.sourcePath,
			en: enDoc.sourcePath,
		},
		html: {
			ja: jaDoc.html,
			en: enDoc.html,
		},
	};
}

function buildSetupEntry(
	slug: SetupSlug,
	title: string,
	summary: LocalizedText,
): SetupDocEntry {
	const doc = JIKU_DOCS.setup[slug];
	return {
		slug,
		specKey: doc.specKey,
		title,
		summary,
		githubPath: doc.sourcePath,
		html: doc.html,
	};
}

export const GUIDELINE_DOCS: readonly GuidelineDocEntry[] = [
	buildGuidelineEntry("workflow", "playbook", {
		ja: "作業隔離から設計・Draft PR・独立 AI 差分レビュー（1〜3回）・Stacked PRs・Squash Merge までの 7 ステップ標準プロセス。",
		en: "7-step end-to-end workflow: worktree isolation, auth modeling, Draft PR, independent AI diff review, Stacked PRs, and Squash Merge.",
	}),
	buildGuidelineEntry("directory-structure", "playbook", {
		ja: "Full-stack Monorepo・Next.js SaaS・Workers/MCP・Rust CLI/Workspace・TS Library/DSL の標準構成、DAG 依存方向、doc/ 設計と図表正本。",
		en: "Canonical blueprints for Monorepos, Next.js SaaS, Workers/MCP, Rust CLIs/Workspaces, and TS Libraries/DSLs, one-way DAG rules, and doc/ layout.",
	}),
	buildGuidelineEntry("quality-and-testing", "playbook", {
		ja: "アーキテクチャ境界/循環ゼロテスト・権限マトリクス 4 ケース・標的ミューテーション・CLS 検証・カバレッジ負債台帳。",
		en: "Architecture & cycle guard tests, 4-case authz matrix, targeted mutation testing, CLS checks, and coverage debt ledgers.",
	}),
	buildGuidelineEntry("ci-cd-and-security", "playbook", {
		ja: "開発環境の本番隔離・GitHub Actions 40桁 SHA 固定・Build/Deploy 権限分離・2重リリースゲート・forward-only DB 移行。",
		en: "Fail-safe local isolation, 40-char SHA-pinned Actions, Build/Deploy separation, double release gates, and forward-only migrations.",
	}),
	buildGuidelineEntry("implementation", "rules", {
		ja: "責務分離・レイヤー構成・命名規則（Util禁止）・TypeScript/Workers標準・閉じたバリデーションとテスト方針。",
		en: "Layering, naming (ban Util/Utils), strict TypeScript/Workers defaults, closed validation, and testing standards.",
	}),
	buildGuidelineEntry("documentation", "rules", {
		ja: "結論ファースト・一次ソース明記・.drawio.svg 図表正本・README / 設計書 / ADR テンプレートと記法ルール。",
		en: "Conclusion-first principles, primary-source citations, .drawio.svg diagrams, and README / design doc / ADR templates.",
	}),
	buildGuidelineEntry("commit", "code", {
		ja: "最小粒度の分割方針と <type>: <summary> / Why を書くメッセージフォーマット。",
		en: "Atomic commit granularity and <type>: <summary> formatting with clear rationale.",
	}),
	buildGuidelineEntry("issue", "code", {
		ja: "1 Issue = 1 目的、完了条件（DoD）の明文化、バグ報告・機能追加テンプレート。",
		en: "Single-goal Issues, explicit Definition of Done, and bug/feature templates.",
	}),
	buildGuidelineEntry("pull-request", "code", {
		ja: "200〜400行目安の粒度、一次ソース提示、テストエビデンス、セルフレビューの指針。",
		en: "Small PR sizing, primary-source links, testing evidence, and self-review habits.",
	}),
	buildGuidelineEntry("review", "code", {
		ja: "must / want / nits / Q プレフィックスと8項目のコード品質チェックリスト。",
		en: "Comment prefixes (must / want / nits / Q) and an 8-point code review checklist.",
	}),
] as const;

export const SETUP_DOCS: readonly SetupDocEntry[] = [
	buildSetupEntry("mac", "Mac Environment Setup", {
		ja: "Homebrew パッケージ（Lazygit, Neovim, Colima, Docker）・Go・Rust・nvm 構築メモ。",
		en: "Mac setup memorandum: Homebrew packages, Colima/Docker, Go, Rust, and nvm.",
	}),
	buildSetupEntry("neovim", "Neovim", {
		ja: "Lazy パッケージマネージャーと LuaRocks の導入メモ。",
		en: "Neovim installation notes with Lazy and LuaRocks.",
	}),
	buildSetupEntry("nvm", "nvm", {
		ja: "Node バージョン管理・エイリアス・.nvmrc 自動切り替えコマンド集。",
		en: "Node Version Manager setup, aliases, and .nvmrc auto-switching.",
	}),
	buildSetupEntry("firebase", "Firebase CLI", {
		ja: "スタンドアロン版 firebase-tools のインストールと初期化手順。",
		en: "Standalone firebase-tools installation, auth, and init steps.",
	}),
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
