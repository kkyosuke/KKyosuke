/**
 * External CSP-safe client script generator for the playful 404 recovery page.
 * Served at `/not-found.js?v=<hash>` with zero inline script execution.
 */

import { ARCADE_LAUNCH_MESSAGE, OPEN_ARCADE_EVENT } from "./playful-script";

function renderNotFoundShellCommandsJs(): string {
	return `
	var shellOut = document.getElementById("nf-shell-output");
	var shellForm = document.getElementById("nf-shell-form");
	var shellInput = document.getElementById("nf-shell-input");
	if (!shellOut || !shellForm || !shellInput) return;

	var fortunesJa = [
		"「作らない判断」がいちばん速いシステム開発になることもある。",
		"404 は失敗じゃない。まだ誰も歩いていないブランチにいるだけだ。",
		"Vim から抜け出せない夜は、open / と打てば朝が来る。",
		"usagi は並列 worktree で走る。迷子になってもキャッシュは綺麗。",
		"システムと AI の力で、ヒトを楽に、もっと自由に。"
	];
	var fortunesEn = [
		"Sometimes deciding NOT to build is the fastest engineering move.",
		"404 is not failure — you just checked out an unexplored branch.",
		"Stuck in Vim at midnight? Type 'open /' to find the exit.",
		"usagi runs parallel worktrees cleanly — even when a route goes missing.",
		"Freeing people through systems and AI, so more dreams become real."
	];

	function isSafeInternalPath(target) {
		return /^\\/(?!\\/)[a-zA-Z0-9._~/-]*(?:\\?lang=(?:ja|en))?$/.test(target);
	}

	function appendLine(text, toneClass) {
		var div = document.createElement("div");
		div.className = "nf-log-line" + (toneClass ? " " + toneClass : "");
		div.textContent = text;
		shellOut.appendChild(div);
		shellOut.scrollTop = shellOut.scrollHeight;
	}

	function runShellCommand(raw) {
		var cmd = String(raw || "").trim();
		if (!cmd) return;
		appendLine("guest@kyosuke.dev:~$ " + cmd, "nf-tone-green");
		var lower = cmd.toLowerCase();
		var en = document.documentElement.getAttribute("data-lang") === "en";

		if (lower === "help" || lower === "?") {
			appendLine("Commands: ls, whoami, pwd, fortune, usagi, tora, arcade (play/game), :q!, open /products, clear", "nf-tone-muted");
		} else if (lower === "ls" || lower === "ls -la") {
			appendLine("drwxr-xr-x  /          (home hub)");
			appendLine("drwxr-xr-x  /about     (mission, philosophy, career)");
			appendLine("drwxr-xr-x  /products  (ADeT X, Tenpla, AI Pal, usagi, tora, gutara arcade)");
			appendLine("drwxr-xr-x  /work      (delivery partnership, IT advisory, AI workshops)", "nf-tone-green");
			appendLine("drwxr-xr-x  /docs      (Jiku playbook & MCP sync)", "nf-tone-cyan");
		} else if (lower === "whoami") {
			appendLine(en ? "curious_explorer (welcome! -> kyosuke / @kkyosuke, Tokyo)" : "curious_explorer（ようこそ！ → kyosuke / @kkyosuke, Tokyo）", "nf-tone-cyan");
		} else if (lower === "pwd") {
			appendLine("/dev/null/404 (detached from main)", "nf-tone-amber");
		} else if (lower === "usagi") {
			appendLine("🐇 usagi: 3 parallel worktrees running smoothly — except this URL.", "nf-tone-green");
		} else if (lower === "tora") {
			appendLine("🐯 tora: AWS SSO token valid, but Route 404 is not in this account.", "nf-tone-amber");
		} else if (lower === "fortune") {
			var pool = en ? fortunesEn : fortunesJa;
			appendLine("✨ " + pool[Math.floor(Math.random() * pool.length)], "nf-tone-amber");
		} else if (lower === ":q" || lower === ":q!" || lower === ":wq" || lower === "exit") {
			appendLine(en ? "E37: Even :q! cannot close a browser tab — try 'play' or 'open /work' ;)" : "E37: ここは Vim の世界です。脱出するには play で遊ぶか open /work へ進んでください ;)", "nf-tone-amber");
		} else if (lower.indexOf("sudo rm") === 0) {
			appendLine(en ? "Nice try! Cloudflare Workers deploys are immutable." : "Nice try! Cloudflare Workers は不変デプロイなので消せません。", "nf-tone-danger");
		} else if (lower.indexOf("sudo") === 0) {
			appendLine("Okay. 🥪 (Permission granted for curiosity)", "nf-tone-green");
		} else if (lower === "arcade" || lower === ":arcade" || lower === "play" || lower === "game") {
			appendLine(${JSON.stringify(ARCADE_LAUNCH_MESSAGE)}, "nf-tone-amber");
			document.dispatchEvent(new Event("${OPEN_ARCADE_EVENT}"));
		} else if (lower === "clear") {
			shellOut.textContent = "";
		} else if (lower.indexOf("open ") === 0 || lower.indexOf("cd ") === 0) {
			var target = cmd.split(/\\s+/)[1] || "/";
			if (isSafeInternalPath(target)) {
				appendLine("→ Navigating to " + target + " ...", "nf-tone-green");
				window.location.href = target;
			} else {
				appendLine("kyosuke-sh: invalid internal path: " + target, "nf-tone-danger");
			}
		} else {
			appendLine("kyosuke-sh: command not found: " + cmd + " — try 'help' or 'play'", "nf-tone-danger");
		}
	}`;
}

function renderNotFoundBindingsJs(): string {
	return `
	shellForm.addEventListener("submit", function (event) {
		event.preventDefault();
		runShellCommand(shellInput.value);
		shellInput.value = "";
	});
	document.querySelectorAll("[data-nf-cmd]").forEach(function (btn) {
		btn.addEventListener("click", function () {
			runShellCommand(btn.getAttribute("data-nf-cmd"));
		});
	});`;
}

export function buildNotFoundClientJs(): string {
	return `(function () {\n${renderNotFoundShellCommandsJs()}\n${renderNotFoundBindingsJs()}\n})();\n`;
}
