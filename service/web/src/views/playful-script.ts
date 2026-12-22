/**
 * Modular client-side script generator for kyosuke.dev discoverable playful toys:
 * - Opt-in Web Audio tactile micro-sound synth (:sound, OFF by default)
 * - 5 curated Neovim colorschemes (:colorscheme / :cs)
 * - GUTARA ARCADE · USAGI RUN (:arcade, 4 pixel-art obstacle kinds + duck/fast-fall)
 * - Free-roaming 2D viewport companion (:usagi, perching, petting, toss & Shift+Click carrots)
 * - Living Hero interactive shell tab, clickable main branch status popover,
 *   Home docs filter, magnetic primary buttons, Konami code & console greeting.
 */

import { COLOR_SCHEME_THEMES } from "../config/constants";

export const OPEN_ARCADE_EVENT = "kyosuke:open-arcade";
export const ARCADE_LAUNCH_MESSAGE = "🕹️ Launching GUTARA ARCADE (USAGI RUN)...";

function renderSoundEngineJs(): string {
	return `
			var FORTUNES = [
				"Optimal framing beats frantic coding every single time.",
				"Make it easy for humans first; let systems carry the repetition.",
				"SSoT + mechanical guards turn discipline into quiet calm.",
				"Ship small, verify like production, enjoy the craft.",
				"Efficiency creates space — playfulness gives that space meaning."
			];
			var soundEnabled = false;
			var audioCtx = null;

			try {
				soundEnabled = localStorage.getItem("kyosuke-sound") === "on";
			} catch (_) {}

			function syncSoundLabels() {
				var label = soundEnabled ? "ON" : "OFF";
				var wkLabel = document.getElementById("wk-sound-label");
				if (wkLabel) {
					wkLabel.innerHTML = '<span data-i18n="ja">打鍵サウンド: ' + label + ' ♫</span><span data-i18n="en">Key sound: ' + label + " ♫</span>";
				}
				var arcSoundBtn = document.getElementById("arcade-sound-btn");
				if (arcSoundBtn) arcSoundBtn.textContent = "♫ sound: " + label;
				var branchSound = document.getElementById("branch-pop-sound");
				if (branchSound) branchSound.textContent = "sound: " + label + " (:sound)";
			}

			function playSound(kind) {
				if (!soundEnabled) return;
				var AC = window.AudioContext || window.webkitAudioContext;
				if (!AC) return;
				try {
					if (!audioCtx) audioCtx = new AC();
					if (audioCtx.state === "suspended") {
						var res = audioCtx.resume();
						if (res && typeof res.catch === "function") res.catch(function () {});
					}
					var t = audioCtx.currentTime;
					var osc = audioCtx.createOscillator();
					var gain = audioCtx.createGain();
					osc.connect(gain);
					gain.connect(audioCtx.destination);
					if (kind === "thock") {
						osc.type = "triangle"; osc.frequency.setValueAtTime(210, t); osc.frequency.exponentialRampToValueAtTime(84, t + 0.04);
						gain.gain.setValueAtTime(0.055, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
						osc.start(t); osc.stop(t + 0.05);
					} else if (kind === "jump") {
						osc.type = "square"; osc.frequency.setValueAtTime(300, t); osc.frequency.exponentialRampToValueAtTime(640, t + 0.09);
						gain.gain.setValueAtTime(0.04, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
						osc.start(t); osc.stop(t + 0.11);
					} else if (kind === "carrot") {
						osc.type = "sine"; osc.frequency.setValueAtTime(587, t); osc.frequency.setValueAtTime(880, t + 0.05);
						gain.gain.setValueAtTime(0.055, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
						osc.start(t); osc.stop(t + 0.15);
					} else if (kind === "hit") {
						osc.type = "sawtooth"; osc.frequency.setValueAtTime(175, t); osc.frequency.exponentialRampToValueAtTime(52, t + 0.18);
						gain.gain.setValueAtTime(0.06, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
						osc.start(t); osc.stop(t + 0.2);
					} else {
						osc.type = "sine"; osc.frequency.setValueAtTime(440, t); osc.frequency.setValueAtTime(659, t + 0.06);
						gain.gain.setValueAtTime(0.045, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
						osc.start(t); osc.stop(t + 0.17);
					}
				} catch (_) {}
			}

			function toggleSound(force) {
				soundEnabled = typeof force === "boolean" ? force : !soundEnabled;
				try { localStorage.setItem("kyosuke-sound", soundEnabled ? "on" : "off"); } catch (_) {}
				syncSoundLabels();
				if (soundEnabled) playSound("carrot");
				showVimEcho(soundEnabled ? "♫ tactile sound: ON (:sound to mute)" : "♫ tactile sound: OFF");
			}`;
}

function renderColorSchemesJs(): string {
	return `
			var hasOwn = Object.prototype.hasOwnProperty;
			var SCHEME_THEME = ${JSON.stringify(COLOR_SCHEME_THEMES)};
			var SCHEMES = Object.keys(SCHEME_THEME);
			var DARK_CANVAS_PALETTES = {
				"graphite-dark": { green: "#57c596", amber: "#e2a44d", cyan: "#7dbbc9", danger: "#e06c75", muted: "#7c847d" },
				"terminal-paper": { green: "#57c596", amber: "#e2a44d", cyan: "#7dbbc9", danger: "#e06c75", muted: "#8f968f" },
				"everforest": { green: "#a7c080", amber: "#dbbc7f", cyan: "#83c092", danger: "#e67e80", muted: "#7a8478" },
				"kanagawa": { green: "#98bb6c", amber: "#e6c384", cyan: "#7fb4ca", danger: "#e46876", muted: "#727169" },
				"amber-crt": { green: "#ffb84d", amber: "#ff8c38", cyan: "#e8c77b", danger: "#ff6b6b", muted: "#8c6f43" }
			};
			var rawInitScheme = document.documentElement.getAttribute("data-colorscheme");
			var currentScheme = rawInitScheme && hasOwn.call(SCHEME_THEME, rawInitScheme)
				? rawInitScheme
				: (document.documentElement.getAttribute("data-theme") === "light" ? "terminal-paper" : "graphite-dark");
			var cachedThemeColors = { green: "#57c596", amber: "#e2a44d", ink: "#eae8e1", isLight: false };
			var themeListeners = [];
			var transitionSeq = 0;

			function onThemeChange(fn) {
				if (typeof fn === "function") themeListeners.push(fn);
			}

			function refreshCachedThemeColors() {
				var cs = getComputedStyle(document.documentElement);
				var isLight = document.documentElement.getAttribute("data-theme") === "light";
				cachedThemeColors = {
					green: cs.getPropertyValue("--green").trim() || "#57c596",
					amber: cs.getPropertyValue("--amber").trim() || "#e2a44d",
					ink: isLight ? "#ffffff" : (cs.getPropertyValue("--ink").trim() || "#eae8e1"),
					isLight: isLight
				};
			}

			function getArcadePalette() {
				return hasOwn.call(DARK_CANVAS_PALETTES, currentScheme)
					? DARK_CANVAS_PALETTES[currentScheme]
					: DARK_CANVAS_PALETTES["graphite-dark"];
			}

			function applyColorScheme(name, announce, originX, originY) {
				var scheme = name && hasOwn.call(SCHEME_THEME, name) ? name : "graphite-dark";
				var theme = SCHEME_THEME[scheme];
				currentScheme = scheme;
				var apply = function () {
					document.documentElement.setAttribute("data-theme", theme);
					document.documentElement.setAttribute("data-colorscheme", scheme);
					refreshCachedThemeColors();
					var branchScheme = document.getElementById("branch-pop-scheme");
					if (branchScheme) branchScheme.textContent = scheme;
					themeListeners.forEach(function (fn) { fn(); });
					try {
						localStorage.setItem("kyosuke-theme", theme);
						localStorage.setItem("kyosuke-colorscheme", scheme);
					} catch (_) {}
				};
				if (document.startViewTransition && !prefersReducedMotion) {
					var seq = ++transitionSeq;
					var x = typeof originX === "number" ? originX : window.innerWidth * 0.5;
					var y = typeof originY === "number" ? originY : window.innerHeight * 0.5;
					var maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
					document.documentElement.style.setProperty("--ripple-x", x.toFixed(1) + "px");
					document.documentElement.style.setProperty("--ripple-y", y.toFixed(1) + "px");
					document.documentElement.style.setProperty("--ripple-r", Math.ceil(maxR) + "px");
					document.documentElement.setAttribute("data-transition", "theme");
					var vt = document.startViewTransition(apply);
					if (vt && vt.finished) {
						vt.finished.catch(function () {}).finally(function () {
							if (seq === transitionSeq) document.documentElement.removeAttribute("data-transition");
						});
					}
				} else {
					apply();
				}
				playSound("ripple");
				if (announce !== false) showVimEcho("colorscheme = " + scheme);
			}

			function cycleColorScheme(originX, originY) {
				var idx = SCHEMES.indexOf(currentScheme);
				applyColorScheme(SCHEMES[(idx + 1) % SCHEMES.length], true, originX, originY);
			}`;
}

