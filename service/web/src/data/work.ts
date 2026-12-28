import type { LocalizedText } from "../../../shared/lang";
import { PERSONAL_BRAND_NAME } from "../config/constants";

export interface DecisionAxis {
	code: string;
	label: string;
	title: LocalizedText;
	description: LocalizedText;
}

export interface WorkOffering {
	id: string;
	num: string;
	title: LocalizedText;
	summary: LocalizedText;
	recommendedFor: readonly LocalizedText[];
	deliverables: readonly LocalizedText[];
	tags: readonly string[];
}

export interface EngagementStep {
	step: string;
	title: LocalizedText;
	description: LocalizedText;
}

/**
 * お仕事依頼・相談ページ（/work）およびトップページのお仕事セクション用データ。
 * 最適解の検討軸・対応メニュー・伴走の進め方を更新する場合はこのファイルを編集してください。
 */
export const WORK_DATA = {
	headline: {
		ja: "「本当にそれが最適か」から一緒に考え、届くまで伴走します。",
		en: "Questioning what's truly optimal — and partnering all the way to delivery.",
	},
	lead: {
		ja: `言われた仕様をそのまま実装する受託ではなく、「何を実現したいのか・誰にどんな自由を届けたいのか」をベースに最適解を検討します。個人屋号 ${PERSONAL_BRAND_NAME} としての伴走型開発・IT 顧問・Claude Code などの AI 勉強会を通じて、現場に届いて使われるデリバリーまで責任を持って並走します。`,
		en: `Not ticket-taking engineering. Grounded in your real goals, constraints, and users, I examine what is truly optimal — partnering independently under ${PERSONAL_BRAND_NAME} across delivery, IT advisory, and hands-on AI workshops until the change takes root.`,
	},
	decisionAxes: [
		{
			code: "01",
			label: "PURPOSE & REALITY",
			title: {
				ja: "目的と現場の実態をベースに考える",
				en: "Start from purpose and real-world context",
			},
			description: {
				ja: "「何を作りたいか」より先に、「誰のどんな負担をなくし、どんな夢や自由を実現したいのか」を整理します。机上の理想ではなく、現場の業務フローや利用者の肌感覚をベースに本質的な課題を特定します。",
				en: "Before deciding what to build, we clarify whose burden we are lifting and what freedom or goal we want to unlock — grounded in actual workflows and user reality, not abstract assumptions.",
			},
		},
		{
			code: "02",
			label: "OPTIMALITY & CONSTRAINTS",
			title: {
				ja: "作らない選択も含め、本当に最適かを検討する",
				en: "Weigh every option — including not building",
			},
			description: {
				ja: "時間・コスト・運用体制・一次ソースの技術特性を踏まえ、「独自開発すべきか／AI や既存ツールで十分か／業務設計を見直すべきか」までフラットに比較し、最も効果の高い打ち手を選びます。",
				en: "Factoring in time, budget, operations, and primary-source technical trade-offs, we compare custom builds, AI/existing tools, and process changes objectively to choose what genuinely fits best.",
			},
		},
		{
			code: "03",
			label: "DELIVERY & AUTONOMY",
			title: {
				ja: "届いて使われ、自走できるデリバリーまで設計する",
				en: "Design for real delivery and lasting autonomy",
			},
			description: {
				ja: "作ってリリースすることをゴールにしません。小さく速く現場へ届けて検証し、運用コスト・引き継ぎ・チームの習熟まで織り込むことで、伴走後も自分たちで前に進める自由を残します。",
				en: "Shipping code isn't the finish line. We deliver early, validate in real operations, and design handoff and habits so your team retains the freedom to keep moving independently.",
			},
		},
	] as readonly DecisionAxis[],
	offerings: [
		{
			id: "development",
			num: "01 // DEVELOPMENT",
			title: {
				ja: "伴走型の開発・仕組みづくり",
				en: "Partner-Led Product & AI Delivery",
			},
			summary: {
				ja: "仕様ありきの受託実装ではなく、「何をベースに、何が本当に最適か」の検討からスタート。Web アプリ・業務の仕組み・AI / MCP 活用を、現場に届いて使われるデリバリーまで一貫して伴走します。",
				en: "Starting from whether and what should be built — not blind ticket execution. End-to-end partnership across web apps, workflow systems, and AI/MCP integrations all the way to real-world adoption.",
			},
			recommendedFor: [
				{
					ja: "実現したい構想や現場の課題はあるが、本当にシステム開発が最適かから一緒に検討したい",
					en: "Have a clear ambition or pain point, and want to verify whether custom software is truly the best lever",
				},
				{
					ja: "新規プロダクトや MVP を小さく速く形にして、実際の反応を見ながら磨いていきたい",
					en: "Want to turn a new idea or MVP into working reality quickly and iterate on real feedback",
				},
				{
					ja: "LLM・AI エージェント・MCP を既存サービスや日常業務へ組み込み、人の負担を本質的に減らしたい",
					en: "Integrating LLMs, AI agents, or MCP into products or daily operations to genuinely free people up",
				},
			],
			deliverables: [
				{
					ja: "目的・現場フローの整理と、作らない選択も含めた最適解・スコープ設計",
					en: "Goal & workflow framing, trade-off analysis, and right-sized scoping (including non-code options)",
				},
				{
					ja: "運用・拡張性を見据えたアーキテクチャ設計と、TypeScript / Rust / Cloud による実装",
					en: "Maintainable architecture and hands-on delivery in TypeScript, Rust, Cloudflare, and AWS",
				},
				{
					ja: "リリース後の定着・改善サイクル・引き継ぎまで織り込んだデリバリー体制づくり",
					en: "Delivery built for adoption — with CI/CD, clear documentation, and smooth team handoff",
				},
			],
			tags: ["最適解検討", "伴走開発", "AI / MCP", "MVP", "Delivery"],
		},
		{
			id: "advisory",
			num: "02 // IT ADVISORY",
			title: {
				ja: "意思決定と自走を支える IT 顧問",
				en: "Strategic IT & Delivery Advisory",
			},
			summary: {
				ja: "経営・事業・開発チームの隣に立ち、「何をベースにどう判断するのが最適か」を一緒に整理する伴走パートナー。技術選定・設計判断・AI 駆動開発の導入・外注連携まで、迷いを減らし前進を加速します。",
				en: "An ongoing partner alongside founders and teams to ground technical, architectural, vendor, and AI adoption decisions in real business and delivery outcomes.",
			},
			recommendedFor: [
				{
					ja: "事業目的や制約を踏まえ、システム投資・技術選定・外注の妥当性をフラットに相談したい",
					en: "Wanting a candid, business-aware second opinion on architecture, tech investments, or vendors",
				},
				{
					ja: "「作るだけ」で終わらず、現場に届く開発プロセス・レビュー文化・ドキュメント体制を整えたい",
					en: "Strengthening delivery processes, review culture, and documentation so work reliably ships",
				},
				{
					ja: "開発組織や事業チームへ AI 活用を根づかせ、自走できる状態をつくりたい",
					en: "Embedding practical AI workflows so teams gain lasting autonomy and speed",
				},
			],
			deliverables: [
				{
					ja: "定例伴走（隔週 / 月次など）＋ チャットでの随時壁打ち・意思決定サポート",
					en: "Regular sync sessions plus async chat support for ongoing strategic & technical decisions",
				},
				{
					ja: "デリバリーを見据えた設計レビュー、外注ベンダー連携・見積もり妥当性の検証",
					en: "Delivery-oriented architecture reviews, vendor alignment, and scope/estimate validation",
				},
				{
					ja: "チームが自走し続けるための開発ガイドライン・AI ワークフロー定着支援",
					en: "Actionable team guidelines and hands-on support for sustaining AI-assisted workflows",
				},
			],
			tags: ["IT 顧問", "意思決定伴走", "Architecture", "Delivery / DX"],
		},
		{
			id: "ai-workshop",
			num: "03 // AI WORKSHOPS",
			title: {
				ja: "Claude Code などの AI 勉強会",
				en: "Claude Code & AI Workshops",
			},
			summary: {
				ja: "流行のツール紹介で終わらせず、「日々のどんな負担を AI に任せると本当に楽になるか」を起点にした実践型ハンズオン。Claude Code・MCP・ワークフロー設計を、明日から現場で使える状態まで伴走します。",
				en: "Practical, hands-on workshops anchored in where AI genuinely reduces friction — helping teams adopt Claude Code, MCP, and repeatable workflows they actually use the next day.",
			},
			recommendedFor: [
				{
					ja: "Claude Code などの AI ツールを導入したが、個人差が大きくチーム全体で楽になっていない",
					en: "Teams that adopted Claude Code or AI tools but haven't yet seen consistent team-wide relief",
				},
				{
					ja: "実務に近い業務やリポジトリを題材に、どこに AI を使うのが最適かをライブで体感したい",
					en: "Preferring live demos on realistic workflows to see where AI delivers real leverage",
				},
				{
					ja: "単発の座学で終わらせず、CLAUDE.md・MCP・運用ルールとして現場へ定着させたい",
					en: "Turning a workshop into durable habits through CLAUDE.md, MCP, and shared team norms",
				},
			],
			deliverables: [
				{
					ja: "現場の課題・スタックに合わせたカスタムハンズオン（基礎〜並列開発・MCP 連携）",
					en: "Tailored hands-on curriculum aligned with your real workflows and stack",
				},
				{
					ja: "「AI に任せる領域／人が判断すべき領域」を見極める実践フレームワークの共有",
					en: "Practical framing for deciding what to delegate to AI and where human judgment matters",
				},
				{
					ja: "勉強会後の Q&A・チーム向け運用ガイドライン叩き台と定着フォロー",
					en: "Interactive Q&A, starter team guidelines, and follow-up for lasting adoption",
				},
			],
			tags: ["Claude Code", "MCP", "AI 活用定着", "Hands-on"],
		},
	] as readonly WorkOffering[],
	steps: [
		{
			step: "01",
			title: {
				ja: "目的と現在地をフラットに話す",
				en: "Align on Goals & Reality",
			},
			description: {
				ja: "「システムを作るべきかまだ分からない」「AI で楽にしたいが何から始めればいいか迷っている」段階から大歓迎。実現したい未来と現場の制約を一緒に整理します。",
				en: "Even if you aren't sure whether software or AI is the right answer yet, we start by clarifying what you want to achieve and the realities on the ground.",
			},
		},
		{
			step: "02",
			title: {
				ja: "最適解の検討とデリバリー設計",
				en: "Optimal Path & Delivery Plan",
			},
			description: {
				ja: "目的・現場・コストをベースに「本当にそれが最適か」を比較検討。開発・顧問・勉強会、あるいは作らない工夫も含め、最短で価値が届く進め方をご提案します。",
				en: "We compare approaches objectively — dev, advisory, workshops, or simpler process tweaks — and align on the most effective path to real outcomes.",
			},
		},
		{
			step: "03",
			title: {
				ja: "小さく届け、自走できるまで伴走",
				en: "Deliver Early & Partner Through",
			},
			description: {
				ja: "動く形や実践を小さく速く届けて現場で検証し、対話しながら軌道修正。仕組みが根づき、自分たちで前に進める自由が残る状態まで並走します。",
				en: "We ship small, validate with real usage, and adapt side-by-side — ensuring habits and tools stick so you stay free to move forward independently.",
			},
		},
	] as readonly EngagementStep[],
} as const;
