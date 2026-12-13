/**
 * External CSP-safe client script generator for the playful 404 recovery page.
 * Served at `/not-found.js?v=<hash>` with zero inline script execution.
 */

function renderNotFoundGameStateJs(): string {
	return `
	var uCanvas = document.getElementById("nf-game-canvas");
	var uBox = document.getElementById("nf-game-box");
	var uScoreEl = document.getElementById("nf-game-score");
	var uBestEl = document.getElementById("nf-game-best");
	var uMsgEl = document.getElementById("nf-game-msg");
	var uToggleBtn = document.getElementById("nf-toggle-game");
	var uCloseBtn = document.getElementById("nf-game-close");
	var uJumpBtn = document.getElementById("nf-game-jump");
	var uCtx = uCanvas && uCanvas.getContext ? uCanvas.getContext("2d") : null;
	var reducedMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	var uRaf = null;
	var uBest = 0;
	var uState = null;

	try {
		var savedBest = Number(localStorage.getItem("kyosuke-404-usagi-best") || "0");
		if (Number.isFinite(savedBest) && savedBest > 0) uBest = Math.floor(savedBest);
	} catch (_) {}
	if (uBestEl) uBestEl.textContent = String(uBest).padStart(3, "0");

	function isEn() {
		return document.documentElement.getAttribute("data-lang") === "en";
	}

	function stopUsagiRunner() {
		if (uRaf) {
			cancelAnimationFrame(uRaf);
			uRaf = null;
		}
	}

	function drawStaticUsagiScene(message) {
		if (!uCtx || !uCanvas) return;
		uCtx.clearRect(0, 0, uCanvas.width, uCanvas.height);
		uCtx.strokeStyle = "rgba(87,197,150,0.35)";
		uCtx.lineWidth = 1.5;
		uCtx.beginPath();
		uCtx.moveTo(0, 128);
		uCtx.lineTo(uCanvas.width, 128);
		uCtx.stroke();
		uCtx.fillStyle = "#57c596";
		uCtx.font = "bold 22px ui-monospace, monospace";
		uCtx.fillText("🐇", 54, 124);
		uCtx.fillStyle = "#a1a69f";
		uCtx.font = "13px ui-monospace, monospace";
		uCtx.fillText(message, 110, 82);
	}`;
}

