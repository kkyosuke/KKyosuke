import { escapeHtml } from "../lib/html";

export const HERO_WORDMARK = "kkyosuke";

export const SPOTLIGHT_PALETTES = {
	dark: {
		inkMuted: [110, 117, 110],
		green: [87, 197, 150],
		amber: [226, 164, 77],
		cyan: [125, 187, 201],
		isLight: false,
	},
	light: {
		inkMuted: [123, 128, 123],
		green: [29, 110, 79],
		amber: [168, 100, 22],
		cyan: [33, 109, 125],
		isLight: true,
	},
	everforest: {
		inkMuted: [122, 132, 120],
		green: [167, 192, 128],
		amber: [219, 188, 127],
		cyan: [131, 192, 146],
		isLight: false,
	},
	kanagawa: {
		inkMuted: [114, 113, 105],
		green: [152, 187, 108],
		amber: [230, 195, 132],
		cyan: [127, 180, 202],
		isLight: false,
	},
	"amber-crt": {
		inkMuted: [140, 111, 67],
		green: [255, 184, 77],
		amber: [255, 140, 56],
		cyan: [232, 199, 123],
		isLight: false,
	},
} as const;

export const SPOTLIGHT_CONFIG = {
	word: HERO_WORDMARK,
	scrambleGlyphs: "_/:#>+~=*!^?",
	gridStepPx: 26,
	mobileBreakpointPx: 640,
	glowRadiusDesktopPx: 260,
	glowRadiusMobilePx: 170,
	spotRadiusDesktopPx: 185,
	spotRadiusMobilePx: 135,
	charProximityRadiusPx: 190,
	charStaggerMs: 48,
	charLockBaseMs: 240,
	charLockStepMs: 72,
	scrambleTickMs: 40,
	flashDurationMs: 170,
	rippleSpeedPx: 5.8,
	rippleDecay: 0.942,
	rippleGridBandPx: 30,
	rippleCharBandPx: 42,
	pointerLerp: 0.18,
	maxDpr: 2,
} as const;

/**
 * Renders the top-of-hero terminal prompt row, live color telemetry replay trigger,
 * and the interactive "kkyosuke" Syntax Spotlight wordmark.
 */
export function renderHeroWordmark(): string {
	const charsHtml = Array.from(HERO_WORDMARK)
		.map(
			(char) =>
				`<span class="spotlight-char" data-char="${escapeHtml(char)}">${escapeHtml(char)}</span>`,
		)
		.join("");

	return `
		<div class="hero-wordmark-wrap">
			<div class="hero-wordmark-bar">
				<p class="prompt-line" aria-label="Terminal prompt">
					<span class="prompt-user">kyosuke@dev</span><span class="prompt-sep">:</span><span class="prompt-path">~</span><span class="prompt-sep">$</span>
					<span class="prompt-cmd" id="hero-typed-cmd" data-command="whoami --verbose">whoami --verbose</span><span class="cursor-block" aria-hidden="true"></span>
				</p>
				<button
					type="button"
					class="hero-telemetry"
					id="hero-spotlight-replay"
					title="Replay decode animation"
					aria-label="Replay kkyosuke decode animation"
				>
					<span class="hero-telemetry-swatch" id="hero-telemetry-swatch" aria-hidden="true"></span>
					<span class="hero-telemetry-hex" id="hero-telemetry-hex">#57c596</span>
				</button>
			</div>
			<p class="hero-wordmark" id="hero-wordmark" data-word="${escapeHtml(HERO_WORDMARK)}">
				<span class="sr-only">${escapeHtml(HERO_WORDMARK)}</span>
				<span class="hero-wordmark-chars" aria-hidden="true">${charsHtml}</span>
			</p>
		</div>`;
}