function renderPixelSpritesJs(): string {
	return `
			function drawPixelUsagi(ctx, x, y, frame, bodyCol, earInner, opts) {
				var o = opts || {};
				var leg = (o.jumping || o.idle || o.sleeping || o.dragging) ? 0 : (Math.floor(frame / 5) % 2);
				var duck = Boolean(o.ducking);
				ctx.save();
				ctx.translate(Math.round(x), Math.round(y));
				if (o.outline) {
					ctx.fillStyle = "rgba(23, 27, 24, 0.72)";
					if (duck) { ctx.fillRect(-1, 5, 25, 13); ctx.fillRect(1, 2, 12, 4); }
					else { ctx.fillRect(-1, 2, 20, 15); ctx.fillRect(7, -7, 13, 12); ctx.fillRect(9, -16, 4, 10); ctx.fillRect(15, -16, 4, 10); }
				}
				ctx.fillStyle = bodyCol;
				if (duck) {
					ctx.fillRect(0, 6, 22, 10); ctx.fillRect(-4, 9, 4, 5); ctx.fillRect(2, 3, 10, 3);
					ctx.fillStyle = earInner; ctx.fillRect(4, 4, 6, 1);
					ctx.fillStyle = "#161a18"; ctx.fillRect(17, 9, 2, 2);
					ctx.fillStyle = bodyCol; ctx.fillRect(2, 16, 5, 4); ctx.fillRect(14, 16, 5, 4);
				} else {
					var earBob = o.sleeping ? 3 : 0;
					ctx.fillRect(0, 3, 18, 12); ctx.fillRect(-4, 7, 4, 5); ctx.fillRect(8, -6 + earBob, 11, 10);
					if (o.sleeping) {
						ctx.fillRect(5, -6, 9, 3); ctx.fillStyle = earInner; ctx.fillRect(6, -5, 6, 1);
					} else {
						ctx.fillRect(10, -15, 3, 9); ctx.fillRect(16, -15, 3, 9);
						ctx.fillStyle = earInner; ctx.fillRect(11, -13, 1, 6); ctx.fillRect(17, -13, 1, 6);
					}
					ctx.fillStyle = "#161a18";
					if (o.sleeping || o.blinking) ctx.fillRect(14, -2 + earBob, 4, 1);
					else ctx.fillRect(15, -3, 2, 2);
					ctx.fillStyle = bodyCol;
					if (o.dragging) { ctx.fillRect(2, 15, 3, 6); ctx.fillRect(13, 15, 3, 6); }
					else if (o.jumping) { ctx.fillRect(0, 14, 5, 4); ctx.fillRect(13, 13, 5, 4); }
					else if (o.sleeping) { ctx.fillRect(2, 15, 5, 3); ctx.fillRect(11, 15, 5, 3); }
					else if (leg === 0) { ctx.fillRect(2, 15, 4, 5); ctx.fillRect(12, 15, 4, 5); }
					else { ctx.fillRect(-1, 14, 5, 5); ctx.fillRect(14, 14, 5, 5); }
				}
				ctx.restore();
			}

			function drawPixelCarrot(ctx, cx, cy, orangeCol, leafCol) {
				ctx.save();
				ctx.fillStyle = leafCol;
				ctx.fillRect(cx - 3, cy - 8, 2, 4); ctx.fillRect(cx + 1, cy - 8, 2, 4); ctx.fillRect(cx - 1, cy - 9, 2, 5);
				ctx.fillStyle = orangeCol;
				ctx.fillRect(cx - 4, cy - 4, 8, 3); ctx.fillRect(cx - 3, cy - 1, 6, 3);
				ctx.fillRect(cx - 2, cy + 2, 4, 3); ctx.fillRect(cx - 1, cy + 5, 2, 2);
				ctx.fillStyle = "#fff1c7"; ctx.fillRect(cx - 2, cy - 3, 2, 2);
				ctx.restore();
			}`;
}

