# kyosuke-dev (Homepage & Docs Reader)

`kyosuke.dev` で配信する kyosuke の個人ホームページおよび開発規約・環境構築メモリーダーです。
GitHub Pages から Cloudflare Workers へ移行し、Jiku 単一正本（`docs/**/*.jiku`・`setup/mac.jiku`・`installation/*.jiku`）から `tools/jiku/` でビルド時プリレンダリングした HTML / CSS / ランタイム JS を Personal Remote MCP（`service/mcp`）と単一ソースで共有しています。

## ルート一覧

- `/` — バイリンガル（JA / EN）トップハブ（プロフィール・6サービス一覧プレビュー・お仕事メニュー・開発規約）
- `/about` — ミッション・フィロソフィー・3つのスタンス・取り組み（Vision in Action）・レイヤ別 Capabilities・連絡先
- `/products` & `/products/:slug` — サービス・制作物一覧＆詳細（自社 AccelHack：`ADeT X`・`Tenpla`・`AI Pal`／個人開発：`usagi`・`tora`・`gutara arcade`）＋ Personal MCP / その他 OSS
- `/work` — 最適解検討とデリバリー伴走（検討軸・伴走型開発・IT顧問・Claude Code などの AI 勉強会）＋連絡先
- `/docs` — Engineering Handbook & Playbook インデックス（Personal MCP 連携ガイド付き）
- `/playbook` — `/docs#playbook` へのショートカットリダイレクト
- `/docs/:lang/:slug` — Jiku レンダラーで描画された開発プレイブック・規約リーダー（`ja` / `en` × `workflow` / `directory-structure` / `quality-and-testing` / `ci-cd-and-security` / `implementation` / `documentation` / `commit` / `issue` / `pull-request` / `review`）
- `/docs/setup/:slug` — 環境構築メモリーダー（`mac` / `neovim` / `nvm` / `firebase`）
- `/jiku.css`, `/jiku-runtime.js` — ドキュメントリーダー用 Jiku 公式スタイル・インタラクティブランタイム（コンテンツハッシュによる長期キャッシュ）
- `/health` — ヘルスチェック
- `/:lang`, `/:lang/`, `/:lang/playbook/:slug(.html|.md|.jiku)`, `/:lang/code/:slug(.html|.md|.jiku)`, `/:lang/rules/:slug(.html|.md|.jiku)`, `/setup/:slug` — 旧 URL からの 301 互換リダイレクト

プロフィール・サービス・お仕事メニューを更新する場合は `src/data/profile.ts`・`src/data/products.ts`・`src/data/work.ts` を編集してください。ドキュメントを更新した場合は `tools/jiku/` で `bun run generate` を実行してプリレンダリング成果物を同期してください。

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
