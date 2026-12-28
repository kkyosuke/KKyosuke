import type { LocalizedText } from "../../../shared/lang";
import { DEFAULT_MCP_DOMAIN, DEFAULT_SITE_DOMAIN } from "../../../shared/url";
import {
	ACCELHACK_URL,
	CONTACT_EMAIL,
	CONTACT_PAGE_PATH,
	PERSONAL_BRAND_NAME,
	PRIVACY_PATH,
	SECURITY_PATH,
	TERMS_PATH,
} from "../config/constants";

type LegalDocumentId = "terms" | "privacy" | "security";

export interface LegalSection {
	id: string;
	num: string;
	title: LocalizedText;
	paragraphs: readonly LocalizedText[];
	bullets?: readonly LocalizedText[];
}

/**
 * Extension point for future service-specific terms or privacy addenda.
 * Add entries to SERVICE_ADDENDA when an individual service requires rules
 * that supplement or override the shared KYOSUKE FACTORY policies.
 */
export interface ServicePolicyAddendum {
	serviceId: string;
	serviceName: LocalizedText;
	appliesTo: readonly ("terms" | "privacy")[];
	summary: LocalizedText;
	effectiveDate: string;
	href?: string;
	external?: boolean;
}

export interface LegalDocument {
	id: LegalDocumentId;
	path: string;
	bufferName: string;
	modeLabel: "LEGAL" | "SECURITY";
	eyebrow: string;
	title: LocalizedText;
	shortTitle: LocalizedText;
	description: LocalizedText;
	summary: LocalizedText;
	lastUpdated: string;
	governingLanguageNote: LocalizedText;
	sections: readonly LegalSection[];
}

export const LEGAL_LAST_UPDATED = "2026-12-28";

export const LEGAL_OPERATOR = {
	tradeName: PERSONAL_BRAND_NAME,
	representative: {
		ja: "kyosuke（@kkyosuke）",
		en: "kyosuke (@kkyosuke)",
	} satisfies LocalizedText,
	contactEmail: CONTACT_EMAIL,
	contactPagePath: CONTACT_PAGE_PATH,
	accelhackName: {
		ja: "株式会社AccelHack",
		en: "AccelHack Inc.",
	} satisfies LocalizedText,
	accelhackUrl: ACCELHACK_URL,
} as const;

export const LEGAL_SERVICE_SCOPE = {
	personalSummary: {
		ja: `${PERSONAL_BRAND_NAME} が個人名義で企画・開発・運営する Web サービス、アプリケーション、ツール、API / MCP、ゲームその他の関連サービス全般（今後新たに提供されるサービスを含みます）。`,
		en: `All web services, applications, tools, APIs / MCP servers, games, and related offerings operated independently under ${PERSONAL_BRAND_NAME}, including future releases.`,
	} satisfies LocalizedText,
	personalExamples: [
		{
			ja: `${DEFAULT_SITE_DOMAIN}（ポートフォリオ・ドキュメント・お問い合わせ窓口）`,
			en: `${DEFAULT_SITE_DOMAIN} (homepage, engineering handbook, and contact portal)`,
		},
		{
			ja: `${DEFAULT_MCP_DOMAIN}（Remote Dev MCP サーバー）`,
			en: `${DEFAULT_MCP_DOMAIN} (Remote Dev MCP server)`,
		},
		{
			ja: "TAKA（鷹）、gutara arcade その他の個人提供サービス・アプリ",
			en: "TAKA, gutara arcade, and other personal web services or apps",
		},
		{
			ja: "usagi・tora などの個人公開 OSS（各リポジトリ記載の OSS ライセンスが優先）",
			en: "Personal open-source projects such as usagi and tora (governed primarily by each repository's OSS license)",
		},
	] as readonly LocalizedText[],
	corporateSummary: {
		ja: "株式会社AccelHack が提供する法人サービス（ADeT X・Tenpla・AI Pal 等）は運営主体が異なります。各サービスの公式利用規約・プライバシーポリシーおよびサポート窓口をご確認ください。",
		en: "Corporate services provided by AccelHack Inc. (such as ADeT X, Tenpla, and AI Pal) are operated by a separate legal entity and are governed by their own official terms, privacy policies, and support channels.",
	} satisfies LocalizedText,
	addendaNotice: {
		ja: "特定のサービスに固有の条件・ガイドライン・特約が設けられる場合は、該当サービス内の案内または本サイトのサービス別特約セクションに掲載し、共通規定と矛盾する箇所については個別規定が優先して適用されます。",
		en: "When an individual service establishes specific terms, guidelines, or addenda, they will be posted within that service or in the service-specific addenda section here and take precedence over these general terms where they conflict.",
	} satisfies LocalizedText,
} as const;