function renderArcadeObstacleJs(): string {
	return `
			function drawArcadeObstacle(ctx, ob, frame, palette) {
				var x = Math.round(ob.x);
				var base = 168;
				ctx.save();
				if (ob.kind === "mountain") {
					var drawPeak = function (px, pw, ph, fill, edge) {
						var mid = px + Math.round(pw * 0.5), topY = base - ph;
						ctx.fillStyle = fill;
						ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(mid, topY); ctx.lineTo(px + pw, base); ctx.closePath(); ctx.fill();
						ctx.fillStyle = "rgba(255, 241, 199, 0.22)";
						ctx.beginPath(); ctx.moveTo(mid, topY); ctx.lineTo(mid - Math.round(pw * 0.17), topY + Math.round(ph * 0.34)); ctx.lineTo(mid + Math.round(pw * 0.14), topY + Math.round(ph * 0.28)); ctx.closePath(); ctx.fill();
						ctx.strokeStyle = edge; ctx.lineWidth = 1.5;
						ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(mid, topY); ctx.lineTo(px + pw, base); ctx.stroke();
					};
					if (ob.twin) { drawPeak(x, 26, ob.h, "#222926", palette.danger); drawPeak(x + 18, 28, Math.round(ob.h * 0.78), "#1c2220", palette.amber); }
					else drawPeak(x, ob.w, ob.h, "#222926", palette.danger);
				} else if (ob.kind === "spikes") {
					var sw = Math.floor(ob.w / ob.count);
					for (var si = 0; si < ob.count; si++) {
						var sx = x + si * sw, sh = si % 2 === 1 ? Math.round(ob.h * 0.8) : ob.h;
						ctx.fillStyle = "rgba(224, 108, 117, 0.24)";
						ctx.beginPath(); ctx.moveTo(sx, base); ctx.lineTo(sx + Math.round(sw * 0.5), base - sh); ctx.lineTo(sx + sw, base); ctx.closePath(); ctx.fill();
						ctx.strokeStyle = palette.danger; ctx.lineWidth = 1.6; ctx.stroke();
						ctx.fillStyle = "#fff1c7"; ctx.fillRect(sx + Math.round(sw * 0.5) - 1, base - sh + 2, 2, 3);
					}
				} else if (ob.kind === "bug") {
					var by = Math.round(ob.y + Math.sin(frame * 0.22 + ob.phase) * 3.5);
					var wingUp = Math.floor(frame / 4) % 2 === 0;
					ctx.fillStyle = palette.danger; ctx.globalAlpha = 0.45; ctx.fillRect(x + 25, by + 4, 8, 3);
					ctx.globalAlpha = 0.22; ctx.fillRect(x + 34, by + 5, 6, 2); ctx.globalAlpha = 1;
					ctx.fillStyle = palette.amber; ctx.fillRect(x + 8, wingUp ? by - 6 : by - 2, 10, 4); ctx.fillRect(x + 12, wingUp ? by - 9 : by + 11, 7, 3);
					ctx.fillStyle = palette.danger; ctx.fillRect(x + 4, by, 18, 12); ctx.fillRect(x, by + 3, 5, 6); ctx.fillRect(x + 20, by + 2, 4, 8);
					ctx.fillStyle = "#fff1c7"; ctx.fillRect(x + 4, by + 4, 3, 3);
					ctx.fillStyle = "#160e10"; ctx.fillRect(x + 11, by + 2, 2, 8); ctx.fillRect(x + 16, by + 2, 2, 8);
				} else {
					var top = base - ob.h;
					ctx.fillStyle = "#22181a"; ctx.fillRect(x, top, ob.w, ob.h);
					ctx.strokeStyle = palette.danger; ctx.lineWidth = 1.5; ctx.strokeRect(x, top, ob.w, ob.h);
					ctx.fillStyle = palette.amber;
					for (var sy = top + 6; sy < base - 4; sy += 9) ctx.fillRect(x + 3, sy, ob.w - 6, 3);
					ctx.fillStyle = Math.floor(frame / 10) % 2 === 0 ? palette.danger : palette.amber;
					ctx.fillRect(x + Math.floor(ob.w / 2) - 3, top - 5, 6, 4);
				}
				ctx.fillStyle = palette.muted; ctx.globalAlpha = 0.78; ctx.font = "10px ui-monospace, monospace";
				ctx.fillText(ob.label, x + 2, base + 19);
				ctx.restore();
			}`;
}

function renderArcadeSetupJs(): string {
	return `
			function spawnArcadeObstacle(W, speed) {
				var roll = Math.random();
				if (roll < 0.3) {
					var twin = Math.random() > 0.55;
					var h = 28 + Math.floor(Math.random() * 14);
					return { kind: "mountain", x: W + 20, y: 168 - h, w: twin ? 46 : 34, h: h, twin: twin, label: twin ? "STACK" : "404" };
				}
				if (roll < 0.6) {
					var cnt = Math.random() > 0.45 ? 3 : 2;
					var sh = 20 + Math.floor(Math.random() * 8);
					return { kind: "spikes", x: W + 20, y: 168 - sh, w: cnt * 13, h: sh, count: cnt, label: cnt === 3 ? "NaN" : "null" };
				}
				if (roll < 0.85) {
					var high = Math.random() > 0.45;
					return { kind: "bug", x: W + 24, y: high ? 137 : 152, w: 24, h: 12, speedBoost: 1.35 + Math.min(1.5, speed * 0.12), phase: Math.random() * 6, label: high ? "BUG↑" : "ERR" };
				}
				var ph = 32 + Math.floor(Math.random() * 10);
				return { kind: "pylon", x: W + 20, y: 168 - ph, w: 20, h: ph, label: "CORS" };
			}

			function stepArcadePhysics(g, W, dt, pal, spawnDust, onHit) {
				g.frame += dt; g.vy += 0.58 * dt; g.y += g.vy * dt;
				if (g.y >= g.ground) {
					if (g.jumpsLeft < 2) spawnDust(70, 167, 4, "rgba(234,232,225,0.45)");
					g.y = g.ground; g.vy = 0; g.jumpsLeft = 2;
				}
				g.score += dt;
				g.speed = Math.min(10.5, 5.2 + g.score * 0.0022);
				g.spawnTick -= dt;
				if (g.spawnTick <= 0) {
					g.obstacles.push(spawnArcadeObstacle(W, g.speed));
					g.spawnTick = Math.max(46, Math.floor(86 - g.speed * 3 + Math.random() * 38));
				}
				g.carrotTick -= dt;
				if (g.carrotTick <= 0) {
					g.pickups.push({ x: W + 24, y: Math.random() > 0.45 ? 92 : 128 });
					g.carrotTick = 96 + Math.floor(Math.random() * 64);
				}
				for (var pi = g.pickups.length - 1; pi >= 0; pi--) {
					var pk = g.pickups[pi];
					pk.x -= g.speed * dt;
					if (pk.x < -20) { g.pickups.splice(pi, 1); continue; }
					if (Math.abs(pk.x - 74) < 22 && Math.abs(pk.y - (g.y + 8)) < 24) {
						g.carrots += 1; g.score += 125;
						spawnDust(pk.x, pk.y, 10, pal.amber); playSound("carrot"); g.pickups.splice(pi, 1);
					}
				}
				var uTop = g.ducking ? g.y + 7 : g.y - 8, uBottom = g.y + 19;
				for (var oi = g.obstacles.length - 1; oi >= 0; oi--) {
					var ob = g.obstacles[oi];
					ob.x -= (g.speed + (ob.speedBoost || 0)) * dt;
					if (ob.x + ob.w < -48) { g.obstacles.splice(oi, 1); continue; }
					var padX = ob.kind === "mountain" ? 7 : 4, padY = ob.kind === "mountain" ? 6 : 3;
					if (81 > ob.x + padX && 67 < ob.x + ob.w - padX && uBottom > ob.y + padY && uTop < ob.y + ob.h - 2) {
						onHit(ob);
						break;
					}
				}
			}

			function drawArcadeBackdrop(ctx, W, H, g, pal) {
				ctx.clearRect(0, 0, W, H);
				ctx.fillStyle = "rgba(234, 232, 225, 0.09)";
				for (var sx = 0; sx < 26; sx++) ctx.fillRect(((sx * 79 - g.frame * 0.45) % W + W) % W, 18 + ((sx * 37) % 86), 2, 2);
				ctx.fillStyle = "rgba(87, 197, 150, 0.065)";
				for (var mx = -((g.frame * 0.9) % 240) - 60; mx < W + 240; mx += 240) {
					ctx.beginPath(); ctx.moveTo(mx, 168); ctx.lineTo(mx + 62, 122); ctx.lineTo(mx + 112, 146); ctx.lineTo(mx + 168, 110); ctx.lineTo(mx + 240, 168); ctx.closePath(); ctx.fill();
				}
				ctx.strokeStyle = pal.green; ctx.globalAlpha = 0.52; ctx.lineWidth = 1.5;
				ctx.beginPath(); ctx.moveTo(0, 168); ctx.lineTo(W, 168); ctx.stroke();
				ctx.globalAlpha = 1; ctx.fillStyle = "rgba(234, 232, 225, 0.14)";
				for (var gx = -((g.frame * g.speed) % 44); gx < W; gx += 44) ctx.fillRect(gx, 174, 10, 2);
			}`;
}

