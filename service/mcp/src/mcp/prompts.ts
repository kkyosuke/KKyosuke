import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getGuidelineContent } from "../../../shared/documents";
import {
	DEFAULT_LANG,
	SUPPORTED_LANGS,
	type SupportedLang,
} from "../../../shared/lang";
import {
	PROJECT_BLUEPRINT_TYPES,
	type ProjectBlueprintType,
	renderProjectBlueprintMarkdown,
} from "../data/blueprints";

export const PROMPT_NAMES = [
	"bootstrap-project",
	"plan-feature",
	"commit-message",
	"create-pr",
	"code-review",
	"create-issue",
	"write-doc",
] as const;

const langSchema = z
	.enum(SUPPORTED_LANGS)
	.optional()
	.describe("出力・参照規約の言語（ja または en、デフォルト: ja）");

const projectTypeSchema = z
	.enum(PROJECT_BLUEPRINT_TYPES)
	.optional()
	.describe(
		"プロジェクト種別（fullstack-monorepo / nextjs-saas / cloudflare-workers-service / rust-cli / ts-library、デフォルト: fullstack-monorepo）",
	);

function resolvePromptLang(lang?: SupportedLang): SupportedLang {
	return lang ?? DEFAULT_LANG;
}

function resolveProjectType(
	projectType?: ProjectBlueprintType,
): ProjectBlueprintType {
	return projectType ?? "fullstack-monorepo";
}

function createUserPromptResult(description: string, text: string) {
	return {
		description,
		messages: [
			{
				role: "user" as const,
				content: { type: "text" as const, text },
			},
		],
	};
}

function formatOptionalSection(
	heading: { ja: string; en: string },
	lang: SupportedLang,
	value?: string,
): string {
	return value ? `\n## ${heading[lang]}\n${value}` : "";
}