/**
 * Service-specific overrides/addenda. Keep empty until a service publishes
 * supplemental terms; views automatically render entries added here.
 */
export const SERVICE_ADDENDA: readonly ServicePolicyAddendum[] = [];

export const TERMS_DOC: LegalDocument = {
	id: "terms",
	path: TERMS_PATH,
	bufferName: "legal/terms.md",
	modeLabel: "LEGAL",
	eyebrow: `TERMS OF SERVICE // ${PERSONAL_BRAND_NAME}`,
	title: {
		ja: "各種サービス利用規約",
		en: "Terms of Service",
	},
	shortTitle: {
		ja: "利用規約",
		en: "Terms",
	},
	description: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種 Web サービス・アプリ・ツール・API / MCP 等の共通利用規約です。`,
		en: `General Terms of Service for web services, apps, tools, and APIs / MCP offerings operated by ${PERSONAL_BRAND_NAME}.`,
	},
	summary: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種サービス全般に適用される共通の利用条件、禁止事項、知的財産権、免責事項および準拠法を定めています。`,
		en: `General conditions of use, prohibited conduct, intellectual property, disclaimers, and governing law for services operated by ${PERSONAL_BRAND_NAME}.`,
	},
	lastUpdated: LEGAL_LAST_UPDATED,
	governingLanguageNote: {
		ja: "本規約は日本語版を正本とします。英語版は利用者の便宜のために提供する参考訳であり、両者の間に相違がある場合は日本語版が優先されます。",
		en: "The Japanese version of these Terms is the legally binding original. This English translation is provided for reference only; in the event of any discrepancy, the Japanese version prevails.",
	},
	sections: [
		{
			id: "scope",
			num: "01",
			title: {
				ja: "適用範囲と運営主体",
				en: "Scope & Operator",
			},
			paragraphs: [
				{
					ja: `本利用規約（以下「本規約」）は、屋号 ${PERSONAL_BRAND_NAME}（以下「当方」）が個人事業として提供する各種 Web サービス、アプリケーション、開発者ツール、API / MCP サーバー、ゲームその他の関連サービス（本サイト ${DEFAULT_SITE_DOMAIN} および今後新たに提供されるサービスを含み、以下総称して「本サービス」）の利用条件を定めるものです。`,
					en: `These Terms of Service ("Terms") govern your access to and use of web services, applications, developer tools, APIs / MCP servers, games, and related services (including ${DEFAULT_SITE_DOMAIN} and future releases, collectively the "Services") operated independently under the trade name ${PERSONAL_BRAND_NAME} ("Operator").`,
				},
				{
					ja: "個別のサービスにおいて、本規約と異なる特約・ガイドライン・注意事項等が別途定められている場合、それらは本規約の一部を構成するものとし、本規約の内容と矛盾する箇所については個別規定が優先して適用されます。",
					en: "If an individual Service publishes supplemental terms, guidelines, or notices, those terms form part of these Terms and prevail over these general Terms to the extent of any conflict.",
				},
				{
					ja: "オープンソースソフトウェア（OSS）として公開されているツール・リポジトリの利用については、各リポジトリに明示されたオープンソースライセンスが優先して適用されます。また、株式会社AccelHack が提供する法人サービス（ADeT X・Tenpla・AI Pal 等）は運営主体が異なり、本規約の対象外です。",
					en: "Open-source repositories published by the Operator are governed primarily by their respective OSS licenses. Corporate services operated by AccelHack Inc. (such as ADeT X, Tenpla, and AI Pal) are operated by a separate entity and are outside the scope of these Terms.",
				},
			],
		},
		{
			id: "agreement",
			num: "02",
			title: {
				ja: "本規約への同意",
				en: "Acceptance of Terms",
			},
			paragraphs: [
				{
					ja: "利用者は、本規約に同意のうえ本サービスを利用するものとします。利用者が本サービスにアクセスまたは利用を開始した時点で、本規約に有効に同意したものとみなします。",
					en: "By accessing or using any of the Services, you agree to be bound by these Terms.",
				},
				{
					ja: "未成年者が本サービスを利用する場合は、必要に応じて親権者その他の法定代理人の同意を得たうえで利用するものとします。",
					en: "If you are a minor under applicable law, you must obtain consent from a parent or legal guardian where required before using the Services.",
				},
			],
		},
		{
			id: "usage-conditions",
			num: "03",
			title: {
				ja: "利用環境および個別機能の利用条件",
				en: "Environment & Service-Specific Conditions",
			},
			paragraphs: [
				{
					ja: "本サービスの利用に必要な端末、ソフトウェア、通信回線その他の利用環境は、利用者の責任と負担において準備・維持するものとします。",
					en: "You are responsible for providing and maintaining the devices, software, and network connection required to access the Services.",
				},
				{
					ja: "サービスごとに認証情報、設定データ、利用上限、または個別の利用条件が設けられる場合、利用者は当該サービス上の案内・仕様に従って適切に管理および利用するものとします。",
					en: "Where an individual Service provides credentials, configuration, usage limits, or service-specific conditions, you agree to manage and use them in accordance with the guidance published in that Service.",
				},
			],
		},
		{
			id: "prohibited",
			num: "04",
			title: {
				ja: "禁止事項",
				en: "Prohibited Conduct",
			},
			paragraphs: [
				{
					ja: "利用者は、本サービスの利用にあたり、以下のいずれかに該当する行為または該当するおそれのある行為を行ってはなりません。",
					en: "When using the Services, you must not engage in (or attempt to engage in) any of the following:",
				},
			],
			bullets: [
				{
					ja: "法令、裁判所の判決・決定・命令、または公序良俗に違反する行為",
					en: "Violating applicable laws, regulations, court orders, or public order and morals",
				},
				{
					ja: "当方または第三者の知的財産権、プライバシー、名誉、信用その他の権利・利益を侵害する行為",
					en: "Infringing the intellectual property, privacy, reputation, or other rights of the Operator or third parties",
				},
				{
					ja: "サーバー・ネットワーク・API 等へ過度な負荷をかける行為、不正アクセス、脆弱性の悪用、その他本サービスの運営を妨害する行為（善意の脆弱性報告はセキュリティポリシーに従ってください）",
					en: "Placing excessive load on servers, networks, or APIs, unauthorized access, exploiting vulnerabilities, or otherwise disrupting the Services (good-faith vulnerability reports should follow our Security Policy)",
				},
				{
					ja: "スパム送信、なりすまし、自動ツールの濫用、虚偽情報の送信など、本サービスの趣旨に反する不正利用",
					en: "Spamming, impersonation, abusive automation, submitting false information, or other misuse contrary to the purpose of the Services",
				},
				{
					ja: "その他、当方が合理的根拠に基づき不適切と判断する行為",
					en: "Any other conduct reasonably deemed inappropriate by the Operator",
				},
			],
		},
		{
			id: "intellectual-property",
			num: "05",
			title: {
				ja: "知的財産権および利用者データ",
				en: "Intellectual Property & User Content",
			},
			paragraphs: [
				{
					ja: "本サービスを構成するプログラム、デザイン、文章、画像、商標、ロゴ等に関する著作権その他の知的財産権は、当方または正当な権利者に帰属します（明示的に OSS ライセンスが付与されている部分を除きます）。",
					en: "All intellectual property rights in the Services — including code, design, text, graphics, and branding — belong to the Operator or rightful licensors, except where explicitly released under an open-source license.",
				},
				{
					ja: "利用者が本サービスを通じて入力・送信・保存等したデータがある場合、当該データの権利は原則として利用者に帰属します。当方は、本サービスの提供・維持・障害対応・改善およびお問い合わせ対応に必要な範囲で当該データを取り扱うことができるものとします。",
					en: "Where you submit, input, or store content through the Services, you retain your rights in that content. You grant the Operator permission to handle such content solely to the extent necessary to provide, maintain, troubleshoot, and improve the Services or respond to your inquiries.",
				},
			],
		},
		{
			id: "third-party",
			num: "06",
			title: {
				ja: "外部サービスの利用",
				en: "Third-Party Services",
			},
			paragraphs: [
				{
					ja: "本サービスの一部機能は、クラウドインフラ、外部 API その他の第三者サービスと連携またはそれらを利用して提供される場合があります。外部サービスの仕様変更、障害、提供終了等に起因する本サービスの制約や損害について、当方は責任を負いません。",
					en: "Certain features of the Services may rely on or integrate with cloud infrastructure, external APIs, or other third-party services. The Operator is not responsible for limitations, outages, changes, or damages resulting from such third-party services.",
				},
			],
		},
		{
			id: "changes-and-suspension",
			num: "07",
			title: {
				ja: "サービスの変更・中断・終了および利用制限",
				en: "Changes, Suspension & Termination",
			},
			paragraphs: [
				{
					ja: "当方は、保守点検、障害対応、外部サービスの仕様変更、運営上の判断その他やむを得ない事由により、利用者への事前通知なく本サービスの全部または一部の内容を変更し、または提供を中断・終了することができるものとします。",
					en: "The Operator may modify, suspend, or discontinue all or part of any Service without prior notice due to maintenance, incidents, third-party changes, or operational reasons.",
				},
				{
					ja: "利用者が本規約に違反した場合、またはセキュリティ・運営上の安全確保のために必要と判断した場合、当方は事前通知なく当該利用者による本サービスの利用を制限または停止することができます。",
					en: "If you violate these Terms or if necessary to protect the security or operation of the Services, the Operator may restrict or suspend your access without prior notice.",
				},
			],
		},
		{
			id: "disclaimer",
			num: "08",
			title: {
				ja: "非保証および免責事項",
				en: "No Warranty & Limitation of Liability",
			},
			paragraphs: [
				{
					ja: "本サービスは現状有姿（AS IS）で提供されます。当方は、本サービスに事実上または法律上の瑕疵（安全性、信頼性、正確性、完全性、有効性、特定目的への適合性、セキュリティ上の欠陥、エラーやバグ、権利侵害等を含みます）がないことについて、明示的にも黙示的にも保証しません。",
					en: 'The Services are provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, whether express or implied, including merchantability, fitness for a particular purpose, accuracy, availability, or non-infringement.',
				},
				{
					ja: "当方は、当方の故意または重過失による場合を除き、本サービスの利用または利用不能に起因して利用者に生じたあらゆる損害（逸失利益、データ消失、間接損害を含みます）について一切の責任を負いません。なお、消費者契約法その他の強行法規により本免責の全部または一部が制限される場合は、当該法令の許容する最大限の範囲において当方の責任を制限する（法令上認められる最小限の範囲において責任を負う）ものとします。",
					en: "Except in cases of willful misconduct or gross negligence by the Operator, the Operator shall not be liable for any damages (including lost profits, data loss, or indirect damages) arising from the use of or inability to use the Services. Where mandatory consumer protection laws restrict this limitation, liability is limited to the maximum extent permitted by law.",
				},
			],
		},
		{
			id: "amendments",
			num: "09",
			title: {
				ja: "本規約の変更",
				en: "Amendments to These Terms",
			},
			paragraphs: [
				{
					ja: "当方は、法令の改正、サービス内容の変更その他の必要に応じて、本規約を変更できるものとします。変更後の本規約は、本ページへの掲載その他適切な方法で周知し、効力発生日以降に利用者が本サービスを利用した場合は変更後の規約に同意したものとみなします。",
					en: "The Operator may revise these Terms as needed due to legal changes or Service updates. Revised Terms will be posted on this page or communicated appropriately, and continued use of the Services after the effective date constitutes acceptance.",
				},
			],
		},
		{
			id: "governing-law",
			num: "10",
			title: {
				ja: "準拠法・裁判管轄およびお問い合わせ",
				en: "Governing Law, Jurisdiction & Contact",
			},
			paragraphs: [
				{
					ja: "本規約の解釈および適用には日本法を準拠法とします。本サービスに関して当方と利用者の間に紛争が生じた場合は、東京地方裁判所を第一審の専属的合意管轄裁判所とします。",
					en: "These Terms are governed by and construed in accordance with the laws of Japan. Any disputes arising out of or relating to the Services shall be subject to the exclusive jurisdiction of the Tokyo District Court in the first instance.",
				},
				{
					ja: `本規約に関するご質問は、${CONTACT_EMAIL} または本サイトのお問い合わせフォームよりご連絡ください。`,
					en: `If you have questions regarding these Terms, please contact ${CONTACT_EMAIL} or use the contact form on this site.`,
				},
			],
		},
	],
};