function renderNotFoundGameLoopJs(): string {
	return `
	function drawUsagiFrame() {
		if (!uState || !uCtx || !uCanvas) return;
		uCtx.clearRect(0, 0, uCanvas.width, uCanvas.height);
		uCtx.strokeStyle = "rgba(87,197,150,0.35)";
		uCtx.lineWidth = 1.5;
		uCtx.beginPath();
		uCtx.moveTo(0, 128);
		uCtx.lineTo(uCanvas.width, 128);
		uCtx.stroke();
		uCtx.fillStyle = "rgba(234,232,225,0.08)";
		for (var gx = 20; gx < uCanvas.width; gx += 40) uCtx.fillRect(gx, 136, 4, 2);
		if (uState.running) {
			uState.vy += 0.62;
			uState.y += uState.vy;
			if (uState.y > uState.ground) { uState.y = uState.ground; uState.vy = 0; }
			uState.score += 1;
			uState.speed = Math.min(9.5, 4.8 + uState.score * 0.0022);
			uState.spawnTick -= 1;
			if (uState.spawnTick <= 0) {
				var lbl = uState.labels[Math.floor(Math.random() * uState.labels.length)];
				uState.obstacles.push({ x: uCanvas.width + 10, w: lbl.length * 10 + 16, h: 24, label: lbl });
				uState.spawnTick = Math.max(46, Math.floor(82 - uState.speed * 3 + Math.random() * 40));
			}
			for (var i = uState.obstacles.length - 1; i >= 0; i--) {
				var ob = uState.obstacles[i];
				ob.x -= uState.speed;
				if (ob.x + ob.w < 0) uState.obstacles.splice(i, 1);
				if (ob.x < 88 && ob.x + ob.w > 54 && uState.y + 18 > 104) {
					uState.running = false;
					var finalScore = Math.floor(uState.score / 5);
					if (finalScore > uBest) {
						uBest = finalScore;
						try { localStorage.setItem("kyosuke-404-usagi-best", String(uBest)); } catch (_) {}
					}
					if (uBestEl) uBestEl.textContent = String(uBest).padStart(3, "0");
					if (uMsgEl) {
						uMsgEl.textContent = isEn()
							? "Hit " + ob.label + "! Score " + finalScore + " — Click or press Space to retry"
							: ob.label + " に衝突！ Score " + finalScore + " — クリック / Space でリトライ";
					}
				}
			}
			if (uScoreEl) uScoreEl.textContent = String(Math.floor(uState.score / 5)).padStart(3, "0");
		}
		uCtx.fillStyle = "#57c596";
		uCtx.font = "bold 22px ui-monospace, monospace";
		uCtx.fillText("🐇", 54, uState.y + 16);
		uState.obstacles.forEach(function (ob) {
			uCtx.fillStyle = "rgba(224,108,117,0.18)";
			uCtx.strokeStyle = "#e06c75";
			uCtx.lineWidth = 1.5;
			uCtx.fillRect(ob.x, 104, ob.w, ob.h);
			uCtx.strokeRect(ob.x, 104, ob.w, ob.h);
			uCtx.fillStyle = "#eae8e1";
			uCtx.font = "bold 12px ui-monospace, monospace";
			uCtx.fillText(ob.label, ob.x + 8, 120);
		});
		if (uState.running) uRaf = requestAnimationFrame(drawUsagiFrame);
	}

	function startUsagiRunner() {
		if (!uBox) return;
		uBox.removeAttribute("hidden");
		if (uToggleBtn) uToggleBtn.setAttribute("aria-expanded", "true");
		if (shellInput && typeof shellInput.blur === "function") shellInput.blur();
		stopUsagiRunner();
		if (reducedMotion) {
			var reducedMsg = isEn()
				? "Reduced motion enabled — Usagi is resting safely at camp."
				: "prefers-reduced-motion が有効なため、うさぎは安全に休憩中です。";
			drawStaticUsagiScene(reducedMsg);
			if (uMsgEl) uMsgEl.textContent = reducedMsg;
			return;
		}
		uState = { running: true, y: 108, vy: 0, ground: 108, score: 0, speed: 4.8, obstacles: [], spawnTick: 40, labels: ["404", "null", "NaN", "ERR", "HEAD"] };
		if (uMsgEl) uMsgEl.textContent = isEn() ? "RUNNING — Press Space / ArrowUp or click to jump!" : "RUNNING — Space / ↑ / クリックでジャンプ！";
		uRaf = requestAnimationFrame(drawUsagiFrame);
	}

	function jumpUsagi() {
		if (reducedMotion) return;
		if (!uState || !uState.running) { startUsagiRunner(); return; }
		if (uState.y >= uState.ground - 1) uState.vy = -10.5;
	}`;
}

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
		var en = isEn();

		if (lower === "help" || lower === "?") {
			appendLine("Commands: ls, whoami, pwd, fortune, usagi, tora, play, :q!, open /products, clear", "nf-tone-muted");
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
		} else if (lower === "play" || lower === "arcade" || lower === "game") {
			appendLine("🕹️ Launching USAGI RUN inside buffer...", "nf-tone-amber");
			startUsagiRunner();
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
	});
	function closeUsagiBox() {
		if (uBox) uBox.setAttribute("hidden", "");
		if (uToggleBtn) uToggleBtn.setAttribute("aria-expanded", "false");
		stopUsagiRunner();
	}
	if (uToggleBtn && uBox) {
		uToggleBtn.addEventListener("click", function () {
			if (uBox.hasAttribute("hidden")) startUsagiRunner();
			else closeUsagiBox();
		});
	}
	if (uCloseBtn) uCloseBtn.addEventListener("click", closeUsagiBox);
	if (uCanvas) uCanvas.addEventListener("click", jumpUsagi);
	if (uJumpBtn) uJumpBtn.addEventListener("click", jumpUsagi);
	document.addEventListener("keydown", function (event) {
		if (!uBox || uBox.hasAttribute("hidden")) return;
		var tag = document.activeElement ? document.activeElement.tagName : "";
		if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
		if (event.code === "Space" || event.key === "ArrowUp") {
			event.preventDefault();
			jumpUsagi();
		}
	});`;
}

export function buildNotFoundClientJs(): string {
	return `(function () {\n${renderNotFoundGameStateJs()}\n${renderNotFoundGameLoopJs()}\n${renderNotFoundShellCommandsJs()}\n${renderNotFoundBindingsJs()}\n})();\n`;
}
