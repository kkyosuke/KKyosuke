export type SupportedLang = "ja" | "en";
export type GuidelineCategory = "playbook" | "rules" | "code";

export type GuidelineSlug =
	| "workflow"
	| "directory-structure"
	| "quality-and-testing"
	| "ci-cd-and-security"
	| "implementation"
	| "documentation"
	| "commit"
	| "issue"
	| "pull-request"
	| "review";

export type SetupSlug = "mac" | "neovim" | "nvm" | "firebase";

export type DocManifestEntry =
	| {
			kind: "guideline";
			specKey: string;
			slug: GuidelineSlug;
			category: GuidelineCategory;
			lang: SupportedLang;
			sourcePath: string;
			webPath: string;
	  }
	| {
			kind: "setup";
			specKey: string;
			slug: SetupSlug;
			category: "setup";
			lang: SupportedLang;
			sourcePath: string;
			webPath: string;
	  };

export const DOC_MANIFEST: readonly DocManifestEntry[] = [
	// Playbook (JA)
	{
		kind: "guideline",
		specKey: "PB-WORKFLOW-JA",
		slug: "workflow",
		category: "playbook",
		lang: "ja",
		sourcePath: "docs/ja/playbook/workflow.jiku",
		webPath: "/docs/ja/workflow",
	},
	{
		kind: "guideline",
		specKey: "PB-STRUCTURE-JA",
		slug: "directory-structure",
		category: "playbook",
		lang: "ja",
		sourcePath: "docs/ja/playbook/directory-structure.jiku",
		webPath: "/docs/ja/directory-structure",
	},
	{
		kind: "guideline",
		specKey: "PB-QUALITY-JA",
		slug: "quality-and-testing",
		category: "playbook",
		lang: "ja",
		sourcePath: "docs/ja/playbook/quality-and-testing.jiku",
		webPath: "/docs/ja/quality-and-testing",
	},
	{
		kind: "guideline",
		specKey: "PB-CICD-JA",
		slug: "ci-cd-and-security",
		category: "playbook",
		lang: "ja",
		sourcePath: "docs/ja/playbook/ci-cd-and-security.jiku",
		webPath: "/docs/ja/ci-cd-and-security",
	},
	// Playbook (EN)
	{
		kind: "guideline",
		specKey: "PB-WORKFLOW-EN",
		slug: "workflow",
		category: "playbook",
		lang: "en",
		sourcePath: "docs/en/playbook/workflow.jiku",
		webPath: "/docs/en/workflow",
	},
	{
		kind: "guideline",
		specKey: "PB-STRUCTURE-EN",
		slug: "directory-structure",
		category: "playbook",
		lang: "en",
		sourcePath: "docs/en/playbook/directory-structure.jiku",
		webPath: "/docs/en/directory-structure",
	},
	{
		kind: "guideline",
		specKey: "PB-QUALITY-EN",
		slug: "quality-and-testing",
		category: "playbook",
		lang: "en",
		sourcePath: "docs/en/playbook/quality-and-testing.jiku",
		webPath: "/docs/en/quality-and-testing",
	},
	{
		kind: "guideline",
		specKey: "PB-CICD-EN",
		slug: "ci-cd-and-security",
		category: "playbook",
		lang: "en",
		sourcePath: "docs/en/playbook/ci-cd-and-security.jiku",
		webPath: "/docs/en/ci-cd-and-security",
	},
	// Rules (JA)
	{
		kind: "guideline",
		specKey: "RULE-IMPL-JA",
		slug: "implementation",
		category: "rules",
		lang: "ja",
		sourcePath: "docs/ja/rules/implementation.jiku",
		webPath: "/docs/ja/implementation",
	},
	{
		kind: "guideline",
		specKey: "RULE-DOC-JA",
		slug: "documentation",
		category: "rules",
		lang: "ja",
		sourcePath: "docs/ja/rules/documentation.jiku",
		webPath: "/docs/ja/documentation",
	},
	// Rules (EN)
	{
		kind: "guideline",
		specKey: "RULE-IMPL-EN",
		slug: "implementation",
		category: "rules",
		lang: "en",
		sourcePath: "docs/en/rules/implementation.jiku",
		webPath: "/docs/en/implementation",
	},
	{
		kind: "guideline",
		specKey: "RULE-DOC-EN",
		slug: "documentation",
		category: "rules",
		lang: "en",
		sourcePath: "docs/en/rules/documentation.jiku",
		webPath: "/docs/en/documentation",
	},
	// Code Process (JA)
	{
		kind: "guideline",
		specKey: "CODE-COMMIT-JA",
		slug: "commit",
		category: "code",
		lang: "ja",
		sourcePath: "docs/ja/code/commit.jiku",
		webPath: "/docs/ja/commit",
	},
	{
		kind: "guideline",
		specKey: "CODE-ISSUE-JA",
		slug: "issue",
		category: "code",
		lang: "ja",
		sourcePath: "docs/ja/code/issue.jiku",
		webPath: "/docs/ja/issue",
	},
	{
		kind: "guideline",
		specKey: "CODE-PR-JA",
		slug: "pull-request",
		category: "code",
		lang: "ja",
		sourcePath: "docs/ja/code/pull-request.jiku",
		webPath: "/docs/ja/pull-request",
	},
	{
		kind: "guideline",
		specKey: "CODE-REVIEW-JA",
		slug: "review",
		category: "code",
		lang: "ja",
		sourcePath: "docs/ja/code/review.jiku",
		webPath: "/docs/ja/review",
	},
	// Code Process (EN)
	{
		kind: "guideline",
		specKey: "CODE-COMMIT-EN",
		slug: "commit",
		category: "code",
		lang: "en",
		sourcePath: "docs/en/code/commit.jiku",
		webPath: "/docs/en/commit",
	},
	{
		kind: "guideline",
		specKey: "CODE-ISSUE-EN",
		slug: "issue",
		category: "code",
		lang: "en",
		sourcePath: "docs/en/code/issue.jiku",
		webPath: "/docs/en/issue",
	},
	{
		kind: "guideline",
		specKey: "CODE-PR-EN",
		slug: "pull-request",
		category: "code",
		lang: "en",
		sourcePath: "docs/en/code/pull-request.jiku",
		webPath: "/docs/en/pull-request",
	},
	{
		kind: "guideline",
		specKey: "CODE-REVIEW-EN",
		slug: "review",
		category: "code",
		lang: "en",
		sourcePath: "docs/en/code/review.jiku",
		webPath: "/docs/en/review",
	},
	// Setup Guides
	{
		kind: "setup",
		specKey: "SETUP-MAC",
		slug: "mac",
		category: "setup",
		lang: "ja",
		sourcePath: "setup/mac.jiku",
		webPath: "/docs/setup/mac",
	},
	{
		kind: "setup",
		specKey: "SETUP-NEOVIM",
		slug: "neovim",
		category: "setup",
		lang: "en",
		sourcePath: "installation/neovim.jiku",
		webPath: "/docs/setup/neovim",
	},
	{
		kind: "setup",
		specKey: "SETUP-NVM",
		slug: "nvm",
		category: "setup",
		lang: "en",
		sourcePath: "installation/nvm.jiku",
		webPath: "/docs/setup/nvm",
	},
	{
		kind: "setup",
		specKey: "SETUP-FIREBASE",
		slug: "firebase",
		category: "setup",
		lang: "en",
		sourcePath: "installation/firebase.jiku",
		webPath: "/docs/setup/firebase",
	},
] as const;

export const JIKU_SCAN_DIRS = ["docs", "setup", "installation"] as const;