export const PRIVACY_DOC: LegalDocument = {
	id: "privacy",
	path: PRIVACY_PATH,
	bufferName: "legal/privacy.md",
	modeLabel: "LEGAL",
	eyebrow: `PRIVACY POLICY // ${PERSONAL_BRAND_NAME}`,
	title: {
		ja: "プライバシーポリシー",
		en: "Privacy Policy",
	},
	shortTitle: {
		ja: "プライバシーポリシー",
		en: "Privacy",
	},
	description: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種サービスおよびお問い合わせ窓口における、利用者情報・個人情報の取り扱い方針です。`,
		en: `How ${PERSONAL_BRAND_NAME} handles user data and personal information across its services and contact channels.`,
	},
	summary: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種サービスおよびお問い合わせ窓口で取得し得る情報の種類、利用目的、外部委託・送信、安全管理、開示・削除請求窓口を定めています。`,
		en: `Explains what information may be collected across ${PERSONAL_BRAND_NAME} services and contact forms, how it is used, infrastructure/third-party handling, safeguards, and deletion or access requests.`,
	},
	lastUpdated: LEGAL_LAST_UPDATED,
	governingLanguageNote: {
		ja: "本プライバシーポリシーは日本語版を正本とします。英語版は参考訳であり、相違がある場合は日本語版が優先されます。",
		en: "The Japanese version of this Privacy Policy is the authoritative text. This English version is provided for convenience; in case of discrepancy, the Japanese version prevails.",
	},
	sections: [
		{
			id: "scope",
			num: "01",
			title: {
				ja: "基本方針と適用範囲",
				en: "Policy & Scope",
			},
			paragraphs: [
				{
					ja: `屋号 ${PERSONAL_BRAND_NAME}（以下「当方」）は、個人情報の保護に関する法律（個人情報保護法）その他関係法令を遵守し、利用者の個人情報および利用者情報を適切に取り扱います。`,
					en: `${PERSONAL_BRAND_NAME} ("Operator") respects your privacy and handles personal and user information in compliance with Japan's Act on the Protection of Personal Information (APPI) and other applicable laws.`,
				},
				{
					ja: `本ポリシーは、当方が提供する各種 Web サービス、アプリケーション、ツール、API / MCP、ゲームおよび本サイト ${DEFAULT_SITE_DOMAIN} 全般（今後提供される個人サービスを含みます）に適用されます。個別サービスに固有のプライバシー規定や特約がある場合は、当該個別規定が優先されます。`,
					en: `This Policy applies across web services, applications, tools, APIs / MCP servers, games, and ${DEFAULT_SITE_DOMAIN} operated under ${PERSONAL_BRAND_NAME}, including future releases. Where an individual service publishes supplemental privacy terms, those terms take precedence.`,
				},
				{
					ja: "なお、株式会社AccelHack が提供する法人サービス（ADeT X・Tenpla・AI Pal 等）は運営主体が異なるため、各サービスの公式プライバシーポリシーをご確認ください。",
					en: "Corporate services operated by AccelHack Inc. (such as ADeT X, Tenpla, and AI Pal) are governed by AccelHack Inc.'s own privacy policies.",
				},
			],
		},
		{
			id: "collected-info",
			num: "02",
			title: {
				ja: "取得し得る情報",
				en: "Information We May Collect",
			},
			paragraphs: [
				{
					ja: "当方は、利用するサービスや機能に応じて、以下の情報を適正な手段により取得する場合があります（すべてのサービスですべての項目を取得するものではありません）。",
					en: "Depending on the specific Service or feature you use, the Operator may collect the following categories of information (not every Service collects all categories):",
				},
			],
			bullets: [
				{
					ja: "お問い合わせ・サポート・脆弱性報告等でご提供いただく情報（お名前、メールアドレス、任意の電話番号、対象サービス、ご相談・報告内容等）",
					en: "Information you submit when contacting us for inquiries, support, or security reports (such as name, email address, optional phone number, selected service, and message)",
				},
				{
					ja: "各サービスの機能利用にあたり、利用者が任意に入力・設定・保存する情報",
					en: "Information you voluntarily enter, configure, or save when using features of a specific Service",
				},
				{
					ja: "アクセス・運用に関する技術情報（IP アドレス、ブラウザ・端末情報、アクセス日時、参照元 URL、エラーログ、不正アクセスやスパム防止のための検証情報等）",
					en: "Technical and operational data (such as IP address, browser/device metadata, request timestamps, referrer, error logs, and anti-abuse or bot-verification signals)",
				},
				{
					ja: "表示言語・テーマ・設定保持等のためにブラウザに保存されるデータ（Cookie、localStorage 等）",
					en: "Browser-side storage data (such as cookies or localStorage) used to preserve preferences like language, color scheme, or session state",
				},
			],
		},
		{
			id: "purpose",
			num: "03",
			title: {
				ja: "情報の利用目的",
				en: "Purpose of Use",
			},
			paragraphs: [
				{
					ja: "取得した情報は、以下の目的の範囲内で利用します。",
					en: "Collected information is used strictly within the following purposes:",
				},
			],
			bullets: [
				{
					ja: "本サービスの提供、維持、動作保証、障害調査および品質改善のため",
					en: "Providing, operating, troubleshooting, and improving the Services",
				},
				{
					ja: "お問い合わせ、お仕事のご相談、サポート依頼および脆弱性報告への確認・返信・対応のため",
					en: "Reviewing and responding to inquiries, business consultations, support requests, and vulnerability reports",
				},
				{
					ja: "不正アクセス、スパム送信、規約違反の防止その他セキュリティ確保のため",
					en: "Preventing unauthorized access, spam, and terms violations, and maintaining security",
				},
				{
					ja: "重要なお知らせや規約・ポリシー改定のご案内、および法令・公的要請への対応のため",
					en: "Communicating important notices or policy updates, and complying with legal obligations",
				},
			],
		},
		{
			id: "third-party",
			num: "04",
			title: {
				ja: "第三者提供および外部サービス・委託先の利用",
				en: "Third-Party Sharing & Service Providers",
			},
			paragraphs: [
				{
					ja: "当方は、利用者の個人情報を第三者へ販売しません。また、法令に基づく場合や利用者の同意がある場合を除き、個人データを第三者へ提供しません。",
					en: "The Operator does not sell your personal information and will not disclose personal data to third parties except with your consent or as required by law.",
				},
				{
					ja: "本サービスの配信、ホスティング、メール送信、スパム対策、機能提供等のため、クラウド基盤（例：Cloudflare 等）や外部サービスプロバイダへ必要な範囲で処理を委託、または技術情報を送信する場合があります。外部サービスにおける情報の取り扱いは、各事業者のプライバシーポリシーに従います。",
					en: "To host, deliver, secure, and operate the Services (including email delivery and anti-abuse protection), the Operator may entrust processing or transmit technical information to cloud infrastructure and external service providers (such as Cloudflare). Such providers handle information under their respective privacy policies.",
				},
			],
		},
		{
			id: "security",
			num: "05",
			title: {
				ja: "安全管理措置と保存期間",
				en: "Security Safeguards & Retention",
			},
			paragraphs: [
				{
					ja: "当方は、取り扱う情報の漏えい、滅失または毀損を防止するため、通信の暗号化（HTTPS）、アクセス制御、最小権限での鍵管理など、合理的な安全管理措置を講じます。",
					en: "The Operator implements reasonable technical and organizational safeguards — including HTTPS encryption, access controls, and least-privilege credential management — to protect information against unauthorized access, loss, or alteration.",
				},
				{
					ja: "取得した情報は、利用目的の達成に必要な期間または法令で定められた期間に限り保持し、不要となった情報は合理的な方法で削除または匿名化します。",
					en: "Information is retained only for as long as needed to fulfill the purposes described above or as required by law, after which it is deleted or anonymized.",
				},
			],
		},
		{
			id: "cookies",
			num: "06",
			title: {
				ja: "Cookie・ローカルストレージ等の利用",
				en: "Cookies & Local Storage",
			},
			paragraphs: [
				{
					ja: `本サイト（${DEFAULT_SITE_DOMAIN}）および各種サービスでは、表示言語やカラーテーマの記憶、機能状態の保持、セキュリティ確保等のために Cookie やブラウザの localStorage 等を利用する場合があります。`,
					en: `${DEFAULT_SITE_DOMAIN} and other Services may use cookies or browser localStorage to remember display language, color themes, feature state, or security settings.`,
				},
				{
					ja: "利用者はブラウザの設定によりこれらを無効化・削除できますが、その場合、一部の設定保持や機能が正常に動作しないことがあります。",
					en: "You may disable or clear cookies and local storage via your browser settings, though some preferences or features may not function as intended.",
				},
			],
		},
		{
			id: "user-rights",
			num: "07",
			title: {
				ja: "開示・訂正・利用停止・削除等のご請求",
				en: "Access, Correction & Deletion Requests",
			},
			paragraphs: [
				{
					ja: "利用者は、当方が保有するご自身の情報について、法令に基づき開示、訂正、追加、削除または利用停止等を請求することができます。",
					en: "You may request access to, correction of, suspension of use, or deletion of personal information held by the Operator in accordance with applicable law.",
				},
				{
					ja: `ご請求の際は、対象のサービス名とご要望内容を明記のうえ、${CONTACT_EMAIL} または本サイトのお問い合わせフォームよりご連絡ください。ご本人確認のうえ、合理的な期間内に対応します。`,
					en: `To submit a request, please specify the relevant Service and details via ${CONTACT_EMAIL} or the contact form on this site. After verifying your identity, we will respond within a reasonable timeframe.`,
				},
			],
		},
		{
			id: "changes",
			num: "08",
			title: {
				ja: "プライバシーポリシーの変更",
				en: "Changes to This Policy",
			},
			paragraphs: [
				{
					ja: "当方は、法令改正や提供サービスの拡充・変更に応じて本ポリシーを随時改定することがあります。改定後のポリシーは、本ページに掲載した時点（または別途定める効力発生日）より効力を生じます。",
					en: "The Operator may update this Policy from time to time to reflect legal changes or updates to the Services. Changes take effect when posted on this page (or on a stated effective date).",
				},
			],
		},
		{
			id: "contact",
			num: "09",
			title: {
				ja: "お問い合わせ窓口",
				en: "Contact",
			},
			paragraphs: [
				{
					ja: `個人情報の取り扱いに関するご質問・ご相談・削除請求等は、${PERSONAL_BRAND_NAME}（${CONTACT_EMAIL}）または本サイトのお問い合わせフォームよりご連絡ください。`,
					en: `For privacy inquiries or data requests, please contact ${PERSONAL_BRAND_NAME} at ${CONTACT_EMAIL} or via the contact form on this site.`,
				},
			],
		},
	],
};