function renderArcadeControllerJs(): string {
	return `
			function initArcadeGame(onBeforeOpen) {
				var backdrop = document.getElementById("arcade-backdrop");
				var dialog = backdrop ? backdrop.querySelector(".arcade-dialog") : null;
				var canvas = document.getElementById("arcade-canvas");
				var ctx = canvas ? canvas.getContext("2d") : null;
				var scoreEl = document.getElementById("arcade-score");
				var carrotsEl = document.getElementById("arcade-carrots");
				var bestEl = document.getElementById("arcade-best");
				var msgEl = document.getElementById("arcade-msg");
				var closeBtn = document.getElementById("arcade-close");
				if (!backdrop || !canvas || !ctx) return null;

				var isOpen = false, rafId = 0, best = 0, g = null, lastTs = 0, lastFocus = null;
				try { var rawBest = Number(localStorage.getItem("kyosuke-arcade-best") || "0"); best = Number.isFinite(rawBest) && rawBest >= 0 ? Math.floor(rawBest) : 0; } catch (_) {}
				if (bestEl) bestEl.textContent = String(best).padStart(3, "0");

				function spawnDust(x, y, count, color) {
					for (var i = 0; i < count; i++) g.particles.push({ x: x, y: y, vx: (Math.random() - 0.65) * 3.4, vy: -Math.random() * 2.5 - 0.5, life: 1, color: color });
				}
				function reset() {
					lastTs = 0;
					g = { running: true, y: 147, vy: 0, ground: 147, jumpsLeft: 2, ducking: false, frame: 0, score: 0, carrots: 0, speed: 5.2, obstacles: [], pickups: [], particles: [], spawnTick: 46, carrotTick: 82, shake: 0 };
					if (msgEl) msgEl.textContent = getCurrentLang() === "en" ? "RUNNING — Space/↑: Double-jump · ↓: Duck / Fast-fall · Dodge peaks, spikes & bug shots!" : "RUNNING — Space/↑: 2段ジャンプ · ↓: しゃがみ/急降下 · ⛰️とげ/👾バグ弾を回避！";
				}
				function jump() {
					if (!isOpen) return;
					if (!g || !g.running) { reset(); if (!rafId) rafId = requestAnimationFrame(drawFrame); return; }
					g.ducking = false;
					if (g.jumpsLeft > 0) { g.vy = g.jumpsLeft === 2 ? -10.8 : -9.4; g.jumpsLeft -= 1; spawnDust(72, g.y + 18, 6, "#57c596"); playSound("jump"); }
				}
				function setDuck(on) {
					if (!isOpen || !g || !g.running) return;
					g.ducking = Boolean(on);
					if (on && g.y < g.ground) g.vy = Math.max(g.vy, 9.5);
				}
				function drawFrame(now) {
					rafId = 0; if (!isOpen || !g) return;
					var dt = lastTs ? Math.min(2, Math.max(0.25, (now - lastTs) / 16.667)) : 1;
					lastTs = now;
					var W = canvas.width, H = canvas.height, pal = getArcadePalette();
					ctx.save();
					if (!prefersReducedMotion && g.shake > 0.2) { ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake); g.shake *= Math.pow(0.82, dt); }
					else g.shake = 0;
					drawArcadeBackdrop(ctx, W, H, g, pal);
					if (g.running) {
						stepArcadePhysics(g, W, dt, pal, spawnDust, function (ob) {
							g.running = false; g.shake = prefersReducedMotion ? 0 : 9; spawnDust(74, g.y + 10, 16, pal.danger); playSound("hit");
							var finalScore = Math.floor(g.score / 5);
							if (finalScore > best) { best = finalScore; try { localStorage.setItem("kyosuke-arcade-best", String(best)); } catch (_) {} }
							if (bestEl) bestEl.textContent = String(best).padStart(3, "0");
							if (msgEl) {
								var icon = ob.kind === "mountain" ? "⛰️ " : ob.kind === "spikes" ? "🔺 " : ob.kind === "bug" ? "👾 " : "🚧 ";
								msgEl.textContent = getCurrentLang() === "en" ? "Hit " + icon + ob.label + "! Score " + finalScore + " — Space / Click to retry" : icon + ob.label + " に衝突！ Score " + finalScore + " — Space / クリックでリトライ";
							}
						});
						if (scoreEl) scoreEl.textContent = String(Math.floor(g.score / 5)).padStart(3, "0");
						if (carrotsEl) carrotsEl.textContent = String(g.carrots).padStart(2, "0");
					}
					for (var pt = g.particles.length - 1; pt >= 0; pt--) {
						var p = g.particles[pt]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.12 * dt; p.life -= 0.04 * dt;
						if (p.life <= 0) { g.particles.splice(pt, 1); continue; }
						ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3);
					}
					ctx.globalAlpha = 1;
					g.pickups.forEach(function (pk) { drawPixelCarrot(ctx, Math.round(pk.x), Math.round(pk.y + Math.sin(g.frame * 0.14 + pk.x * 0.05) * 3), pal.amber, pal.green); });
					g.obstacles.forEach(function (ob) { drawArcadeObstacle(ctx, ob, g.frame, pal); });
					drawPixelUsagi(ctx, 64, g.y, g.frame, "#eeece5", pal.green, { jumping: g.y < g.ground - 1, ducking: g.ducking && g.y >= g.ground - 1 });
					ctx.fillStyle = pal.cyan; ctx.globalAlpha = 0.72; ctx.font = "11px ui-monospace, monospace";
					ctx.fillText("worktree-01 · " + currentScheme, 12, 20);
					ctx.restore();
					if (g.running || g.particles.length > 0 || g.shake > 0.3) rafId = requestAnimationFrame(drawFrame);
				}
				function open() {
					if (onBeforeOpen) onBeforeOpen();
					if (!isOpen) lastFocus = document.activeElement;
					isOpen = true; backdrop.removeAttribute("hidden"); backdrop.classList.remove("is-open"); void backdrop.offsetWidth; backdrop.classList.add("is-open");
					setStatusMode("ARCADE", "arcade"); reset(); if (rafId) cancelAnimationFrame(rafId); rafId = requestAnimationFrame(drawFrame); playSound("ripple");
					var focusTarget = dialog || closeBtn;
					if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
				}
				function close() {
					if (!isOpen) return;
					isOpen = false; if (g) g.ducking = false; backdrop.classList.remove("is-open"); backdrop.setAttribute("hidden", "");
					if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
					var inZen = document.documentElement.classList.contains("is-zen");
					setStatusMode(inZen ? "ZEN" : defaultModeLabel, inZen ? "zen" : "");
					if (lastFocus && typeof lastFocus.focus === "function") { try { lastFocus.focus(); } catch (_) {} }
					lastFocus = null;
				}
				document.addEventListener("${OPEN_ARCADE_EVENT}", open);
				bindArcadeControls(backdrop, canvas, closeBtn, { jump: jump, setDuck: setDuck, close: close });
				return { isOpen: function () { return isOpen; }, open: open, close: close, jump: jump, setDuck: setDuck };
			}`;
}

