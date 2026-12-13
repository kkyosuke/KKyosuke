import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
	getGuidelineContent,
	PERSONA_CONTENT,
	type SupportedLang,
} from "../data/documents";

const langSchema = z
	.enum(["ja", "en"])
	.optional()
	.describe("出力・参照規約の言語（ja または en、デフォルト: ja）");

function resolveLang(lang?: string): SupportedLang {
	return lang === "en" ? "en" : "ja";
}

export function registerPrompts(server: McpServer): void {
	server.registerPrompt(
		"kyosuke-mode",
		{
			title: "kyosuke Personal LLM Mode",
			description:
				"Apply kyosuke's personal LLM customization profile (communication style, tech stack, engineering principles, and coding standards) to this session.",
			argsSchema: {
				focus: z
					.string()
					.optional()
					.describe(
						"現在の作業テーマやフォーカス領域（例: Cloudflare Workers実装、Rust CLI設計、コードレビュー）",
					),
				lang: langSchema,
			},
		},
		({ focus, lang }) => {
			const targetLang = resolveLang(lang);
			const focusLine = focus
				? targetLang === "en"
					? `\n\n## Current Session Focus\n${focus}`
					: `\n\n## 今回の作業テーマ\n${focus}`
				: "";

			const preamble =
				targetLang === "en"
					? "Adopt the following personal customization profile for kyosuke throughout this conversation. When drafting commits, issues, PRs, or code reviews, proactively consult the guidelines exposed by this MCP server."
					: "この会話全体を通じて、以下の kyosuke 個人用 LLM カスタマイズプロファイルに従って振る舞ってください。コミット・Issue・PR 作成やコードレビューの際は、この MCP サーバーが提供する開発規約を優先して適用してください。";

			return {
				description:
					"Activate kyosuke's customized LLM persona and engineering principles.",
				messages: [
					{
						role: "user",
						content: {
							type: "text",
							text: `${preamble}\n\n${PERSONA_CONTENT}${focusLine}`,
						},
					},
				],
			};
		},
	);

	server.registerPrompt(
		"commit-message",
		{
			title: "Commit Message (kyosuke Conventions)",
			description:
				"Generate a Git commit message strictly following kyosuke's Commit Conventions (docs/{ja,en}/code/commit.md).",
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
			const targetLang = resolveLang(lang);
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

			return {
				description: "Generate commit message following kyosuke's conventions.",
				messages: [
					{
						role: "user",
						content: {
							type: "text",
							text: instruction,
						},
					},
				],
			};
		},
	);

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
			const targetLang = resolveLang(lang);
			const guideline = getGuidelineContent("pull-request", targetLang);

			const contextParts = [
				targetLang === "en"
					? `## Summary\n${summary}`
					: `## 対応概要\n${summary}`,
			];
			if (ticketId) {
				contextParts.push(
					targetLang === "en"
						? `## Ticket / Issue ID\n${ticketId}`
						: `## 関連チケット / Issue ID\n${ticketId}`,
				);
			}
			if (changes) {
				contextParts.push(
					targetLang === "en"
						? `## Diff / Technical Details\n${changes}`
						: `## 変更詳細 / Diff\n${changes}`,
				);
			}

			const instruction =
				targetLang === "en"
					? [
							"Draft a Pull Request (title + Markdown body) strictly following kyosuke's Pull Request Creation Policy below.",
							"- Include: Changes/Purpose, Key Changes, Scope of Impact, Related Links (Primary Sources), and Testing & Evidence.",
							"- Add a short Self-Review & Reviewer Guidance note if any part of the diff is complex or exceeds ~200–400 lines.",
							"",
							...contextParts,
							"\n## Pull Request Creation Policy (Primary Reference)",
							guideline,
						].join("\n")
					: [
							"以下の kyosuke の Pull Request 作成方針に従って、PR のタイトルと Markdown 本文を作成してください。",
							"- 「対応内容 / 目的」「主な変更点」「影響範囲」「関連リンク（一次ソース）」「テストとエビデンス」を漏れなく構成してください。",
							"- レビュアーへの要点明示やセルフコメントすべき箇所、PR 分割の検討が必要かも合わせて簡潔に提案してください。",
							"",
							...contextParts,
							"\n## Pull Request 作成方針（参照元）",
							guideline,
						].join("\n");

			return {
				description: "Draft a Pull Request following kyosuke's PR policy.",
				messages: [
					{
						role: "user",
						content: {
							type: "text",
							text: instruction,
						},
					},
				],
			};
		},
	);

	server.registerPrompt(
		"code-review",
		{
			title: "Code Review (kyosuke Perspectives)",
			description:
				"Review code or a PR diff using kyosuke's Code Review Perspectives (8-point checklist + must/want/nits/Q prefixes).",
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
			const targetLang = resolveLang(lang);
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

			const contextSection = context
				? targetLang === "en"
					? `\n## Context / PR Description\n${context}`
					: `\n## 背景・PR説明\n${context}`
				: "";

			const instruction =
				targetLang === "en"
					? [
							"Perform a constructive, high-signal code review strictly following kyosuke's Code Review Perspectives below.",
							`- ${nitsRule}`,
							"- Prioritize findings by severity (`must` > `want` > `Q`), include file/symbol references and concrete improvement suggestions.",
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
							"- 良かった点・全体総評も短く添え、常に「コード」に対して客観的かつ建設的にフィードバックしてください。",
							contextSection,
							"\n## レビュー対象コード / Diff",
							diff,
							"\n## コードレビュー観点（参照元）",
							guideline,
						].join("\n");

			return {
				description: "Review code using kyosuke's code review checklist.",
				messages: [
					{
						role: "user",
						content: {
							type: "text",
							text: instruction,
						},
					},
				],
			};
		},
	);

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
			const targetLang = resolveLang(lang);
			const issueType = type === "bug" ? "bug" : "feature";
			const guideline = getGuidelineContent("issue", targetLang);

			const detailsSection = details
				? targetLang === "en"
					? `\n## Additional Details\n${details}`
					: `\n## 補足情報\n${details}`
				: "";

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

			return {
				description: "Draft a GitHub Issue following kyosuke's Issue policy.",
				messages: [
					{
						role: "user",
						content: {
							type: "text",
							text: instruction,
						},
					},
				],
			};
		},
	);

	server.registerPrompt(
		"write-doc",
		{
			title: "Documentation Draft (kyosuke Guidelines)",
			description:
				"Write a README, design doc, or ADR strictly following kyosuke's Documentation Guidelines (docs/{ja,en}/rules/documentation.md).",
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
					.describe("背景・構成・トレードオフなどの補足情報（任意）"),
				lang: langSchema,
			},
		},
		({ topic, docType, context, lang }) => {
			const targetLang = resolveLang(lang);
			const kind = docType ?? "design-doc";
			const guideline = getGuidelineContent("documentation", targetLang);
			const contextSection = context
				? targetLang === "en"
					? `\n## Context\n${context}`
					: `\n## 補足・前提情報\n${context}`
				: "";

			const instruction =
				targetLang === "en"
					? [
							`Write a ${kind} strictly following kyosuke's Documentation Guidelines below.`,
							"- Lead with the conclusion/purpose, keep headings clean, include runnable examples, and cite primary sources where applicable.",
							`\n## Topic\n${topic}`,
							contextSection,
							"\n## Documentation Guidelines (Primary Reference)",
							guideline,
						].join("\n")
					: [
							`以下の kyosuke のドキュメントの書き方に従って、${kind} を作成してください。`,
							"- 結論・目的を冒頭に置き、そのまま試せる具体例と一次ソースへの参照を明記してください。",
							`\n## テーマ\n${topic}`,
							contextSection,
							"\n## ドキュメントの書き方（参照元）",
							guideline,
						].join("\n");

			return {
				description: "Draft documentation following kyosuke's guidelines.",
				messages: [
					{
						role: "user",
						content: {
							type: "text",
							text: instruction,
						},
					},
				],
			};
		},
	);
}