export const SECURITY_DOC: LegalDocument = {
	id: "security",
	path: SECURITY_PATH,
	bufferName: "legal/security.md",
	modeLabel: "SECURITY",
	eyebrow: `SECURITY POLICY // ${PERSONAL_BRAND_NAME}`,
	title: {
		ja: "セキュリティ・脆弱性報告ポリシー",
		en: "Security & Vulnerability Disclosure Policy",
	},
	shortTitle: {
		ja: "セキュリティ",
		en: "Security",
	},
	description: {
		ja: `${PERSONAL_BRAND_NAME} が運営するサービス・MCP・OSS に関する脆弱性報告窓口と協調的開示ガイドラインです。`,
		en: `Vulnerability reporting channel, scope, and coordinated disclosure guidelines for ${PERSONAL_BRAND_NAME} services, MCP, and OSS.`,
	},
	summary: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種サービス・ドメイン・公開 OSS におけるセキュリティ問題の報告方法、善意の検証ガイドライン、および RFC 9116 準拠 security.txt の案内です。`,
		en: `How to report security issues across ${PERSONAL_BRAND_NAME} services, domains, and open-source repositories, along with good-faith research guidelines and our RFC 9116 security.txt.`,
	},
	lastUpdated: LEGAL_LAST_UPDATED,
	governingLanguageNote: {
		ja: "脆弱性のご報告は日本語・英語のどちらでも受け付けています。公開 Issue や SNS 等での事前公開は控え、下記窓口へ直接ご連絡ください。",
		en: "Security reports are welcome in either Japanese or English. Please contact us privately via the channel below rather than opening a public issue or posting on social media.",
	},
	sections: [
		{
			id: "scope",
			num: "01",
			title: {
				ja: "対象範囲",
				en: "Scope",
			},
			paragraphs: [
				{
					ja: `本ポリシーは、${PERSONAL_BRAND_NAME} が個人名義で運営する Web サービス・ドメイン（${DEFAULT_SITE_DOMAIN}・${DEFAULT_MCP_DOMAIN} 等）、個人提供アプリ、および個人公開 OSS リポジトリ（usagi・tora・KKyosuke 等）を対象とします。`,
					en: `This policy covers web services and domains operated independently by ${PERSONAL_BRAND_NAME} (such as ${DEFAULT_SITE_DOMAIN} and ${DEFAULT_MCP_DOMAIN}), personal apps, and personal open-source repositories (such as usagi, tora, and KKyosuke).`,
				},
				{
					ja: "株式会社AccelHack が運営する法人サービス・インフラに関するセキュリティ問題は、株式会社AccelHack 側の公式窓口へご連絡ください。",
					en: "Security issues concerning corporate services or infrastructure operated by AccelHack Inc. should be reported through AccelHack Inc.'s official channels.",
				},
			],
		},
		{
			id: "how-to-report",
			num: "02",
			title: {
				ja: "脆弱性の報告方法",
				en: "How to Report a Vulnerability",
			},
			paragraphs: [
				{
					ja: `セキュリティ上の懸念や脆弱性を発見された場合は、${CONTACT_EMAIL} 宛てのメール（または GitHub リポジトリで Private Vulnerability Reporting が有効な場合は同機能）よりご報告ください。`,
					en: `If you discover a security vulnerability, please email ${CONTACT_EMAIL} (or use GitHub Private Vulnerability Reporting where enabled on the repository).`,
				},
				{
					ja: "迅速な調査のため、可能な範囲で以下の情報を含めていただけると助かります。",
					en: "To help us triage quickly, please include the following details where possible:",
				},
			],
			bullets: [
				{
					ja: "対象のサービス名、URL、エンドポイントまたはリポジトリ・バージョン",
					en: "Affected service, URL, endpoint, or repository/version",
				},
				{
					ja: "再現手順および想定される影響の概要（可能な場合は最小限の PoC やログ）",
					en: "Steps to reproduce and summary of potential impact (minimal PoC or sanitized logs if helpful)",
				},
				{
					ja: "修正案や緩和策に関するご提案（任意）",
					en: "Suggested remediation or mitigation (optional)",
				},
			],
		},
		{
			id: "guidelines",
			num: "03",
			title: {
				ja: "善意の検証ガイドライン",
				en: "Good-Faith Research Guidelines",
			},
			paragraphs: [
				{
					ja: "善意に基づく検証および協調的開示を歓迎します。検証の際は以下の事項をお守りください。",
					en: "We appreciate good-faith security research and coordinated disclosure. Please observe the following boundaries during testing:",
				},
			],
			bullets: [
				{
					ja: "他の利用者のデータ閲覧・改ざん・削除・持ち出しを行わないこと",
					en: "Do not access, modify, delete, or exfiltrate other users' data",
				},
				{
					ja: "DoS / DDoS、過度な自動スキャン、スパム送信などサービス可用性を損なうテストを行わないこと",
					en: "Do not perform denial-of-service testing, aggressive automated scanning, or spam submissions",
				},
				{
					ja: "修正完了および適切な調整が済むまで、詳細を第三者へ公開しないこと",
					en: "Keep vulnerability details confidential until remediation is complete and coordinated",
				},
			],
		},
		{
			id: "response",
			num: "04",
			title: {
				ja: "対応方針と報奨金について",
				en: "Response Process & Bug Bounty",
			},
			paragraphs: [
				{
					ja: "ご報告を受領後、内容を確認のうえ再現調査・修正対応を進めます。個人運営のため即時応答を保証するものではありませんが、誠実に対応いたします。",
					en: "After receiving a report, we will review, investigate, and prioritize remediation. Because these services are operated independently, response times are best-effort, but every valid report is taken seriously.",
				},
				{
					ja: "現時点で金銭的なバグバウンティ（報奨金）プログラムは設けていません。あらかじめご了承ください。",
					en: "Please note that we do not currently offer a paid bug bounty program.",
				},
			],
		},
	],
};

export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
	TERMS_DOC,
	PRIVACY_DOC,
	SECURITY_DOC,
] as const;

export function getServiceAddendaFor(
	docId: "terms" | "privacy",
	addenda: readonly ServicePolicyAddendum[] = SERVICE_ADDENDA,
): readonly ServicePolicyAddendum[] {
	return addenda.filter((item) => item.appliesTo.includes(docId));
}