function renderArcadeBindingsJs(): string {
	return `
			function bindArcadeControls(backdrop, canvas, closeBtn, api) {
				canvas.addEventListener("click", api.jump);
				var jumpBtn = document.getElementById("arcade-jump-btn");
				if (jumpBtn) jumpBtn.addEventListener("click", api.jump);
				var duckBtn = document.getElementById("arcade-duck-btn");
				if (duckBtn) {
					duckBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); api.setDuck(true); });
					duckBtn.addEventListener("pointerup", function () { api.setDuck(false); });
					duckBtn.addEventListener("pointerleave", function () { api.setDuck(false); });
					duckBtn.addEventListener("pointercancel", function () { api.setDuck(false); });
				}
				if (closeBtn) closeBtn.addEventListener("click", api.close);
				var soundBtn = document.getElementById("arcade-sound-btn");
				if (soundBtn) soundBtn.addEventListener("click", function () { toggleSound(); });
				backdrop.addEventListener("click", function (e) { if (e.target === backdrop) api.close(); });
				window.addEventListener("pagehide", api.close);
			}`;
}

function renderUsagiHelpersJs(): string {
	return `
			function clampUsagiPos(x, y) {
				return {
					x: Math.max(18, Math.min(Math.max(80, window.innerWidth - 68), x)),
					y: Math.max(72, Math.min(Math.max(120, window.innerHeight - 58), y))
				};
			}

			function pickUsagiWaypoint() {
				if (Math.random() < 0.58) {
					var surfaces = Array.from(document.querySelectorAll(".term-window, .product-card, .service-card, .pillar-card, .doc-card, .identity-card")).filter(function (el) {
						if (el.closest("[hidden]")) return false;
						var r = el.getBoundingClientRect();
						return r.width > 120 && r.top > 96 && r.top < window.innerHeight - 64 && r.left >= 0 && r.right <= window.innerWidth;
					});
					if (surfaces.length > 0) {
						var sr = surfaces[Math.floor(Math.random() * surfaces.length)].getBoundingClientRect();
						return clampUsagiPos(sr.left + 26 + Math.random() * Math.max(20, sr.width - 84), sr.top - 42);
					}
				}
				return clampUsagiPos(40 + Math.random() * Math.max(120, window.innerWidth - 110), 96 + Math.random() * Math.max(100, window.innerHeight - 170));
			}

			function stepUsagiMotion(pet, dt, carrotEl, clearCarrot, resumeGoal) {
				var hopY = 0;
				if (pet.carrot) {
					pet.carrot.ttl -= dt;
					if (pet.carrot.dropY < pet.carrot.y) {
						pet.carrot.dropY = Math.min(pet.carrot.y, pet.carrot.dropY + 2.6 * dt);
						if (carrotEl) carrotEl.style.transform = "translate3d(" + Math.round(pet.carrot.x + 18) + "px," + Math.round(pet.carrot.dropY + 24) + "px,0)";
					}
					if (pet.carrot.ttl <= 0) {
						clearCarrot();
						if (pet.mode === "chase") resumeGoal();
					}
				}
				if (pet.mode === "drag") return 0;
				if (pet.mode === "toss") {
					pet.vy += 0.55 * dt; pet.x += pet.vx * dt; pet.y += pet.vy * dt; pet.vx *= Math.pow(0.985, dt);
					var floorY = window.innerHeight - 58;
					if (pet.x < 12) { pet.x = 12; pet.vx = Math.abs(pet.vx) * 0.6; pet.dir = 1; }
					if (pet.x > window.innerWidth - 64) { pet.x = window.innerWidth - 64; pet.vx = -Math.abs(pet.vx) * 0.6; pet.dir = -1; }
					if (pet.y >= floorY) { pet.y = floorY; pet.vx = 0; pet.vy = 0; pet.mode = "happy"; pet.timer = 42; pet.emote = "✦"; pet.emoteTimer = 42; playSound("thock"); }
					return 0;
				}
				if (pet.mode === "happy") {
					pet.hopPhase += 0.34 * dt; hopY = Math.abs(Math.sin(pet.hopPhase)) * 12;
					pet.timer -= dt;
					if (pet.timer <= 0) resumeGoal();
					return hopY;
				}
				if (pet.mode === "chase" && pet.carrot) {
					var cdx = pet.carrot.x - pet.x, cdy = pet.carrot.y - pet.y, cdist = Math.hypot(cdx, cdy);
					if (cdist < 14) {
						clearCarrot(); pet.carrotsEaten += 1; pet.mode = "happy"; pet.timer = 52; pet.emote = "♥"; pet.emoteTimer = 52; playSound("carrot");
						showVimEcho("🐇 usagi munched a carrot! (total: " + pet.carrotsEaten + " 🥕 · Shift+Click to toss more)");
					} else {
						pet.x += (cdx / cdist) * 3.2 * dt; pet.y += (cdy / cdist) * 3.2 * dt;
						if (Math.abs(cdx) > 2) pet.dir = cdx >= 0 ? 1 : -1;
						pet.hopPhase += 0.28 * dt; hopY = Math.abs(Math.sin(pet.hopPhase)) * 10;
					}
					return hopY;
				}
				if (pet.mode === "hop") {
					var dx = pet.tx - pet.x, dy = pet.ty - pet.y, dist = Math.hypot(dx, dy);
					if (dist < 8) {
						pet.x = pet.tx; pet.y = pet.ty;
						if (pet.carrot) resumeGoal();
						else { pet.mode = Math.random() < 0.28 ? "sleep" : "idle"; pet.timer = pet.mode === "sleep" ? (150 + Math.floor(Math.random() * 120)) : (65 + Math.floor(Math.random() * 85)); }
					} else {
						pet.x += (dx / dist) * 1.95 * dt; pet.y += (dy / dist) * 1.95 * dt;
						if (Math.abs(dx) > 2) pet.dir = dx >= 0 ? 1 : -1;
						pet.hopPhase += 0.2 * dt; hopY = Math.abs(Math.sin(pet.hopPhase)) * 8.5;
					}
					return hopY;
				}
				pet.timer -= dt;
				var mdx = pet.mouseX - (pet.x + 28), mdy = pet.mouseY - (pet.y + 26), mdist = Math.hypot(mdx, mdy);
				if (pet.carrot) resumeGoal();
				else if (mdist < 180) {
					if (pet.mode === "sleep") { pet.mode = "idle"; pet.timer = 45; pet.emote = "!"; pet.emoteTimer = 32; }
					if (Math.abs(mdx) > 10) pet.dir = mdx >= 0 ? 1 : -1;
					if (mdist > 82 && pet.timer < 20) { var polite = clampUsagiPos(pet.mouseX - (mdx / mdist) * 68 - 28, pet.mouseY - (mdy / mdist) * 68 - 26); pet.tx = polite.x; pet.ty = polite.y; pet.mode = "hop"; }
				} else if (pet.timer <= 0) resumeGoal();
				return 0;
			}`;
}