function buildSpotlightColorHelpers(): string {
	return `
			var hasOwn = Object.prototype.hasOwnProperty;
			function readThemeKey() {
				var cs = document.documentElement.getAttribute("data-colorscheme");
				if (cs && hasOwn.call(PALETTES, cs)) return cs;
				return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
			}

			function lerp(a, b, t) {
				return a + (b - a) * t;
			}

			function clamp(v, min, max) {
				return Math.max(min, Math.min(max, v));
			}

			function mixRGB(c1, c2, t) {
				var k = clamp(t, 0, 1);
				return [
					Math.round(lerp(c1[0], c2[0], k)),
					Math.round(lerp(c1[1], c2[1], k)),
					Math.round(lerp(c1[2], c2[2], k))
				];
			}

			function rgbStr(c, a) {
				if (typeof a !== "number") return "rgb(" + c[0] + ", " + c[1] + ", " + c[2] + ")";
				return "rgba(" + c[0] + ", " + c[1] + ", " + c[2] + ", " + a.toFixed(3) + ")";
			}

			function rgbHex(c) {
				var hex = "#";
				for (var i = 0; i < 3; i++) {
					var part = c[i].toString(16);
					hex += part.length < 2 ? "0" + part : part;
				}
				return hex;
			}

			// Maps [0, 1] continuously across Terminal Craft syntax accents (Emerald -> Amber -> Cyan)
			function sampleAccent(t, pal) {
				var u = ((t % 1) + 1) % 1;
				if (u < 0.5) return mixRGB(pal.green, pal.amber, u * 2);
				return mixRGB(pal.amber, pal.cyan, (u - 0.5) * 2);
			}

			function cursorColorT(x, y, w, h) {
				var nx = clamp(x / Math.max(w, 1), 0, 1);
				var ny = clamp(y / Math.max(h, 1), 0, 1);
				return clamp(nx * 0.88 + (ny - 0.5) * 0.24 + 0.06, 0, 1);
			}`;
}

function buildSpotlightCanvasRenderers(): string {
	return `
			function drawDotGrid(ctx, w, h, ptr, ripples, cT, glowRadius, pal) {
				var step = CONFIG.gridStepPx;
				var offsetX = (w % step) * 0.5;
				var offsetY = (h % step) * 0.5;
				var baseAlpha = pal.isLight ? 0.065 : 0.055;
				var boostAlpha = pal.isLight ? 0.36 : 0.44;

				for (var gx = offsetX; gx <= w; gx += step) {
					for (var gy = offsetY; gy <= h; gy += step) {
						var dx = gx - ptr.x;
						var dy = gy - ptr.y;
						var dist = Math.hypot(dx, dy);
						var inf = Math.max(0, 1 - dist / glowRadius) * ptr.strength;
						inf = inf * inf;

						var ripInf = 0;
						for (var r = 0; r < ripples.length; r++) {
							var rip = ripples[r];
							var rd = Math.abs(Math.hypot(gx - rip.x, gy - rip.y) - rip.r);
							if (rd < CONFIG.rippleGridBandPx) {
								ripInf = Math.max(ripInf, (1 - rd / CONFIG.rippleGridBandPx) * rip.alpha);
							}
						}

						var totalInf = Math.min(1, inf + ripInf * 0.72);
						var dotCol = totalInf > 0.02
							? mixRGB(pal.inkMuted, sampleAccent(cT + (dx / glowRadius) * 0.18, pal), totalInf)
							: pal.inkMuted;

						ctx.fillStyle = rgbStr(dotCol, baseAlpha + totalInf * boostAlpha);
						ctx.beginPath();
						ctx.arc(gx, gy, 1.0 + totalInf * 1.15, 0, Math.PI * 2);
						ctx.fill();
					}
				}
			}

			function drawSpotlightWash(ctx, w, h, ptr, accentCore, accentMid, glowRadius, pal) {
				var wash = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, glowRadius * 1.2);
				wash.addColorStop(0, rgbStr(accentCore, (pal.isLight ? 0.11 : 0.13) * ptr.strength));
				wash.addColorStop(0.55, rgbStr(accentMid, (pal.isLight ? 0.04 : 0.05) * ptr.strength));
				wash.addColorStop(1, "rgba(0,0,0,0)");
				ctx.fillStyle = wash;
				ctx.fillRect(0, 0, w, h);
			}

			function drawRipples(ctx, ripples) {
				for (var i = 0; i < ripples.length; i++) {
					var wave = ripples[i];
					ctx.strokeStyle = rgbStr(wave.color, wave.alpha * 0.5);
					ctx.lineWidth = 1.25;
					ctx.beginPath();
					ctx.arc(wave.x, wave.y, wave.r, 0, Math.PI * 2);
					ctx.stroke();
				}
			}`;
}

