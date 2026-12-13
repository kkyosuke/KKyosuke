import type { ExecutionContext, MessageBatch } from "@cloudflare/workers-types";
import { Hono } from "hono";
import type { SlackEdgeAppEnv } from "slack-cloudflare-workers";
import type { CustomAppEnv } from "./src/config/env";
import { resolveEnv } from "./src/config/env";
import { SettingsManager } from "./src/config/settings";
import { queueHandler } from "./src/handlers/queue";
import { createSlackApp } from "./src/handlers/slack";
import { webApp } from "./src/handlers/web";
import { githubApp } from "./src/handlers/webhook";

export const app = new Hono<{ Bindings: CustomAppEnv }>();

// APIの実行時間を測定しログに出力するミドルウェア
app.use("*", async (c, next) => {
	const start = Date.now();
	await next();
	const ms = Date.now() - start;
	const seconds = ms / 1000;
	console.log(
		`[Execution Time] ${c.req.method} ${c.req.url} - ${seconds}s (${ms}ms)`,
	);
});

// ホームページ・ドキュメントリーダー
app.route("/", webApp);

// GitHub関連のエンドポイント
app.route("/github", githubApp);

export default {
	async fetch(
		request: Request,
		env: SlackEdgeAppEnv,
		ctx: ExecutionContext,
	): Promise<Response> {
		const url = new URL(request.url);

		const appEnv = resolveEnv(env);

		// SlackからのリクエストはSlackAppで処理する
		if (url.pathname.startsWith("/slack")) {
			const settings = new SettingsManager(appEnv);
			const logLevel = await settings.getLogLevel();
			appEnv.SLACK_LOGGING_LEVEL =
				logLevel.toUpperCase() as SlackEdgeAppEnv["SLACK_LOGGING_LEVEL"];

			const slackApp = createSlackApp(appEnv);
			return await slackApp.run(request, ctx);
		}

		// それ以外はHonoで処理する
		return await app.fetch(request, appEnv, ctx);
	},
	async queue(
		batch: MessageBatch<import("./src/jobs/github/queue").ReviewQueueMessage>,
		env: Partial<CustomAppEnv>,
	): Promise<void> {
		const appEnv = resolveEnv(env);
		await queueHandler(batch, appEnv);
	},
};