function renderUsagiDrawAndEventsJs(): string {
	return `
			function drawUsagiSprite(ctx, btn, pet, hopY) {
				btn.style.transform = "translate3d(" + pet.x.toFixed(1) + "px," + (pet.y - hopY).toFixed(1) + "px,0)";
				var green = cachedThemeColors.green, amber = cachedThemeColors.amber;
				var isLight = cachedThemeColors.isLight, bodyCol = cachedThemeColors.ink;
				ctx.clearRect(0, 0, 56, 52);
				var shScale = Math.max(0.45, 1 - hopY / 20);
				ctx.fillStyle = isLight ? "rgba(23,27,24,0.14)" : "rgba(0,0,0,0.34)";
				ctx.fillRect(Math.round(28 - 10 * shScale), 46, Math.round(20 * shScale), 3);
				ctx.save();
				if (pet.dir < 0) { ctx.translate(56, 0); ctx.scale(-1, 1); }
				drawPixelUsagi(ctx, 18, 26, pet.frame, bodyCol, green, {
					jumping: hopY > 2.5 || pet.mode === "toss",
					idle: pet.mode === "idle",
					sleeping: pet.mode === "sleep",
					dragging: pet.mode === "drag",
					blinking: pet.mode === "idle" && (Math.floor(pet.frame) % 160 > 152),
					outline: isLight
				});
				ctx.restore();
				if (pet.mode === "sleep") {
					var zOff = Math.sin(pet.frame * 0.08) * 2.5;
					ctx.fillStyle = amber; ctx.font = "bold 10px ui-monospace, monospace"; ctx.fillText("z", 39, 15 + zOff);
					ctx.globalAlpha = 0.65; ctx.fillText("Z", 45, 10 - zOff); ctx.globalAlpha = 1;
				} else if (pet.emoteTimer > 0 && pet.emote) {
					ctx.fillStyle = pet.emote === "♥" ? "#e06c75" : amber; ctx.font = "bold 12px ui-monospace, monospace";
					ctx.fillText(pet.emote, 24, 11 - Math.min(4, (55 - pet.emoteTimer) * 0.12));
				}
			}

			function bindUsagiEvents(btn, pet, getActive, isOverlayBlocking, actions) {
				function cancelDrag() {
					if (!getActive() || pet.mode !== "drag") return;
					pet.dragMoved = false;
					actions.resumeGoal();
				}
				document.addEventListener("pointermove", function (e) {
					if (!getActive()) return;
					pet.mouseX = e.clientX; pet.mouseY = e.clientY;
					if (pet.mode === "drag") {
						if (!pet.dragMoved && Math.hypot(e.clientX - pet.dragStartX, e.clientY - pet.dragStartY) > 6) pet.dragMoved = true;
						if (pet.dragMoved) {
							var nx = e.clientX - pet.dragOffsetX, ny = e.clientY - pet.dragOffsetY;
							pet.vx = Math.max(-14, Math.min(14, nx - pet.x)); pet.vy = Math.max(-14, Math.min(14, ny - pet.y));
							if (Math.abs(pet.vx) > 1) pet.dir = pet.vx >= 0 ? 1 : -1;
							pet.x = nx; pet.y = ny;
						}
					}
				}, { passive: true });
				document.addEventListener("pointerup", function () {
					if (!getActive() || pet.mode !== "drag") return;
					if (pet.dragMoved && !prefersReducedMotion) { pet.mode = "toss"; playSound("jump"); }
					else actions.petReaction();
					pet.dragMoved = false;
				});
				document.addEventListener("pointercancel", cancelDrag);
				window.addEventListener("blur", cancelDrag);
				window.addEventListener("resize", actions.onResize, { passive: true });
				window.addEventListener("pagehide", function () { cancelDrag(); actions.stopLoop(); });
				window.addEventListener("pageshow", actions.resumeLoop);
				document.addEventListener("click", function (e) {
					if (!getActive() || !e.shiftKey || prefersReducedMotion) return;
					if (isOverlayBlocking && isOverlayBlocking()) return;
					if (e.target && e.target.closest && e.target.closest('a, button, input, textarea, select, [role="dialog"]')) return;
					actions.spawnCarrot(e.clientX - 28, e.clientY - 26); playSound("thock");
				});
				btn.addEventListener("pointerdown", function (e) {
					if (!getActive()) return;
					if (e.pointerType === "mouse" && e.button !== 0) return;
					e.preventDefault();
					if (prefersReducedMotion) { actions.petReaction(); return; }
					try { btn.setPointerCapture(e.pointerId); } catch (_) {}
					pet.mode = "drag"; pet.dragMoved = false;
					pet.dragStartX = e.clientX; pet.dragStartY = e.clientY;
					pet.dragOffsetX = e.clientX - pet.x; pet.dragOffsetY = e.clientY - pet.y;
					pet.vx = 0; pet.vy = 0;
				});
				btn.addEventListener("keydown", function (e) {
					if (getActive() && (e.key === "Enter" || e.code === "Space")) { e.preventDefault(); actions.petReaction(); }
				});
			}`;
}