function buildSpotlightCharUpdater(): string {
	return `
			function updateSpotlightChars(now, state, heroRect, cT, pal) {
				var elapsed = now - state.decodeStart;
				var allDone = true;
				var baseSpotR = state.width < CONFIG.mobileBreakpointPx
					? CONFIG.spotRadiusMobilePx
					: CONFIG.spotRadiusDesktopPx;

				for (var i = 0; i < charSpans.length; i++) {
					var span = charSpans[i];
					var charStart = i * CONFIG.charStaggerMs;
					var charLock = CONFIG.charLockBaseMs + i * CONFIG.charLockStepMs;

					if (state.decodeActive) {
						if (elapsed < charStart) {
							allDone = false;
							span.style.opacity = "0";
							continue;
						}
						span.style.opacity = "1";
						if (elapsed < charLock) {
							allDone = false;
							var tick = Math.floor(elapsed / CONFIG.scrambleTickMs + i * 3);
							span.textContent = CONFIG.scrambleGlyphs.charAt(tick % CONFIG.scrambleGlyphs.length);
							span.classList.add("is-scrambling");
							var dropY = lerp(9, 0, (elapsed - charStart) / (charLock - charStart));
							span.style.setProperty("--ty", dropY.toFixed(1) + "px");
							continue;
						}
						if (!state.charLocked[i]) {
							state.charLocked[i] = true;
							span.textContent = targetWord.charAt(i);
							span.classList.remove("is-scrambling");
							span.classList.add("is-locked-flash");
							(function (targetSpan) {
								setTimeout(function () {
									targetSpan.classList.remove("is-locked-flash");
								}, CONFIG.flashDurationMs);
							})(span);
						}
					}

					var cr = span.getBoundingClientRect();
					var charCenterX = cr.left - heroRect.left + cr.width * 0.5;
					var charCenterY = cr.top - heroRect.top + cr.height * 0.5;
					var localX = state.pointer.x - (cr.left - heroRect.left);
					var localY = state.pointer.y - (cr.top - heroRect.top);

					var cdist = Math.hypot(charCenterX - state.pointer.x, charCenterY - state.pointer.y);
					var prox = Math.max(0, 1 - cdist / CONFIG.charProximityRadiusPx) * state.pointer.strength;
					var smoothProx = prox * prox;

					var ripLift = 0;
					for (var k = 0; k < state.ripples.length; k++) {
						var rw = state.ripples[k];
						var rdist = Math.abs(Math.hypot(charCenterX - rw.x, charCenterY - rw.y) - rw.r);
						if (rdist < CONFIG.rippleCharBandPx) {
							ripLift = Math.max(ripLift, (1 - rdist / CONFIG.rippleCharBandPx) * rw.alpha);
						}
					}

					var letterColorA = sampleAccent(cT + (i / charSpans.length - 0.5) * 0.16, pal);
					var letterColorB = sampleAccent(cT + 0.34, pal);
					var spotR = baseSpotR * clamp(state.pointer.strength + ripLift * 0.5, 0.25, 1.15);

					span.style.setProperty("--lx", localX.toFixed(1) + "px");
					span.style.setProperty("--ly", localY.toFixed(1) + "px");
					span.style.setProperty("--spot-r", spotR.toFixed(0) + "px");
					span.style.setProperty("--c-core", rgbStr(letterColorA));
					span.style.setProperty("--c-mid", rgbStr(letterColorB));
					span.style.setProperty("--ty", (-(smoothProx * 6 + ripLift * 5)).toFixed(2) + "px");
					span.style.setProperty("--sc", (1 + smoothProx * 0.042 + ripLift * 0.028).toFixed(3));
					span.style.setProperty("--glow-r", (smoothProx * (pal.isLight ? 6 : 14)).toFixed(1) + "px");
					span.style.setProperty("--c-glow", rgbStr(letterColorA, (pal.isLight ? 0.22 : 0.4) * smoothProx));
				}

				if (allDone) state.decodeActive = false;
			}`;
}

