# kyosuke-dev (Homepage & Docs Reader)

`kyosuke.dev` で配信する kyosuke の個人ホームページおよび開発規約・環境構築メモリーダーです。
GitHub Pages から Cloudflare Workers へ移行し、Jiku 単一正本（`docs/**/*.jiku`・`setup/mac.jiku`・`installation/*.jiku`）から `tools/jiku/` でビルド時プリレンダリングした HTML / CSS / ランタイム JS を開発支援リモート MCP（`service/mcp`）と単一ソースで共有しています。

## ルート一覧

- `/` — バイリンガル（JA / EN）トップハブ（プロフィール・6サービス一覧プレビュー・お仕事メニュー・開発規約）
- `/about` — ミッション・フィロソフィー・3つのスタンス・取り組み（Vision in Action）・経歴（Career）・レイヤ別 Capabilities・お問い合わせフォーム・連絡先
- `/products` & `/products/:slug` — サービス・制作物一覧＆詳細（自社 AccelHack：`ADeT X`・`Tenpla`・`AI Pal`／個人開発：`usagi`・`tora`・`gutara arcade`）＋ Remote MCP / その他 OSS
- `/work` — 最適解検討とデリバリー伴走（検討軸・伴走型開発・IT顧問・Claude Code などの AI 勉強会）＋お問い合わせフォーム・連絡先
- `/contact` — `/work#contact` へのショートカットリダイレクト
- `POST /api/contact` — お問い合わせフォーム送信 API（Cloudflare Email Service `send_email` バインディング経由で配信）
- `/legal` — 個人屋号 `KYOSUKE FACTORY` の法務・ポリシー・運営情報ハブ（株式会社AccelHack 法人サービスとの区分明記）
- `/terms` — `KYOSUKE FACTORY` 提供の各種サービス共通利用規約（サービス別特約拡張対応）
- `/privacy` — `KYOSUKE FACTORY` プライバシーポリシー（お問い合わせ・各種サービス共通）
- `/security` & `/.well-known/security.txt` — セキュリティ・脆弱性報告ポリシーおよび RFC 9116 準拠 `security.txt`（`/security.txt` から 301 リダイレクト）
- `/docs` — Engineering Handbook & Playbook インデックス（MCP 連携ガイド付き）
- `/playbook` — `/docs#playbook` へのショートカットリダイレクト
- `/docs/:lang/:slug` — Jiku レンダラーで描画された開発プレイブック・規約リーダー（`ja` / `en` × `workflow` / `directory-structure` / `quality-and-testing` / `ci-cd-and-security` / `implementation` / `documentation` / `commit` / `issue` / `pull-request` / `review`）
- `/docs/setup/:slug` — 環境構築メモリーダー（`mac` / `neovim` / `nvm` / `firebase`）
- `/jiku.css`, `/jiku-runtime.js` — ドキュメントリーダー用 Jiku 公式スタイル・インタラクティブランタイム（コンテンツハッシュによる長期キャッシュ）
- `/.well-known/agent-skills/*`, `/.well-known/skills/*` — Agent Skills Discovery（RFC v0.2.0 `.tar.gz`＋SHA-256 ダイジェストおよび v0.1.0 互換）配信エンドポイント（`npx skills add https://kyosuke.dev` 対応）
- `/health` — ヘルスチェック
- `/:lang`, `/:lang/`, `/:lang/playbook/:slug(.html|.md|.jiku)`, `/:lang/code/:slug(.html|.md|.jiku)`, `/:lang/rules/:slug(.html|.md|.jiku)`, `/setup/:slug` — 旧 URL からの 301 互換リダイレクト

プロフィール・サービス・お仕事メニュー・法務/セキュリティポリシーを更新する場合は `src/data/profile.ts`・`src/data/products.ts`・`src/data/work.ts`・`src/data/legal.ts` を編集してください。ドキュメントを更新した場合は `tools/jiku/` で `bun run generate` を実行してプリレンダリング成果物を同期してください。

## ローカル開発

```bash
bun install
bun run dev
# または Cloudflare Workers 互換ランタイムで起動
bun run dev:wrangler
```

テスト・型チェック・Lint・ミューテーションテスト:

```bash
bun test
bun run test:unit
bun run test:scenario
bun run test:e2e
bun run test:mutation
bun run build
bun run check
```

## デプロイ（Cloudflare Workers）

### GitHub Actions による自動デプロイ

`main` ブランチへの push（または Actions の `workflow_dispatch`）で `.github/workflows/web-ci.yml` がテスト通過後に自動デプロイします。
事前にリポジトリの **Settings → Environments → `homepage`** に以下を登録してください。