function renderUsagiControllerJs(): string {
	return `
			function initUsagiCompanion(isOverlayBlocking) {
				var track = document.getElementById("usagi-track");
				var btn = document.getElementById("usagi-pet-btn");
				var canvas = document.getElementById("usagi-pet-canvas");
				var ctx = canvas ? canvas.getContext("2d") : null;
				var carrotEl = document.getElementById("usagi-carrot-el");
				var carrotCtx = carrotEl ? carrotEl.getContext("2d") : null;
				if (!track || !btn || !ctx) return null;

				var active = false, rafId = 0, lastTs = 0;
				var pet = { x: 120, y: 240, tx: 340, ty: 240, vx: 0, vy: 0, dir: 1, mode: "hop", timer: 90, frame: 0, hopPhase: 0, emote: "", emoteTimer: 0, carrot: null, mouseX: -999, mouseY: -999, dragStartX: 0, dragStartY: 0, dragOffsetX: 0, dragOffsetY: 0, dragMoved: false, carrotsEaten: 0 };

				function clearCarrot() { pet.carrot = null; if (carrotEl) carrotEl.setAttribute("hidden", ""); }
				function stopLoop() { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } lastTs = 0; }
				function resumeLoop() { if (!active) return; if (prefersReducedMotion) { drawUsagiSprite(ctx, btn, pet, 0); return; } if (!rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); } }
				function resumeGoal() {
					if (pet.carrot) { pet.mode = "chase"; pet.tx = pet.carrot.x; pet.ty = pet.carrot.y; }
					else { var wp = pickUsagiWaypoint(); pet.tx = wp.x; pet.ty = wp.y; pet.mode = "hop"; }
				}
				function spawnCarrot(x, y) {
					if (!active || !carrotEl || !carrotCtx) return;
					var pos = clampUsagiPos(x, y);
					pet.carrot = { x: pos.x, y: pos.y, dropY: Math.max(60, pos.y - 22), ttl: 720 };
					carrotCtx.clearRect(0, 0, 18, 20);
					carrotCtx.fillStyle = "rgba(0,0,0,0.28)"; carrotCtx.fillRect(5, 17, 8, 2);
					drawPixelCarrot(carrotCtx, 9, 10, cachedThemeColors.amber, cachedThemeColors.green);
					carrotEl.style.transform = "translate3d(" + Math.round(pos.x + 18) + "px," + Math.round(pet.carrot.dropY + 24) + "px,0)";
					carrotEl.removeAttribute("hidden");
					pet.mode = "chase"; pet.tx = pos.x; pet.ty = pos.y; pet.emote = "!"; pet.emoteTimer = 40;
				}
				function petReaction() {
					pet.mode = prefersReducedMotion ? "idle" : "happy"; pet.timer = 50; pet.emote = "♥"; pet.emoteTimer = 50; pet.dir *= -1; playSound("carrot");
					var lines = ["🐇 usagi: worktree-02 synced · 0 conflicts!", "🐇 usagi: Shift+Click anywhere to toss me a carrot 🥕", "🐇 usagi: try :arcade for USAGI RUN 🕹️", "🐇 usagi: feeling fast in Rust 2024 ✨"];
					showVimEcho(lines[Math.floor(Math.random() * lines.length)]);
					if (prefersReducedMotion) drawUsagiSprite(ctx, btn, pet, 0);
				}
				function onResize() {
					if (!active) return;
					var clamped = clampUsagiPos(pet.x, pet.y), targetClamped = clampUsagiPos(pet.tx, pet.ty);
					pet.x = clamped.x; pet.y = clamped.y; pet.tx = targetClamped.x; pet.ty = targetClamped.y;
					if (pet.carrot) {
						var cPos = clampUsagiPos(pet.carrot.x, pet.carrot.y);
						pet.carrot.x = cPos.x; pet.carrot.y = cPos.y; pet.carrot.dropY = Math.min(pet.carrot.dropY, cPos.y);
						if (carrotEl) carrotEl.style.transform = "translate3d(" + Math.round(cPos.x + 18) + "px," + Math.round(pet.carrot.dropY + 24) + "px,0)";
						if (pet.mode === "chase") { pet.tx = cPos.x; pet.ty = cPos.y; }
					}
					if (prefersReducedMotion) drawUsagiSprite(ctx, btn, pet, 0);
				}
				function tick(now) {
					rafId = 0; if (!active) return;
					var dt = lastTs ? Math.min(2, Math.max(0.25, (now - lastTs) / 16.667)) : 1;
					lastTs = now;
					pet.frame += dt; if (pet.emoteTimer > 0) pet.emoteTimer = Math.max(0, pet.emoteTimer - dt);
					var hopY = stepUsagiMotion(pet, dt, carrotEl, clearCarrot, resumeGoal);
					drawUsagiSprite(ctx, btn, pet, hopY);
					rafId = requestAnimationFrame(tick);
				}
				function toggle(force) {
					active = typeof force === "boolean" ? force : !active;
					if (active) {
						refreshCachedThemeColors();
						var start = clampUsagiPos(window.innerWidth * 0.22, window.innerHeight * 0.68), wp = pickUsagiWaypoint();
						pet.x = start.x; pet.y = start.y; pet.tx = wp.x; pet.ty = wp.y;
						pet.mode = prefersReducedMotion ? "idle" : "hop"; pet.emote = "!"; pet.emoteTimer = 45;
						clearCarrot(); track.removeAttribute("hidden");
						if (prefersReducedMotion) {
							drawUsagiSprite(ctx, btn, pet, 0);
							showVimEcho("🐇 usagi is perched calmly (reduced-motion · click to pet)");
						} else {
							if (!rafId) rafId = requestAnimationFrame(tick);
							showVimEcho("🐇 usagi is roaming free! (click: pet · drag: toss · Shift+Click: 🥕)");
						}
						playSound("carrot");
					} else {
						track.setAttribute("hidden", ""); clearCarrot(); stopLoop();
						showVimEcho("🐇 usagi hopped back into its worktree.");
					}
				}
				onThemeChange(function () { if (active && prefersReducedMotion) drawUsagiSprite(ctx, btn, pet, 0); });
				bindUsagiEvents(btn, pet, function () { return active; }, isOverlayBlocking, {
					resumeGoal: resumeGoal, spawnCarrot: spawnCarrot, petReaction: petReaction, onResize: onResize, stopLoop: stopLoop, resumeLoop: resumeLoop
				});
				return { isActive: function () { return active; }, toggle: toggle };
			}`;
}