function buildSpotlightStateHelpers(): string {
	return `
			var state = {
				themeKey: readThemeKey(),
				width: 800,
				height: 480,
				dpr: Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr),
				pointer: { targetX: 280, targetY: 120, x: 280, y: 120, inside: false, hasInteracted: false, strength: 0.65 },
				ripples: [],
				decodeStart: performance.now(),
				decodeActive: true,
				charLocked: [],
				isHeroVisible: true,
				rafId: 0
			};

			var charTimers = [];
			function clearCharTimers(idx) {
				var entry = charTimers[idx];
				if (!entry) return;
				if (entry.bounceTimer) clearTimeout(entry.bounceTimer);
				if (entry.scrambleIv) clearInterval(entry.scrambleIv);
				charTimers[idx] = null;
			}
			function clearAllCharTimers() {
				for (var ti = 0; ti < charSpans.length; ti++) {
					clearCharTimers(ti);
					charSpans[ti].classList.remove("is-bouncing");
				}
			}

			function triggerDecode() {
				clearAllCharTimers();
				state.decodeStart = performance.now();
				state.decodeActive = true;
				state.charLocked = [];
				for (var i = 0; i < charSpans.length; i++) {
					state.charLocked.push(false);
					charSpans[i].classList.remove("is-locked-flash");
					charSpans[i].classList.add("is-scrambling");
					charSpans[i].style.opacity = "0";
					charSpans[i].style.setProperty("--ty", "10px");
				}
			}

			function spawnRipple(x, y, colorOverride) {
				var pal = PALETTES[state.themeKey];
				var cT = cursorColorT(x, y, state.width, state.height);
				state.ripples.push({
					x: x,
					y: y,
					r: 10,
					maxR: Math.max(state.width, state.height) * 0.85,
					alpha: 0.9,
					color: colorOverride || sampleAccent(cT, pal)
				});
			}

			function resizeCanvas() {
				var rect = heroEl.getBoundingClientRect();
				state.width = Math.max(240, Math.round(rect.width));
				state.height = Math.max(200, Math.round(rect.height));
				state.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);

				canvas.width = Math.round(state.width * state.dpr);
				canvas.height = Math.round(state.height * state.dpr);
				ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

				if (!state.pointer.hasInteracted) {
					var wordRect = wordmarkEl.getBoundingClientRect();
					var initialX = wordRect.left - rect.left + wordRect.width * 0.42;
					var initialY = wordRect.top - rect.top + wordRect.height * 0.5;
					state.pointer.x = initialX;
					state.pointer.y = initialY;
					state.pointer.targetX = initialX;
					state.pointer.targetY = initialY;
				}
			}`;
}

