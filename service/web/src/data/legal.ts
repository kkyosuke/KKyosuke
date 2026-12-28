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
 * Extension point for future service-specific addenda.
 * Rendered only when at least one matching entry is added here.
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
	title: LocalizedText;
	shortTitle: LocalizedText;
	description: LocalizedText;
	lastUpdated: string;
	footnote: LocalizedText;
	sections: readonly LegalSection[];
}

export const LEGAL_LAST_UPDATED = "2026-12-28";

export const LEGAL_OPERATOR = {
	tradeName: PERSONAL_BRAND_NAME,
	representative: "kyosuke (@kkyosuke)",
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
		ja: `個人屋号 ${PERSONAL_BRAND_NAME} として提供する Web サービス・アプリ・ツール・API / MCP・ゲーム全般（${DEFAULT_SITE_DOMAIN}、${DEFAULT_MCP_DOMAIN}、TAKA（鷹）、gutara arcade、usagi / tora などの個人 OSS、今後追加されるサービスを含みます）。`,
		en: `All web services, apps, tools, APIs / MCP servers, games, and personal OSS operated under ${PERSONAL_BRAND_NAME} (including ${DEFAULT_SITE_DOMAIN}, ${DEFAULT_MCP_DOMAIN}, TAKA, gutara arcade, usagi / tora, and future releases).`,
	} satisfies LocalizedText,
	corporateSummary: {
		ja: "株式会社AccelHack が提供するサービス（ADeT X・Tenpla・AI Pal 等）は法人運営のため対象外です。各サービスの公式規約・プライバシーポリシーをご確認ください。",
		en: "Services provided by AccelHack Inc. (ADeT X, Tenpla, AI Pal, etc.) are operated by a separate corporate entity and are governed by their own official policies.",
	} satisfies LocalizedText,
} as const;

export const SERVICE_ADDENDA: readonly ServicePolicyAddendum[] = [];