function renderHeroShellJs(): string {
	return `
			function initHeroShell(arcadeApi, usagiApi) {
				var shellForm = document.getElementById("hero-shell-form");
				var shellInput = document.getElementById("hero-shell-input");
				var shellOut = document.getElementById("hero-shell-out");
				if (!shellOut) return;

				var SHELL_TONE_CLASS = {
					green: { className: "shell-line-green" },
					amber: { className: "shell-line-amber" },
					cyan: { className: "shell-line-cyan" },
					muted: { className: "shell-line-muted" },
					danger: { className: "shell-line-danger" }
				};
				function appendLine(text, tone) {
					var row = document.createElement("div");
					row.className = (SHELL_TONE_CLASS[tone] || SHELL_TONE_CLASS.muted).className;
					row.textContent = text;
					shellOut.appendChild(row);
					shellOut.scrollTop = shellOut.scrollHeight;
				}
				function runCmd(raw) {
					var cmd = String(raw || "").trim();
					if (!cmd) return;
					playSound("thock");
					appendLine("~$ " + cmd, "green");
					var l = cmd.toLowerCase();
					if (l === "help" || l === "?") appendLine("Commands: neofetch, whoami, fortune, usagi, tora, arcade, colorscheme, sound, coffee, clear", "muted");
					else if (l === "neofetch") {
						appendLine("  _   _   kyosuke@kyosuke.dev", "green");
						appendLine(" | |_| |  Host:   Tokyo / Cloudflare Workers", "cyan");
						appendLine(" |  _  |  Editor: Neovim (Terminal Craft)", "amber");
						appendLine(" |_| |_|  Stack:  TypeScript · Rust · AI / MCP", "cyan");
						appendLine("          Toys:   🐇 :usagi & 🕹️ :arcade", "green");
					} else if (l === "whoami") appendLine("kyosuke (@kkyosuke) — AccelHack CTO · Delivery Partner, Tokyo", "cyan");
					else if (l === "fortune") appendLine("✨ " + FORTUNES[Math.floor(Math.random() * FORTUNES.length)], "amber");
					else if (l === "coffee") { appendLine("   ( (   Hot pour-over ready. Take a breath, then ship.", "amber"); appendLine("  c[__]  +5 clarity, +10 calm", "muted"); }
					else if (l === "usagi") { if (usagiApi) usagiApi.toggle(); appendLine(usagiApi && usagiApi.isActive() ? "🐇 usagi is roaming free! (Shift+Click: 🥕)" : "🐇 usagi returned to worktree.", "green"); }
					else if (l === "tora") appendLine("🐯 tora: AWS SSO token valid · 0 drift · ready to tunnel.", "amber");
					else if (l === "arcade" || l === "play") { appendLine(${JSON.stringify(ARCADE_LAUNCH_MESSAGE)}, "amber"); if (arcadeApi) arcadeApi.open(); }
					else if (l === "colorscheme" || l === "cs" || l === "theme") { cycleColorScheme(); appendLine("◐ switched colorscheme → " + currentScheme, "cyan"); }
					else if (l === "sound") { toggleSound(); appendLine("♫ sound → " + (soundEnabled ? "ON" : "OFF"), "cyan"); }
					else if (l === ":q" || l === ":q!") appendLine("E37: Even :q! cannot escape kyosuke.dev — try 'arcade' ;)", "amber");
					else if (l === "clear") shellOut.textContent = "";
					else appendLine("kyosuke-sh: unknown command '" + cmd + "' — try 'help' or 'arcade'", "danger");
				}
				if (shellForm && shellInput) {
					shellForm.addEventListener("submit", function (e) { e.preventDefault(); runCmd(shellInput.value); shellInput.value = ""; });
					shellInput.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); shellInput.blur(); } });
				}
				document.querySelectorAll("[data-shell-cmd]").forEach(function (btn) {
					btn.addEventListener("click", function () { runCmd(btn.getAttribute("data-shell-cmd")); });
				});
			}`;
}

function renderBranchAndPolishJs(): string {
	return `
			function initBranchPopover(onBeforeOpen, arcadeApi, usagiApi) {
				var branchBtn = document.getElementById("branch-btn");
				var branchPop = document.getElementById("branch-popover");
				if (!branchBtn || !branchPop) return { isOpen: function () { return false; }, close: function () {} };

				function isOpen() { return !branchPop.hasAttribute("hidden"); }
				function close(restoreFocus) {
					if (!isOpen()) return;
					var hadFocus = branchPop.contains(document.activeElement);
					branchPop.setAttribute("hidden", "");
					branchBtn.setAttribute("aria-expanded", "false");
					if (restoreFocus && hadFocus) branchBtn.focus();
				}
				branchBtn.addEventListener("click", function (e) {
					e.stopPropagation();
					if (isOpen()) { close(false); return; }
					if (onBeforeOpen) onBeforeOpen();
					branchPop.removeAttribute("hidden");
					branchBtn.setAttribute("aria-expanded", "true");
					playSound("thock");
				});
				document.addEventListener("click", function (e) {
					if (isOpen() && !branchPop.contains(e.target) && e.target !== branchBtn) close(false);
				});
				window.addEventListener("resize", function () { if (window.innerWidth <= 920) close(false); }, { passive: true });
				branchPop.querySelectorAll("[data-playful-action]").forEach(function (btn) {
					btn.addEventListener("click", function () {
						var act = btn.getAttribute("data-playful-action");
						close(false);
						if (act === "arcade" && arcadeApi) arcadeApi.open();
						else if (act === "usagi" && usagiApi) usagiApi.toggle();
						else if (act === "colorscheme") cycleColorScheme();
						else if (act === "sound") toggleSound();
					});
				});
				return { isOpen: isOpen, close: close };
			}

			function initPlayfulPolish() {
				refreshCachedThemeColors();
				syncSoundLabels();
				var branchScheme = document.getElementById("branch-pop-scheme");
				if (branchScheme) branchScheme.textContent = currentScheme;

				document.querySelectorAll("[data-doc-filter-group]").forEach(function (group) {
					var buttons = group.querySelectorAll("[data-doc-filter]");
					var cards = document.querySelectorAll("#home-docs-grid [data-doc-category]");
					buttons.forEach(function (btn) {
						btn.addEventListener("click", function () {
							var cat = btn.getAttribute("data-doc-filter") || "all";
							buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
							cards.forEach(function (card) {
								if (cat === "all" || card.getAttribute("data-doc-category") === cat) card.removeAttribute("hidden");
								else card.setAttribute("hidden", "");
							});
							playSound("thock");
						});
					});
				});

				document.querySelectorAll(".buffer-body .buffer-line[data-yank]").forEach(function (line) {
					line.addEventListener("click", function (e) {
						if (e.shiftKey) return;
						if (e.target && e.target.closest && e.target.closest("a")) return;
						var sel = window.getSelection ? String(window.getSelection() || "") : "";
						if (sel.length > 0) return;
						var text = line.getAttribute("data-yank");
						if (text) copyWithYankFeedback(null, text, line);
					});
				});

				document.addEventListener("kyosuke:wordmark-click", function (e) {
					var combo = e && e.detail ? e.detail.combo : 1;
					if (combo >= 5) { playSound("carrot"); showVimEcho("✨ 5× combo! Decoding kkyosuke — try :arcade or :usagi"); }
					else playSound("thock");
				});

				if (!prefersReducedMotion && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
					document.querySelectorAll(".btn-primary").forEach(function (btn) {
						btn.addEventListener("pointermove", function (e) {
							var r = btn.getBoundingClientRect();
							var dx = Math.max(-4, Math.min(4, (e.clientX - (r.left + r.width * 0.5)) * 0.08));
							var dy = Math.max(-3, Math.min(3, (e.clientY - (r.top + r.height * 0.5)) * 0.1));
							btn.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
						});
						btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
					});
				}

				try {
					console.log("%c kyosuke.dev %c Terminal Craft · Quiet surface, playful core ", "background:#57c596;color:#0a1510;font-weight:700;padding:3px 6px;border-radius:3px 0 0 3px;font-family:monospace;", "background:#151a17;color:#eae8e1;padding:3px 8px;border-radius:0 3px 3px 0;font-family:monospace;");
					console.log("%cTry :arcade, :usagi, :colorscheme, :sound, or click letters of kkyosuke ✨", "color:#e2a44d;font-family:monospace;");
				} catch (_) {}
			}`;
}

export function renderPlayfulClientJs(): string {
	return `${renderSoundEngineJs()}${renderColorSchemesJs()}${renderPixelSpritesJs()}${renderArcadeObstacleJs()}${renderArcadeSetupJs()}${renderArcadeBindingsJs()}${renderArcadeControllerJs()}${renderUsagiHelpersJs()}${renderUsagiDrawAndEventsJs()}${renderUsagiControllerJs()}${renderHeroShellJs()}${renderBranchAndPolishJs()}`;
}