function buildSpotlightRenderLoop(): string {
	return `
			function renderFrame(now) {
				state.rafId = 0;
				if (!state.isHeroVisible || document.hidden) return;

				var pal = PALETTES[state.themeKey];
				var wordRect = wordmarkEl.getBoundingClientRect();
				var heroRect = heroEl.getBoundingClientRect();

				if (!state.pointer.inside) {
					var t = now * 0.00075;
					var centerX = wordRect.left - heroRect.left + wordRect.width * 0.5;
					var centerY = wordRect.top - heroRect.top + wordRect.height * 0.5;
					var orbitW = Math.max(80, wordRect.width * 0.36);
					state.pointer.targetX = centerX + Math.cos(t) * orbitW;
					state.pointer.targetY = centerY + Math.sin(t * 1.6) * 26;
					state.pointer.strength = lerp(state.pointer.strength, state.pointer.hasInteracted ? 0.32 : 0.72, 0.04);
				} else {
					state.pointer.strength = lerp(state.pointer.strength, 1.0, 0.14);
				}

				state.pointer.x = lerp(state.pointer.x, state.pointer.targetX, CONFIG.pointerLerp);
				state.pointer.y = lerp(state.pointer.y, state.pointer.targetY, CONFIG.pointerLerp);

				for (var ri = state.ripples.length - 1; ri >= 0; ri--) {
					var rp = state.ripples[ri];
					rp.r += CONFIG.rippleSpeedPx;
					rp.alpha *= CONFIG.rippleDecay;
					if (rp.alpha < 0.02 || rp.r > rp.maxR) state.ripples.splice(ri, 1);
				}

				ctx.clearRect(0, 0, state.width, state.height);

				var cT = cursorColorT(state.pointer.x, state.pointer.y, state.width, state.height);
				var accentCore = sampleAccent(cT, pal);
				var accentMid = sampleAccent(cT + 0.3, pal);
				var glowRadius = state.width < CONFIG.mobileBreakpointPx
					? CONFIG.glowRadiusMobilePx
					: CONFIG.glowRadiusDesktopPx;

				drawDotGrid(ctx, state.width, state.height, state.pointer, state.ripples, cT, glowRadius, pal);
				drawSpotlightWash(ctx, state.width, state.height, state.pointer, accentCore, accentMid, glowRadius, pal);
				drawRipples(ctx, state.ripples);
				updateSpotlightChars(now, state, heroRect, cT, pal);

				var activeHex = rgbHex(accentCore);
				if (swatchEl) swatchEl.style.backgroundColor = activeHex;
				if (hexEl) hexEl.textContent = activeHex;

				state.rafId = requestAnimationFrame(renderFrame);
			}

			function scheduleLoop() {
				if (!state.rafId && state.isHeroVisible && !document.hidden) {
					state.rafId = requestAnimationFrame(renderFrame);
				}
			}`;
}

function buildSpotlightEventBindings(): string {
	return `
			function updatePointerFromEvent(e) {
				var rect = heroEl.getBoundingClientRect();
				state.pointer.inside = true;
				state.pointer.hasInteracted = true;
				state.pointer.targetX = e.clientX - rect.left;
				state.pointer.targetY = e.clientY - rect.top;
				scheduleLoop();
			}

			heroEl.addEventListener("pointermove", updatePointerFromEvent);
			heroEl.addEventListener("pointerenter", updatePointerFromEvent);
			heroEl.addEventListener("pointerleave", function () {
				state.pointer.inside = false;
			});
			heroEl.addEventListener("pointerdown", function (e) {
				var rect = heroEl.getBoundingClientRect();
				var x = e.clientX - rect.left;
				var y = e.clientY - rect.top;
				state.pointer.inside = true;
				state.pointer.hasInteracted = true;
				state.pointer.targetX = x;
				state.pointer.targetY = y;
				spawnRipple(x, y);
				scheduleLoop();
			});

			if (replayBtn) {
				replayBtn.addEventListener("click", function (e) {
					e.stopPropagation();
					var heroRect = heroEl.getBoundingClientRect();
					var wordRect = wordmarkEl.getBoundingClientRect();
					spawnRipple(
						wordRect.left - heroRect.left + wordRect.width * 0.5,
						wordRect.top - heroRect.top + wordRect.height * 0.5,
						PALETTES[state.themeKey].green
					);
					triggerDecode();
					scheduleLoop();
				});
			}

			if ("MutationObserver" in window) {
				new MutationObserver(function () {
					state.themeKey = readThemeKey();
					scheduleLoop();
				}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-colorscheme"] });
			}

			if ("IntersectionObserver" in window) {
				new IntersectionObserver(function (entries) {
					state.isHeroVisible = entries.some(function (entry) {
						return entry.isIntersecting;
					});
					if (state.isHeroVisible) scheduleLoop();
				}, { threshold: 0.01 }).observe(heroEl);
			}

			document.addEventListener("visibilitychange", function () {
				if (!document.hidden) scheduleLoop();
			});

			resizeCanvas();
			if ("ResizeObserver" in window) {
				new ResizeObserver(resizeCanvas).observe(heroEl);
			} else {
				window.addEventListener("resize", resizeCanvas);
			}

			triggerDecode();
			scheduleLoop();`;
}