- `CLOUDFLARE_API_TOKEN`（Environment secrets：Workers デプロイ用 API トークン）
- `CLOUDFLARE_ACCOUNT_ID`（Environment secrets または variables：Cloudflare アカウント ID）

### 手動デプロイ

```bash
bun run deploy:prod
```

## GitHub Pages からのカスタムドメイン切替手順

1. 先に Worker (`kyosuke-dev`) を Cloudflare Workers へデプロイし、`*.workers.dev` で動作を確認する。
2. Cloudflare Dashboard の DNS Records から、旧 GitHub Pages 向けの `kyosuke.dev` レコード（A / AAAA / CNAME）を削除する。
3. Cloudflare Dashboard の **Workers & Pages → `kyosuke-dev` → Settings → Domains & Routes → Add → Custom domain** で `kyosuke.dev` を割り当てる。
4. https://kyosuke.dev/ の表示を確認後、GitHub リポジトリの **Settings → Pages** で GitHub Pages を無効化する。

## お問い合わせメール（Cloudflare Email Routing）

公開窓口アドレス `contact@kyosuke.dev` は [Cloudflare Email Routing](https://developers.cloudflare.com/email-routing/)（受信転送専用）で運用しています。

1. Cloudflare Dashboard → `kyosuke.dev` → **Email → Email Routing** を有効化し、MX レコードを追加する。
2. 既存の SPF（`TXT`）レコードが `v=spf1 -all` のまま残っている場合、RFC 7208 上 `v=spf1` レコードの重複は不可で Email Routing と競合するため、`v=spf1 include:_spf.mx.cloudflare.net -all` へ統合する。
3. **Destination addresses** に転送先メールアドレスを登録して認証する（個人の転送先アドレスは公開リポジトリへ記載しない）。
4. **Routing rules** で `contact@kyosuke.dev` → 認証済み転送先アドレスの転送ルールを作成する。

> 将来的に `contact@kyosuke.dev` から直接返信したい場合は、`_dmarc.kyosuke.dev` が厳格設定（`p=reject; adkim=s; aspf=s`）のため、独自ドメインの DKIM 署名に対応した外部送信専用 SMTP（Email Routing と共存可）を利用するか、メールホスティング（iCloud+ / Google Workspace 等）へ移行してください（メールホスティングへ移行する場合は MX レコード自体を Email Routing から切り替える必要があります）。

## お問い合わせフォーム（Cloudflare Email Service）

`/work#contact` と `/about#contact` に埋め込んだお問い合わせフォーム（対象サービス・名前・メール・任意電話番号・要件）は、`POST /api/contact` から [Cloudflare Email Service Workers API](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/)（`wrangler.toml` の `[[send_email]]` バインディング `EMAIL`）経由で配信します。

TAKA のようなサービスからリンクする場合は `/about?service=taka#contact` で対象サービスを初期選択できます。値は `src/config/contact-services.ts` にある公開カテゴリの ID に限り、不明な値や指定なしは「一般・その他」を表示します。問い合わせ時に変更した選択をメールに記載します。名前・メールなどはリンクのクエリに含めないでください。

1. Cloudflare Dashboard → **Compute → Email Service → Email Sending** を開き、`kyosuke.dev` を **Onboard Domain** する（`cf-bounce.kyosuke.dev` の MX / SPF / DKIM が自動追加されます）。
2. **送信先（`CONTACT_RECIPIENT_EMAIL`）の設定**:
   - **Workers Free プラン**: 送信先はアカウントで認証済みの Destination Address に限定されるため、Workers Secret に転送先メールアドレスを設定します（公開リポジトリには記載しません）：
     ```bash
     bun x wrangler secret put CONTACT_RECIPIENT_EMAIL
     ```
   - **Workers Paid プラン**: `CONTACT_RECIPIENT_EMAIL` を未設定のままにすると `contact@kyosuke.dev` 宛てへ送信されます（または `CONTACT_RECIPIENT_EMAIL` で任意の送信先を上書き可能）。
   - 送信元は既定で `From: contact@kyosuke.dev`（必要時は `CONTACT_SENDER_EMAIL` で上書き可）・`Reply-To: フォーム入力者のメールアドレス` で届くため、メールクライアントからそのまま返信できます。
3. **Cloudflare Turnstile（任意）**: 標準の Honeypot・Origin 検証に加えて Turnstile を有効にする場合は、以下 2 つを Workers 環境変数 / Secret に設定してください（両方設定した場合のみ自動で有効化されます）：
   - `TURNSTILE_SITE_KEY`（公開サイトキー）
   - `TURNSTILE_SECRET_KEY`（秘密キー、`wrangler secret put` 推奨）