function registerBootstrapProjectPrompt(server: McpServer): void {
	server.registerPrompt(
		"bootstrap-project",
		{
			title: "Bootstrap Project (kyosuke Standard Structure)",
			description:
				"Scaffold a new repository or service strictly following kyosuke's standard directory structure, thin Markdown AGENTS.md, Jiku (.jiku) doc/ layout, architecture guard tests, and CI/CD baseline.",
			argsSchema: {
				projectName: z.string().describe("作成するプロジェクト / リポジトリ名"),
				projectType: projectTypeSchema,
				summary: z
					.string()
					.optional()
					.describe("作りたいプロダクト・サービスの簡潔な概要（任意）"),
				lang: langSchema,
			},
		},
		({ projectName, projectType, summary, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const resolvedType = resolveProjectType(projectType);
			const blueprint = renderProjectBlueprintMarkdown(
				resolvedType,
				targetLang,
			);
			const workflow = getGuidelineContent("workflow", targetLang);
			const summarySection = formatOptionalSection(
				{ ja: "プロジェクト概要", en: "Project Summary" },
				targetLang,
				summary,
			);

			const instruction =
				targetLang === "en"
					? [
							`Bootstrap the new project \`${projectName}\` strictly following kyosuke's \`${resolvedType}\` blueprint and development workflow below.`,
							"- Create the exact directory layout, thin Markdown `AGENTS.md` & `README.md`, Jiku (`.jiku`) lifecycle docs (`doc/index.jiku` and lifecycle folders, or `document/*.jiku` / `docs/*.jiku` per blueprint) with Jiku lint/`spec://` CI checks, pinned toolchain configs, and an initial architecture boundary guard test.",
							"- Never introduce `Util`/`Utils` directories or premature shared abstractions.",
							"- Present the proposed file tree and initial verification commands before/while scaffolding.",
							summarySection,
							"\n## Project Blueprint (Primary Reference)",
							blueprint,
							"\n## Development Workflow (Primary Reference)",
							workflow,
						].join("\n")
					: [
							`以下の kyosuke 標準ブループリント（\`${resolvedType}\`）と開発ワークフローに厳密に従って、新規プロジェクト \`${projectName}\` を立ち上げてください。`,
							"- 標準ディレクトリ構成・薄い Markdown の `AGENTS.md` / `README.md`・Jiku（`.jiku`）製の目的別ドキュメント（`doc/index.jiku` 等、ブループリント準拠）と Jiku lint/`spec://` 検証・ツールチェーン固定設定・初期のアーキテクチャ依存境界テストまで揃えてください。",
							"- `Util`/`Utils` 命名や、利用先が 1 つしかない早すぎる共通化は避けてください。",
							"- 作成するファイルツリーと初回検証コマンドを明示してください。",
							summarySection,
							"\n## プロジェクトブループリント（参照元）",
							blueprint,
							"\n## 開発の進め方（参照元）",
							workflow,
						].join("\n");

			return createUserPromptResult(
				"Bootstrap a new project using kyosuke's standard directory layout and workflow.",
				instruction,
			);
		},
	);
}

function registerPlanFeaturePrompt(server: McpServer): void {
	server.registerPrompt(
		"plan-feature",
		{
			title: "Plan Feature Delivery (kyosuke 7-Step Workflow)",
			description:
				"Plan a feature or refactor using kyosuke's 7-step workflow: DoD & non-goals, authorization matrix, DAG layer placement, Stacked PR split, verification & targeted mutation plan, and independent AI review.",
			argsSchema: {
				feature: z.string().describe("実装・改修したい機能や課題の概要"),
				projectType: projectTypeSchema,
				lang: langSchema,
			},
		},
		({ feature, projectType, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const resolvedType = resolveProjectType(projectType);
			const workflow = getGuidelineContent("workflow", targetLang);
			const quality = getGuidelineContent("quality-and-testing", targetLang);
			const blueprint = renderProjectBlueprintMarkdown(
				resolvedType,
				targetLang,
			);

			const instruction =
				targetLang === "en"
					? [
							"Create an actionable implementation plan strictly following kyosuke's 7-step workflow, layer boundaries, and mechanical quality standards below.",
							"- Explicitly cover: (1) Goals, Non-Goals & DoD, (2) 4-case Authorization Matrix (if applicable), (3) Exact file placement preserving one-way DAG, (4) Stacked PR split if large, (5) Verification & targeted mutation test targets, and (6) Independent AI diff review criteria.",
							`\n## Feature / Change Request\n${feature}`,
							"\n## Target Architecture Blueprint",
							blueprint,
							"\n## Development Workflow",
							workflow,
							"\n## Quality & Testing Standards",
							quality,
						].join("\n")
					: [
							"以下の kyosuke 標準の 7 ステップ開発ワークフロー・レイヤー構成・機械強制品質基準に従って、実装計画を作成してください。",
							"- 必ず含める項目: (1) ゴール・非目標・受け入れ条件（DoD）、(2) 権限・認可マトリクス 4 ケース（該当時）、(3) 一方向 DAG を守る具体的なファイル配置、(4) 大きい場合の Stacked PR 分割案、(5) テストおよび標的ミューテーション検証対象、(6) 独立 AI 差分レビューの重点観点。",
							`\n## 対象の機能・変更内容\n${feature}`,
							"\n## 対象アーキテクチャブループリント",
							blueprint,
							"\n## 開発の進め方",
							workflow,
							"\n## 品質保証・テスト基準",
							quality,
						].join("\n");

			return createUserPromptResult(
				"Plan a feature or refactor using kyosuke's 7-step workflow and QA standards.",
				instruction,
			);
		},
	);
}

function registerCommitMessagePrompt(server: McpServer): void {
	server.registerPrompt(
		"commit-message",
		{
			title: "Commit Message (kyosuke Conventions)",
			description:
				"Generate a Git commit message strictly following kyosuke's Commit Conventions (docs/{ja,en}/code/commit.jiku).",
			argsSchema: {
				changes: z.string().describe("変更内容の要約または git diff の内容"),
				ticketId: z
					.string()
					.optional()
					.describe("関連チケット・Issue ID（例: ISSUE-123, #42）"),
				lang: langSchema,
			},
		},
		({ changes, ticketId, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const guideline = getGuidelineContent("commit", targetLang);
			const ticketLine = ticketId ? `\nTicket / Issue ID: ${ticketId}` : "";

			const instruction =
				targetLang === "en"
					? [
							"Generate a Git commit message strictly following kyosuke's Commit Conventions below.",
							"- Output the ready-to-use commit message in a code block.",
							"- If the changes clearly mix unrelated concerns (e.g., feature + refactoring), also suggest how to split them into smaller atomic commits.",
							ticketLine,
							"\n## Changes / Diff",
							changes,
							"\n## Commit Conventions (Primary Reference)",
							guideline,
						].join("\n")
					: [
							"以下の kyosuke のコミット規約に厳密に従って、Git コミットメッセージを作成してください。",
							"- そのまま使えるコミットメッセージをコードブロックで提示してください。",
							"- 変更内容に異なる関心事（例: 機能追加とリファクタリング）が混在している場合は、コミット分割案も簡潔に提案してください。",
							ticketLine,
							"\n## 変更内容 / Diff",
							changes,
							"\n## コミット規約（参照元）",
							guideline,
						].join("\n");

			return createUserPromptResult(
				"Generate commit message following kyosuke's conventions.",
				instruction,
			);
		},
	);
}

function registerCreatePrPrompt(server: McpServer): void {
	server.registerPrompt(
		"create-pr",
		{
			title: "Pull Request Draft (kyosuke Policy)",
			description:
				"Draft a Pull Request title, body, primary-source links, test/evidence section, and self-review checklist following kyosuke's PR Creation Policy.",
			argsSchema: {
				summary: z.string().describe("PRで対応した内容・目的の概要"),
				changes: z
					.string()
					.optional()
					.describe("主な変更ファイル・差分・技術的な設計判断（任意）"),
				ticketId: z
					.string()
					.optional()
					.describe("関連 Issue / チケットID（例: #42, ISSUE-123）"),
				lang: langSchema,
			},
		},
		({ summary, changes, ticketId, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const guideline = getGuidelineContent("pull-request", targetLang);
			const contextParts = [
				targetLang === "en"
					? `## Summary\n${summary}`
					: `## 対応概要\n${summary}`,
				formatOptionalSection(
					{ ja: "関連チケット / Issue ID", en: "Ticket / Issue ID" },
					targetLang,
					ticketId,
				),
				formatOptionalSection(
					{ ja: "変更詳細 / Diff", en: "Diff / Technical Details" },
					targetLang,
					changes,
				),
			].filter(Boolean);

			const instruction =
				targetLang === "en"
					? [
							"Draft a Pull Request (title + Markdown body) strictly following kyosuke's Pull Request Creation Policy below.",
							"- Include: Changes/Purpose, Key Changes, Scope of Impact, Related Links (Primary Sources), Testing & Evidence (including mutation counts & unverified gates if any), and Independent AI Review summary.",
							"- Add a short Self-Review & Reviewer Guidance note if any part of the diff is complex or exceeds ~200–400 lines.",
							"",
							...contextParts,
							"\n## Pull Request Creation Policy (Primary Reference)",
							guideline,
						].join("\n")
					: [
							"以下の kyosuke の Pull Request 作成方針に従って、PR のタイトルと Markdown 本文を作成してください。",
							"- 「対応内容 / 目的」「主な変更点」「影響範囲」「関連リンク（一次ソース）」「テストとエビデンス（検証コマンド・件数・ミューテーション結果・未検証項目）」「独立レビュー結果」を漏れなく構成してください。",
							"- レビュアーへの要点明示やセルフコメントすべき箇所、PR 分割の検討が必要かも合わせて簡潔に提案してください。",
							"",
							...contextParts,
							"\n## Pull Request 作成方針（参照元）",
							guideline,
						].join("\n");

			return createUserPromptResult(
				"Draft a Pull Request following kyosuke's PR policy.",
				instruction,
			);
		},
	);
}

function registerCodeReviewPrompt(server: McpServer): void {
	server.registerPrompt(
		"code-review",
		{
			title: "Code Review (kyosuke Perspectives)",
			description:
				"Review code, docs, or a PR diff using kyosuke's Code Review Perspectives (9-point code checklist + doc-diff conciseness/history checks + must/want/nits/Q prefixes).",
			argsSchema: {
				diff: z
					.string()
					.describe("レビュー対象のコードまたは git diff / PR 差分"),
				context: z
					.string()
					.optional()
					.describe("PRの背景・目的・設計前提などの補足情報（任意）"),
				includeNits: z
					.enum(["true", "false"])
					.optional()
					.describe(
						"nits（些細な指摘）を含めるか（true / false、デフォルト: false）",
					),
				lang: langSchema,
			},
		},
		({ diff, context, includeNits, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const guideline = getGuidelineContent("review", targetLang);
			const shouldIncludeNits = includeNits === "true";

			const nitsRule =
				targetLang === "en"
					? shouldIncludeNits
						? "Use prefixes `🔴 must`, `🟡 want`, `💬 nits`, and `💬 Q`."
						: "Use prefixes `🔴 must`, `🟡 want`, and `💬 Q`. Omit trivial `nits` so feedback stays high-signal."
					: shouldIncludeNits
						? "指摘には `🔴 must` / `🟡 want` / `💬 nits` / `💬 Q` プレフィックスを使用してください。"
						: "指摘には `🔴 must` / `🟡 want` / `💬 Q` プレフィックスを使用し、ノイズを減らすため些細な `nits` は原則省略してください。";

			const contextSection = formatOptionalSection(
				{ ja: "背景・PR説明", en: "Context / PR Description" },
				targetLang,
				context,
			);

			const instruction =
				targetLang === "en"
					? [
							"Perform a constructive, high-signal code review strictly following kyosuke's Code Review Perspectives below.",
							`- ${nitsRule}`,
							"- Prioritize findings by severity (`must` > `want` > `Q`), include file/symbol references and concrete improvement suggestions.",
							"- Also check layer boundaries (one-way DAG), dead code, closed boundary validation, authorization matrix coverage (including zero side effects on denial), and SSoT drift.",
							"- When docs change, flag long prose replaceable by diagrams/tables, double-narration of visuals, history/change logs/alternative comparisons leaked into canonical docs (should move to ADR/PR), and preambles/summaries/code-obvious narration.",
							"- Critique the code objectively, never the author.",
							contextSection,
							"\n## Target Code / Diff",
							diff,
							"\n## Code Review Perspectives (Primary Reference)",
							guideline,
						].join("\n")
					: [
							"以下の kyosuke のコードレビュー観点に従って、建設的で実用性の高いコードレビューを実施してください。",
							`- ${nitsRule}`,
							"- 重要度順（`must` > `want` > `Q`）に整理し、該当箇所と具体的な改善案を簡潔に提示してください。",
							"- レイヤー依存境界（一方向 DAG）・デッドコード・閉じた入力検証・権限マトリクス（拒否時副作用ゼロ含む）・SSoT 乖離の有無も必ず確認してください。",
							"- ドキュメント差分が含まれる場合、図表化できる長文散文・図表と本文の二重記述・現行文書への経緯/代替案混入（ADR/PR へ分離）・前置き/まとめ/コード自明な説明も必ず指摘してください。",
							"- 良かった点・全体総評も短く添え、常に「コード」に対して客観的かつ建設的にフィードバックしてください。",
							contextSection,
							"\n## レビュー対象コード / Diff",
							diff,
							"\n## コードレビュー観点（参照元）",
							guideline,
						].join("\n");

			return createUserPromptResult(
				"Review code and docs using kyosuke's code review checklist.",
				instruction,
			);
		},
	);
}

function registerCreateIssuePrompt(server: McpServer): void {
	server.registerPrompt(
		"create-issue",
		{
			title: "Issue Draft (kyosuke Policy)",
			description:
				"Draft a GitHub Issue (bug report or feature/task) with clear Definition of Done following kyosuke's Issue Creation Policy.",
			argsSchema: {
				topic: z.string().describe("起票したい課題・バグ・機能要件の概要"),
				type: z
					.enum(["bug", "feature"])
					.optional()
					.describe("Issue種別（bug または feature、デフォルト: feature）"),
				details: z
					.string()
					.optional()
					.describe("再現手順・環境・参考URLなどの補足情報（任意）"),
				lang: langSchema,
			},
		},
		({ topic, type, details, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const issueType = type === "bug" ? "bug" : "feature";
			const guideline = getGuidelineContent("issue", targetLang);
			const detailsSection = formatOptionalSection(
				{ ja: "補足情報", en: "Additional Details" },
				targetLang,
				details,
			);

			const instruction =
				targetLang === "en"
					? [
							`Draft a GitHub Issue (${issueType === "bug" ? "Bug Report" : "Feature / Improvement / Task"}) strictly following kyosuke's Issue Creation Policy below.`,
							"- Output a prefixed title (`feat:` / `fix:` / `docs:` / `chore:`) and structured Markdown body with a clear Definition of Done.",
							"- If the topic spans multiple independent goals, propose splitting it into separate Issues.",
							`\n## Topic\n${topic}`,
							detailsSection,
							"\n## Issue Creation Policy (Primary Reference)",
							guideline,
						].join("\n")
					: [
							`以下の kyosuke の Issue 作成方針に従って、${issueType === "bug" ? "バグ報告" : "機能追加・改善・タスク"}用の GitHub Issue（タイトル＋Markdown本文）を作成してください。`,
							"- 適切なプレフィックス付きタイトルと、明確な完了条件（DoD）を含む構成にしてください。",
							"- 複数の独立した目的が混ざっている場合は、Issue 分割案も提示してください。",
							`\n## 起票テーマ\n${topic}`,
							detailsSection,
							"\n## Issue 作成方針（参照元）",
							guideline,
						].join("\n");

			return createUserPromptResult(
				"Draft a GitHub Issue following kyosuke's Issue policy.",
				instruction,
			);
		},
	);
}

function registerWriteDocPrompt(server: McpServer): void {
	server.registerPrompt(
		"write-doc",
		{
			title: "Documentation Draft (kyosuke Guidelines)",
			description:
				"Write a concise README, design doc, or ADR strictly following kyosuke's Documentation Guidelines (visual-first diagrams/tables, history separation, and Markdown/Jiku split).",
			argsSchema: {
				topic: z
					.string()
					.describe("作成したいドキュメントの主題・対象機能やサービス"),
				docType: z
					.enum(["readme", "design-doc", "adr"])
					.optional()
					.describe(
						"ドキュメント種別（readme / design-doc / adr、デフォルト: design-doc）",
					),
				context: z
					.string()
					.optional()
					.describe(
						"現行仕様・制約・構成・（ADR 時の）代替案などの補足情報（任意）",
					),
				lang: langSchema,
			},
		},
		({ topic, docType, context, lang }) => {
			const targetLang = resolvePromptLang(lang);
			const kind = docType ?? "design-doc";
			const guideline = getGuidelineContent("documentation", targetLang);
			const contextSection = formatOptionalSection(
				{ ja: "補足・前提情報", en: "Context" },
				targetLang,
				context,
			);
			const historyRule =
				targetLang === "en"
					? kind === "adr"
						? "- Because this is an ADR, record only decision-critical constraints, chosen option, trade-offs, and rejected alternatives concisely inside `[[decision_record]]` (no chronological diary or trial-and-error logs)."
						: "- Keep this canonical doc strictly present-tense for current behavior and constraints; do NOT include past history, change logs, or alternative comparisons (isolate those in an ADR or PR description and cite via a single link)."
					: kind === "adr"
						? "- ADR のため、判断に必要な制約・決定・トレードオフ・代替案のみを `[[decision_record]]` に簡潔にまとめ、時系列の日記や試行錯誤ログは書かないでください。"
						: "- 現行文書は「現在の仕様と制約」のみ現在形で書き、「以前は〜」「改修履歴」「代替案比較」などの経緯は書かないでください（残す必要がある場合は ADR または PR 本文へ分離し、リンク 1 行で参照）。";

			const instruction =
				targetLang === "en"
					? [
							`Write a concise ${kind} strictly following kyosuke's Documentation Guidelines below.`,
							"- Follow kyosuke's format split: author `readme` (and root `AGENTS.md`) in Markdown, and author `design-doc` and `adr` (`[[decision_record]]`) in Jiku (`.jiku`) by default unless the target repository requires otherwise.",
							"- Visual-first: use diagrams for architecture/flows/states and tables or typed Jiku blocks for comparisons/lists/settings/conditions/permissions; never restate diagram or table facts in prose (1–2 sentences max for exceptions/constraints not shown in the visual).",
							historyRule,
							"- Lead with the conclusion in 1–2 sentences, include minimal runnable examples and primary-source links, cap prose at 3 lines per paragraph, and run a compression pass to strip preambles, closing summaries, and code-obvious narration.",
							`\n## Topic\n${topic}`,
							contextSection,
							"\n## Documentation Guidelines (Primary Reference)",
							guideline,
						].join("\n")
					: [
							`以下の kyosuke のドキュメントの書き方に従って、簡潔な ${kind} を作成してください。`,
							"- 形式の使い分けに従ってください: `readme`（およびルート `AGENTS.md`）は Markdown、`design-doc` / `adr`（`[[decision_record]]`）は対象リポジトリに別規約がない限り Jiku（`.jiku`）で作成してください。",
							"- 図・表優先: 構成・フロー・状態遷移は図、比較・一覧・設定・条件・権限は表または Jiku 型付きブロックで表現し、図表の内容を本文で言い直さないでください（補足は例外・制約のみ 1〜2 文）。",
							historyRule,
							"- 結論を冒頭 1〜2 文で示し、最小の実行例と一次ソースを添えてください。散文は 1 段落 3 行以内とし、前置き・つなぎ文・末尾「まとめ」・コード自明な説明を省いて出力前に削減チェックを行ってください。",
							`\n## テーマ\n${topic}`,
							contextSection,
							"\n## ドキュメントの書き方（参照元）",
							guideline,
						].join("\n");

			return createUserPromptResult(
				"Draft concise documentation following kyosuke's guidelines.",
				instruction,
			);
		},
	);
}

export function registerPrompts(server: McpServer): void {
	registerBootstrapProjectPrompt(server);
	registerPlanFeaturePrompt(server);
	registerCommitMessagePrompt(server);
	registerCreatePrPrompt(server);
	registerCodeReviewPrompt(server);
	registerCreateIssuePrompt(server);
	registerWriteDocPrompt(server);
}