function buildSpotlightCharInteractions(): string {
	return `
			var comboCount = 0;
			var comboTimer = null;
			function emitWordmarkEvent(combo) {
				if (typeof CustomEvent === "function" && typeof document.dispatchEvent === "function") {
					document.dispatchEvent(new CustomEvent("kyosuke:wordmark-click", { detail: { combo: combo } }));
				}
			}

			for (var ci = 0; ci < charSpans.length; ci++) {
				(function (span, idx) {
					span.addEventListener("click", function (e) {
						if (e && e.stopPropagation) e.stopPropagation();
						var heroRect = heroEl.getBoundingClientRect();
						var cr = span.getBoundingClientRect();
						spawnRipple(cr.left - heroRect.left + cr.width * 0.5, cr.top - heroRect.top + cr.height * 0.5);
						comboCount += 1;
						clearTimeout(comboTimer);
						comboTimer = setTimeout(function () { comboCount = 0; }, 1600);
						emitWordmarkEvent(comboCount);
						if (comboCount >= 5) {
							comboCount = 0;
							triggerDecode();
							scheduleLoop();
							return;
						}
						clearCharTimers(idx);
						span.classList.remove("is-bouncing");
						void span.offsetWidth;
						span.classList.add("is-bouncing");
						var step = 0;
						var orig = span.getAttribute("data-char") || targetWord.charAt(idx);
						var bounceTimer = setTimeout(function () {
							span.classList.remove("is-bouncing");
							if (charTimers[idx]) charTimers[idx].bounceTimer = null;
						}, 500);
						var scIv = setInterval(function () {
							step += 1;
							if (step >= 5) {
								clearInterval(scIv);
								if (charTimers[idx]) charTimers[idx].scrambleIv = null;
								span.textContent = orig;
							} else {
								span.textContent = CONFIG.scrambleGlyphs.charAt((step * 3 + idx) % CONFIG.scrambleGlyphs.length);
							}
						}, 38);
						charTimers[idx] = { bounceTimer: bounceTimer, scrambleIv: scIv };
						scheduleLoop();
					});
				})(charSpans[ci], ci);
			}`;
}

/**
 * Returns the raw home-only client JavaScript powering the Syntax Spotlight animation.
 * Served as a content-hashed external script so HTML stays lightweight and CSP-strict.
 */
export function buildHeroSpotlightJs(): string {
	return `(function () {
			var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			var heroEl = document.getElementById("hero-section");
			var canvas = document.getElementById("hero-spotlight-bg");
			var wordmarkEl = document.getElementById("hero-wordmark");
			if (!heroEl || !canvas || !wordmarkEl) return;

			var ctx = canvas.getContext("2d");
			if (!ctx) return;

			var charSpans = Array.prototype.slice.call(wordmarkEl.querySelectorAll(".spotlight-char"));
			if (charSpans.length === 0) return;

			var CONFIG = ${JSON.stringify(SPOTLIGHT_CONFIG)};
			var PALETTES = ${JSON.stringify(SPOTLIGHT_PALETTES)};
			var targetWord = wordmarkEl.getAttribute("data-word") || CONFIG.word;
			var swatchEl = document.getElementById("hero-telemetry-swatch");
			var hexEl = document.getElementById("hero-telemetry-hex");
			var replayBtn = document.getElementById("hero-spotlight-replay");
${buildSpotlightColorHelpers()}
			if (prefersReducedMotion) {
				return;
			}
${buildSpotlightCanvasRenderers()}
${buildSpotlightCharUpdater()}
${buildSpotlightStateHelpers()}
${buildSpotlightRenderLoop()}
${buildSpotlightEventBindings()}
${buildSpotlightCharInteractions()}
		})();`;
}

export function renderHeroSpotlightScript(scriptHref: string): string {
	return `<script defer src="${escapeHtml(scriptHref)}"></script>`;
}