export const TERMS_DOC: LegalDocument = {
	id: "terms",
	path: TERMS_PATH,
	bufferName: "legal/terms.md",
	modeLabel: "LEGAL",
	title: {
		ja: "利用規約",
		en: "Terms of Service",
	},
	shortTitle: {
		ja: "利用規約",
		en: "Terms",
	},
	description: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種サービスの共通利用規約です。`,
		en: `General Terms of Service for services operated by ${PERSONAL_BRAND_NAME}.`,
	},
	lastUpdated: LEGAL_LAST_UPDATED,
	footnote: {
		ja: "本規約は日本語版を正本とし、英語版は参考訳です。",
		en: "The Japanese version is the authoritative text; this English version is for reference.",
	},
	sections: [
		{
			id: "scope",
			num: "01",
			title: { ja: "適用範囲と運営者", en: "Scope & Operator" },
			paragraphs: [
				{
					ja: `本規約は、個人屋号 ${PERSONAL_BRAND_NAME}（以下「当方」）が提供する各種 Web サービス、アプリ、ツール、API / MCP、ゲーム等（本サイト ${DEFAULT_SITE_DOMAIN} および今後追加されるサービスを含み、以下「本サービス」）に共通して適用されます。`,
					en: `These Terms apply to web services, apps, tools, APIs / MCP servers, games, and related services (including ${DEFAULT_SITE_DOMAIN} and future releases, collectively the "Services") operated independently under ${PERSONAL_BRAND_NAME}.`,
				},
				{
					ja: "個別サービスに別の案内や特約がある場合はそちらを優先します。OSS として公開しているリポジトリは各リポジトリのライセンスが優先されます。また、株式会社AccelHack が提供する法人サービス（ADeT X・Tenpla・AI Pal 等）は別主体のため本規約の対象外です。",
					en: "Service-specific notices or addenda prevail where they differ, and open-source repositories are governed primarily by their respective OSS licenses. Corporate services operated by AccelHack Inc. (ADeT X, Tenpla, AI Pal, etc.) are outside the scope of these Terms.",
				},
			],
		},
		{
			id: "usage",
			num: "02",
			title: { ja: "ご利用にあたって", en: "Use of the Services" },
			paragraphs: [
				{
					ja: "本サービスを利用された時点で、本規約に同意いただいたものとみなします。利用に必要な端末や通信環境はご自身でご準備ください。",
					en: "By using the Services, you agree to these Terms. You are responsible for the devices and network environment needed to access them.",
				},
				{
					ja: "サービスによって個別の利用条件や認証・設定等が設けられている場合は、各サービスの案内に従ってご利用ください。",
					en: "Where an individual Service specifies its own conditions, credentials, or usage guidelines, please follow the instructions provided in that Service.",
				},
			],
		},
		{
			id: "prohibited",
			num: "03",
			title: { ja: "禁止事項", en: "Prohibited Conduct" },
			paragraphs: [
				{
					ja: "本サービスの利用にあたり、以下の行為はお控えください。",
					en: "Please do not engage in any of the following when using the Services:",
				},
			],
			bullets: [
				{
					ja: "法令または公序良俗に反する行為",
					en: "Violating applicable laws or public order",
				},
				{
					ja: "当方または第三者の権利・プライバシー・名誉を侵害する行為",
					en: "Infringing the rights, privacy, or reputation of the Operator or others",
				},
				{
					ja: "サーバーや API 等への過度な負荷、不正アクセス、脆弱性の悪用などの運営妨害",
					en: "Overloading servers or APIs, unauthorized access, exploiting vulnerabilities, or disrupting operations",
				},
				{
					ja: "スパム送信、なりすまし、その他本サービスの趣旨に反する不正利用",
					en: "Spamming, impersonation, or other misuse contrary to the purpose of the Services",
				},
			],
		},
		{
			id: "rights",
			num: "04",
			title: { ja: "権利の帰属", en: "Rights & User Data" },
			paragraphs: [
				{
					ja: "本サービスのプログラム・デザイン・文書等の権利は当方または正当な権利者に帰属します（OSS ライセンスが付与された部分を除きます）。",
					en: "Rights in the Services' code, design, and content belong to the Operator or rightful licensors, except where licensed as open source.",
				},
				{
					ja: "利用者が入力・送信したデータの権利は原則として利用者に帰属し、当方は本サービスの提供・改善およびお問い合わせ対応に必要な範囲でのみ取り扱います。",
					en: "You retain your rights in any data you input or submit; the Operator uses it only as needed to provide and improve the Services or respond to your inquiries.",
				},
			],
		},
		{
			id: "disclaimer",
			num: "05",
			title: {
				ja: "サービスの変更・終了と免責",
				en: "Changes, Availability & Disclaimer",
			},
			paragraphs: [
				{
					ja: "当方は、保守や運営上の都合により、予告なく本サービスの内容変更・中断・終了、または規約違反時の利用制限を行う場合があります。",
					en: "The Operator may update, suspend, or discontinue any Service without prior notice, or restrict access in case of a violation.",
				},
				{
					ja: "本サービスは現状のまま（AS IS）で提供され、正確性・完全性・継続性等を保証しません。当方の故意または重過失による場合を除き、本サービスの利用（連携する外部サービスの障害等を含みます）により生じた損害について当方は責任を負いません。なお、強行法規により免責が制限される場合は、法令の許容する最大限の範囲で当方の責任を制限します。",
					en: 'The Services are provided "AS IS" without warranties of accuracy, completeness, or uninterrupted availability. Except for willful misconduct or gross negligence, the Operator is not liable for damages arising from use of the Services (including third-party outages). Where mandatory laws apply, liability is limited to the maximum extent permitted by law.',
				},
			],
		},
		{
			id: "governing-law",
			num: "06",
			title: {
				ja: "規約の変更・準拠法・お問い合わせ",
				en: "Amendments, Governing Law & Contact",
			},
			paragraphs: [
				{
					ja: "本規約は必要に応じて改定し、本ページへの掲載をもって周知します。準拠法は日本法とし、紛争が生じた場合は東京地方裁判所を第一審の専属的合意管轄裁判所とします。",
					en: "These Terms may be updated as needed by posting revisions here. They are governed by the laws of Japan, with the Tokyo District Court as the exclusive court of first instance.",
				},
				{
					ja: `ご不明な点は ${CONTACT_EMAIL} または本サイトのお問い合わせフォームよりご連絡ください。`,
					en: `For questions, please reach out to ${CONTACT_EMAIL} or via the contact form on this site.`,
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
	title: {
		ja: "プライバシーポリシー",
		en: "Privacy Policy",
	},
	shortTitle: {
		ja: "プライバシー",
		en: "Privacy",
	},
	description: {
		ja: `${PERSONAL_BRAND_NAME} が提供する各種サービスおよびお問い合わせ窓口における情報の取り扱い方針です。`,
		en: `How ${PERSONAL_BRAND_NAME} handles user and contact information across its services.`,
	},
	lastUpdated: LEGAL_LAST_UPDATED,
	footnote: {
		ja: "本ポリシーは日本語版を正本とし、英語版は参考訳です。",
		en: "The Japanese version is the authoritative text; this English version is for reference.",
	},
	sections: [
		{
			id: "scope",
			num: "01",
			title: { ja: "適用範囲", en: "Scope" },
			paragraphs: [
				{
					ja: `本ポリシーは、個人屋号 ${PERSONAL_BRAND_NAME}（以下「当方」）が提供する各種サービスおよび本サイト（${DEFAULT_SITE_DOMAIN}）に共通して適用されます。個別サービスに別の定めがある場合はそちらを優先します。`,
					en: `This Policy applies across services and ${DEFAULT_SITE_DOMAIN} operated under ${PERSONAL_BRAND_NAME}. Service-specific privacy notices prevail where provided.`,
				},
				{
					ja: "株式会社AccelHack が提供する法人サービス（ADeT X・Tenpla・AI Pal 等）は別主体のため、各サービスの公式プライバシーポリシーをご確認ください。",
					en: "Corporate services provided by AccelHack Inc. (ADeT X, Tenpla, AI Pal, etc.) are governed by their own official privacy policies.",
				},
			],
		},
		{
			id: "collected-info",
			num: "02",
			title: { ja: "取得する情報", en: "Information We May Collect" },
			paragraphs: [
				{
					ja: "利用するサービスや機能に応じて、以下の情報を取得する場合があります（すべてのサービスですべてを取得するものではありません）。",
					en: "Depending on the Service or feature used, the following information may be collected:",
				},
			],
			bullets: [
				{
					ja: "お問い合わせ時にご入力いただく情報（お名前、メールアドレス、任意の電話番号、対象サービス、内容等）",
					en: "Details submitted through contact channels (name, email, optional phone number, service, and message)",
				},
				{
					ja: "各サービスの機能利用にあたり、利用者が任意に入力・設定する情報",
					en: "Information you voluntarily enter or configure while using a Service",
				},
				{
					ja: "アクセスログやエラーログ、不正アクセス・スパム防止のための技術情報（IP アドレス、ブラウザ情報等）",
					en: "Technical and operational data such as access/error logs, IP address, browser metadata, and anti-abuse signals",
				},
				{
					ja: "表示言語やテーマ設定などの保持に用いる Cookie・localStorage 等のブラウザ保存データ",
					en: "Browser storage data (such as cookies or localStorage) used to remember language, theme, or session preferences",
				},
			],
		},
		{
			id: "purpose",
			num: "03",
			title: { ja: "利用目的", en: "Purpose of Use" },
			paragraphs: [
				{
					ja: "取得した情報は、本サービスの提供・改善、お問い合わせや不具合報告への対応、不正利用の防止・セキュリティ確保、および必要なお知らせ・法令対応の範囲でのみ利用します。",
					en: "Collected information is used only to operate and improve the Services, respond to inquiries or bug reports, prevent abuse and maintain security, and comply with legal obligations.",
				},
			],
		},
		{
			id: "third-party",
			num: "04",
			title: {
				ja: "外部サービスの利用と第三者提供",
				en: "Third-Party Providers & Sharing",
			},
			paragraphs: [
				{
					ja: "個人情報を第三者へ販売したり、法令に基づく場合等を除き本人の同意なく提供することはありません。",
					en: "We do not sell personal information and do not share it with third parties without consent except as required by law.",
				},
				{
					ja: "ホスティング、メール送信、不正対策、機能提供等のために Cloudflare 等の外部インフラ・サービスを利用する場合があります。これらの事業者における取り扱いは各社のプライバシーポリシーに従います。",
					en: "External infrastructure and service providers (such as Cloudflare) may process technical or contact data as needed for hosting, email delivery, and security under their respective privacy policies.",
				},
			],
		},
		{
			id: "user-rights",
			num: "05",
			title: {
				ja: "安全管理と開示・削除のご請求",
				en: "Security & Access / Deletion Requests",
			},
			paragraphs: [
				{
					ja: "通信の暗号化やアクセス制限など合理的な安全管理を行い、不要になった情報は適切に削除します。Cookie や localStorage はブラウザ設定から無効化・削除できます。",
					en: "We apply reasonable safeguards such as HTTPS encryption and access controls, and delete data when no longer needed. You can clear or disable cookies and localStorage in your browser settings.",
				},
				{
					ja: `ご自身の情報の開示・訂正・削除等を希望される場合は、対象サービス名を添えて ${CONTACT_EMAIL} または本サイトのお問い合わせフォームよりご連絡ください。`,
					en: `To request access to, correction of, or deletion of your information, please email ${CONTACT_EMAIL} or use the contact form with the relevant Service name.`,
				},
			],
		},
		{
			id: "changes",
			num: "06",
			title: { ja: "改定とお問い合わせ", en: "Updates & Contact" },
			paragraphs: [
				{
					ja: `本ポリシーは必要に応じて改定し、本ページに掲載します。お問い合わせ窓口：${PERSONAL_BRAND_NAME}（${CONTACT_EMAIL}）または本サイトのお問い合わせフォーム。`,
					en: `This Policy may be updated as needed on this page. Contact: ${PERSONAL_BRAND_NAME} (${CONTACT_EMAIL}) or the site contact form.`,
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
	title: {
		ja: "セキュリティ報告について",
		en: "Security Policy",
	},
	shortTitle: {
		ja: "セキュリティ",
		en: "Security",
	},
	description: {
		ja: `${PERSONAL_BRAND_NAME} が運営するサービス・OSS のセキュリティ問題の連絡先です。`,
		en: `How to report security issues for ${PERSONAL_BRAND_NAME} services and OSS.`,
	},
	lastUpdated: LEGAL_LAST_UPDATED,
	footnote: {
		ja: "ご連絡は日本語・英語のどちらでも受け付けています。",
		en: "Reports are welcome in Japanese or English.",
	},
	sections: [
		{
			id: "scope",
			num: "01",
			title: { ja: "対象範囲", en: "Scope" },
			paragraphs: [
				{
					ja: `${PERSONAL_BRAND_NAME} が個人で運営するサイト・サービス（${DEFAULT_SITE_DOMAIN}・${DEFAULT_MCP_DOMAIN} 等）および個人公開 OSS が対象です。株式会社AccelHack 管轄のサービスは同社窓口へご連絡ください。`,
					en: `Covers sites, services (${DEFAULT_SITE_DOMAIN}, ${DEFAULT_MCP_DOMAIN}, etc.), and personal open-source repositories operated by ${PERSONAL_BRAND_NAME}. For AccelHack Inc. services, please contact AccelHack Inc. directly.`,
				},
			],
		},
		{
			id: "how-to-report",
			num: "02",
			title: { ja: "ご連絡方法", en: "How to Report" },
			paragraphs: [
				{
					ja: `セキュリティ上の問題を見つけられた場合は、公開 Issue や SNS での共有は控え、対象 URL や再現手順を添えて ${CONTACT_EMAIL}（または GitHub の Private Vulnerability Reporting）までご連絡ください。`,
					en: `If you find a security issue, please contact ${CONTACT_EMAIL} (or use GitHub Private Vulnerability Reporting where enabled) with the affected URL and reproduction steps instead of disclosing it publicly.`,
				},
			],
		},
		{
			id: "notes",
			num: "03",
			title: { ja: "お願いと対応について", en: "Guidelines & Response" },
			paragraphs: [
				{
					ja: "他者のデータへのアクセス・改ざん、過度な負荷テスト、修正前の詳細公開はご遠慮ください。個人運営のためベストエフォートでの調査・修正となり、報奨金プログラムは設けていません。",
					en: "Please avoid accessing or altering others' data, running heavy load/DoS tests, or disclosing details before a fix is ready. Because this is an independent operation, responses are best-effort and no paid bug bounty is offered.",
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
