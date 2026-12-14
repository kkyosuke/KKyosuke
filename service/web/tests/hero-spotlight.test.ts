import { app } from "../index";
import { HERO_SPOTLIGHT_JS_HREF } from "../src/views/assets";
import {
	buildHeroSpotlightJs,
	HERO_WORDMARK,
	renderHeroSpotlightScript,
	renderHeroWordmark,
	SPOTLIGHT_CONFIG,
	SPOTLIGHT_PALETTES,
} from "../src/views/hero-spotlight";
import { describe, expect, test } from "bun:test";

interface MockRect {
	left: number;
	top: number;
	width: number;
	height: number;
}

type EventHandler = (event: Record<string, unknown>) => void;

class MockClassList {
	private readonly classes = new Set<string>();

	add(...names: string[]): void {
		for (const name of names) this.classes.add(name);
	}

	remove(...names: string[]): void {
		for (const name of names) this.classes.delete(name);
	}

	contains(name: string): boolean {
		return this.classes.has(name);
	}
}

class MockStyle {
	opacity = "1";
	backgroundColor = "";
	private readonly vars = new Map<string, string>();

	setProperty(name: string, value: string): void {
		this.vars.set(name, value);
	}

	getPropertyValue(name: string): string {
		return this.vars.get(name) ?? "";
	}
}

class MockElement {
	readonly classList = new MockClassList();
	readonly style = new MockStyle();
	textContent = "";
	width = 0;
	height = 0;
	private readonly attrs = new Map<string, string>();
	private readonly listeners = new Map<string, EventHandler[]>();
	private rect: MockRect;
	private children: MockElement[] = [];

	constructor(rect: MockRect = { left: 0, top: 0, width: 800, height: 420 }) {
		this.rect = rect;
	}

	setAttribute(name: string, value: string): void {
		this.attrs.set(name, value);
	}

	getAttribute(name: string): string | null {
		return this.attrs.get(name) ?? null;
	}

	addEventListener(type: string, handler: EventHandler): void {
		const list = this.listeners.get(type) ?? [];
		list.push(handler);
		this.listeners.set(type, list);
	}

	dispatch(type: string, event: Record<string, unknown> = {}): void {
		const list = this.listeners.get(type) ?? [];
		for (const handler of list) {
			handler(event);
		}
	}

	getBoundingClientRect(): MockRect {
		return this.rect;
	}

	setChildren(children: MockElement[]): void {
		this.children = children;
	}

	querySelectorAll(_selector: string): MockElement[] {
		return this.children;
	}

	getContext(_type: string): MockCanvasContext {
		return mockCanvasCtxFactory();
	}
}

interface MockCanvasContext {
	strokeCount: number;
	fillCount: number;
	clearCount: number;
	fillStyle: unknown;
	strokeStyle: unknown;
	lineWidth: number;
	setTransform: (...args: number[]) => void;
	clearRect: (...args: number[]) => void;
	beginPath: () => void;
	arc: (...args: number[]) => void;
	fill: () => void;
	stroke: () => void;
	fillRect: (...args: number[]) => void;
	createRadialGradient: () => { addColorStop: () => void };
}

let lastCanvasCtx: MockCanvasContext | null = null;

function mockCanvasCtxFactory(): MockCanvasContext {
	const ctx: MockCanvasContext = {
		strokeCount: 0,
		fillCount: 0,
		clearCount: 0,
		fillStyle: "",
		strokeStyle: "",
		lineWidth: 1,
		setTransform: () => {},
		clearRect: () => {
			ctx.clearCount += 1;
		},
		beginPath: () => {},
		arc: () => {},
		fill: () => {
			ctx.fillCount += 1;
		},
		stroke: () => {
			ctx.strokeCount += 1;
		},
		fillRect: () => {},
		createRadialGradient: () => ({ addColorStop: () => {} }),
	};
	lastCanvasCtx = ctx;
	return ctx;
}

interface HarnessOptions {
	reducedMotion?: boolean;
	initialTheme?: "dark" | "light";
	missingHero?: boolean;
}

function extractSpotlightScriptBody(): string {
	const scriptTag = renderHeroSpotlightScript(HERO_SPOTLIGHT_JS_HREF);
	expect(scriptTag).toBe(
		`<script defer src="${HERO_SPOTLIGHT_JS_HREF}"></script>`,
	);
	return buildHeroSpotlightJs();
}

function runSpotlightHarness(options: HarnessOptions = {}) {
	const {
		reducedMotion = false,
		initialTheme = "dark",
		missingHero = false,
	} = options;

	lastCanvasCtx = null;
	let nowMs = 0;
	let nextRafId = 1;
	let nextTimerId = 1;
	const rafQueue = new Map<number, (ts: number) => void>();
	const timers = new Map<
		number,
		{ at: number; intervalMs: number | null; fn: () => void }
	>();
	const mutationCallbacks: Array<() => void> = [];
	const intersectionCallbacks: Array<
		(entries: Array<{ isIntersecting: boolean }>) => void
	> = [];
	const docListeners = new Map<string, EventHandler[]>();

	const documentElement = new MockElement();
	documentElement.setAttribute("data-theme", initialTheme);

	const heroEl = new MockElement({ left: 0, top: 0, width: 1000, height: 420 });
	const canvasEl = new MockElement({
		left: 0,
		top: 0,
		width: 1000,
		height: 420,
	});
	const wordmarkEl = new MockElement({
		left: 80,
		top: 60,
		width: 480,
		height: 96,
	});
	wordmarkEl.setAttribute("data-word", HERO_WORDMARK);

	const charSpans = Array.from(HERO_WORDMARK).map((ch, idx) => {
		const span = new MockElement({
			left: 80 + idx * 60,
			top: 60,
			width: 56,
			height: 96,
		});
		span.textContent = ch;
		span.setAttribute("data-char", ch);
		return span;
	});
	wordmarkEl.setChildren(charSpans);

	const swatchEl = new MockElement({ left: 900, top: 20, width: 8, height: 8 });
	const hexEl = new MockElement({ left: 912, top: 20, width: 60, height: 16 });
	hexEl.textContent = "#57c596";
	const replayBtn = new MockElement({
		left: 890,
		top: 16,
		width: 88,
		height: 24,
	});

	const elements = new Map<string, MockElement>();
	if (!missingHero) {
		elements.set("hero-section", heroEl);
		elements.set("hero-spotlight-bg", canvasEl);
		elements.set("hero-wordmark", wordmarkEl);
		elements.set("hero-telemetry-swatch", swatchEl);
		elements.set("hero-telemetry-hex", hexEl);
		elements.set("hero-spotlight-replay", replayBtn);
	}

	const mockDocument = {
		hidden: false,
		documentElement,
		getElementById: (id: string) => elements.get(id) ?? null,
		addEventListener: (type: string, handler: EventHandler) => {
			const list = docListeners.get(type) ?? [];
			list.push(handler);
			docListeners.set(type, list);
		},
	};

	const mockWindow = {
		devicePixelRatio: 2,
		matchMedia: (query: string) => ({
			matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
		}),
		MutationObserver: class {
			constructor(cb: () => void) {
				mutationCallbacks.push(cb);
			}
			observe(): void {}
		},
		IntersectionObserver: class {
			constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
				intersectionCallbacks.push(cb);
			}
			observe(): void {}
		},
		ResizeObserver: class {
			observe(): void {}
		},
		addEventListener: () => {},
	};

	const mockPerformance = {
		now: () => nowMs,
	};

	const mockRequestAnimationFrame = (cb: (ts: number) => void): number => {
		const id = nextRafId;
		nextRafId += 1;
		rafQueue.set(id, cb);
		return id;
	};

	const mockSetTimeout = (fn: () => void, delayMs: number): number => {
		const id = nextTimerId;
		nextTimerId += 1;
		timers.set(id, { at: nowMs + delayMs, intervalMs: null, fn });
		return id;
	};

	const mockClearTimeout = (id?: number | null): void => {
		if (typeof id === "number") timers.delete(id);
	};

	const mockSetInterval = (fn: () => void, intervalMs: number): number => {
		const id = nextTimerId;
		nextTimerId += 1;
		const step = Math.max(1, intervalMs);
		timers.set(id, { at: nowMs + step, intervalMs: step, fn });
		return id;
	};

	const mockClearInterval = (id?: number | null): void => {
		if (typeof id === "number") timers.delete(id);
	};

	const scriptBody = extractSpotlightScriptBody();
	const executor = new Function(
		"window",
		"document",
		"performance",
		"requestAnimationFrame",
		"setTimeout",
		"clearTimeout",
		"setInterval",
		"clearInterval",
		"MutationObserver",
		"IntersectionObserver",
		"ResizeObserver",
		scriptBody,
	);

	executor(
		mockWindow,
		mockDocument,
		mockPerformance,
		mockRequestAnimationFrame,
		mockSetTimeout,
		mockClearTimeout,
		mockSetInterval,
		mockClearInterval,
		mockWindow.MutationObserver,
		mockWindow.IntersectionObserver,
		mockWindow.ResizeObserver,
	);

	function stepFrame(deltaMs: number): boolean {
		const targetMs = nowMs + deltaMs;
		while (true) {
			let nextId: number | null = null;
			let nextAt = Number.POSITIVE_INFINITY;
			for (const [id, entry] of timers.entries()) {
				if (entry.at <= targetMs && entry.at < nextAt) {
					nextAt = entry.at;
					nextId = id;
				}
			}
			if (nextId === null) break;
			const entry = timers.get(nextId);
			if (!entry) continue;
			nowMs = entry.at;
			if (entry.intervalMs !== null) {
				entry.at += entry.intervalMs;
			} else {
				timers.delete(nextId);
			}
			entry.fn();
		}
		nowMs = targetMs;
		const pending = Array.from(rafQueue.entries());
		if (pending.length === 0) return false;
		rafQueue.clear();
		for (const [, cb] of pending) {
			cb(nowMs);
		}
		return true;
	}

	function setTheme(theme: "dark" | "light"): void {
		documentElement.setAttribute("data-theme", theme);
		for (const cb of mutationCallbacks) cb();
	}

	function setColorScheme(scheme: string): void {
		documentElement.setAttribute("data-colorscheme", scheme);
		for (const cb of mutationCallbacks) cb();
	}

	function setHeroIntersecting(isIntersecting: boolean): void {
		for (const cb of intersectionCallbacks) {
			cb([{ isIntersecting }]);
		}
	}

	function setDocumentHidden(hidden: boolean): void {
		mockDocument.hidden = hidden;
		const handlers = docListeners.get("visibilitychange") ?? [];
		for (const handler of handlers) handler({});
	}

	return {
		heroEl,
		canvasEl,
		charSpans,
		swatchEl,
		hexEl,
		replayBtn,
		stepFrame,
		setTheme,
		setColorScheme,
		setHeroIntersecting,
		setDocumentHidden,
		getPendingRafCount: () => rafQueue.size,
		getActiveTimerCount: () => timers.size,
		getCanvasCtx: () => lastCanvasCtx,
	};
}

describe("Hero Syntax Spotlight markup, styles, and runtime behavior", () => {
	test("renderHeroWordmark emits accessible kkyosuke characters and prompt controls", () => {
		const html = renderHeroWordmark();
		expect(html).toContain(`<span class="sr-only">${HERO_WORDMARK}</span>`);
		expect(html).toContain('class="hero-wordmark-chars" aria-hidden="true"');
		expect(html).toContain('id="hero-typed-cmd"');
		expect(html).toContain('data-command="whoami --verbose"');
		expect(html).toContain('id="hero-spotlight-replay"');

		const charMatches = Array.from(
			html.matchAll(/data-char="([^"]+)"[^>]*>([^<]+)<\/span>/g),
		);
		expect(charMatches.length).toBe(HERO_WORDMARK.length);
		expect(charMatches.map((m) => m[1]).join("")).toBe(HERO_WORDMARK);
		expect(charMatches.map((m) => m[2]).join("")).toBe(HERO_WORDMARK);
	});

	test("generated client script has valid syntax and exposes expected palettes", () => {
		const scriptBody = extractSpotlightScriptBody();
		expect(() => new Function(scriptBody)).not.toThrow();
		expect(SPOTLIGHT_PALETTES.dark.green).toEqual([87, 197, 150]);
		expect(SPOTLIGHT_PALETTES.light.green).toEqual([29, 110, 79]);
		expect(SPOTLIGHT_CONFIG.word).toBe("kkyosuke");
	});

	test("decode entrance scrambles characters then settles cleanly onto kkyosuke", () => {
		const harness = runSpotlightHarness();

		// Early frame: characters are still scrambling
		harness.stepFrame(120);
		expect(
			harness.charSpans.some((span) =>
				span.classList.contains("is-scrambling"),
			),
		).toBe(true);

		// Advance past full decode lock + flash settle window
		for (let i = 0; i < 20; i++) {
			harness.stepFrame(80);
		}

		expect(harness.charSpans.map((span) => span.textContent).join("")).toBe(
			HERO_WORDMARK,
		);
		for (const span of harness.charSpans) {
			expect(span.classList.contains("is-scrambling")).toBe(false);
			expect(span.classList.contains("is-locked-flash")).toBe(false);
			expect(span.style.opacity).toBe("1");
		}
	});

	test("pointer movement updates per-character spotlight vars and shifts telemetry hex across the spectrum", () => {
		const harness = runSpotlightHarness();

		// Settle decode entrance first
		for (let i = 0; i < 16; i++) harness.stepFrame(80);

		// Move pointer to far left (Emerald region)
		harness.heroEl.dispatch("pointermove", { clientX: 60, clientY: 100 });
		for (let i = 0; i < 25; i++) harness.stepFrame(16);
		const leftHex = harness.hexEl.textContent;
		const leftCore = harness.charSpans[0]?.style.getPropertyValue("--c-core");

		// Move pointer to far right (Cyan region)
		harness.heroEl.dispatch("pointermove", { clientX: 940, clientY: 120 });
		for (let i = 0; i < 25; i++) harness.stepFrame(16);
		const rightHex = harness.hexEl.textContent;
		const rightLx = harness.charSpans[7]?.style.getPropertyValue("--lx");

		expect(leftHex).toMatch(/^#[0-9a-f]{6}$/);
		expect(rightHex).toMatch(/^#[0-9a-f]{6}$/);
		expect(rightHex).not.toBe(leftHex);
		expect(leftCore).toContain("rgb(");
		expect(rightLx).toContain("px");
	});

	test("pointerdown emits canvas ripple and replay button restarts decode cleanly", () => {
		const harness = runSpotlightHarness();
		for (let i = 0; i < 16; i++) harness.stepFrame(80);

		harness.heroEl.dispatch("pointerdown", { clientX: 300, clientY: 110 });
		harness.stepFrame(16);
		expect(harness.getCanvasCtx()?.strokeCount).toBeGreaterThan(0);

		// Click replay pill
		let stopped = false;
		harness.replayBtn.dispatch("click", {
			stopPropagation: () => {
				stopped = true;
			},
		});
		expect(stopped).toBe(true);
		expect(harness.charSpans[0]?.classList.contains("is-scrambling")).toBe(
			true,
		);

		// Verify replay resolves back to kkyosuke
		for (let i = 0; i < 20; i++) harness.stepFrame(80);
		expect(harness.charSpans.map((span) => span.textContent).join("")).toBe(
			HERO_WORDMARK,
		);
	});

	test("switches palette live when document data-theme toggles between dark and light", () => {
		const harness = runSpotlightHarness({ initialTheme: "dark" });
		for (let i = 0; i < 16; i++) harness.stepFrame(80);

		harness.heroEl.dispatch("pointermove", { clientX: 50, clientY: 100 });
		for (let i = 0; i < 25; i++) harness.stepFrame(16);
		const darkHex = harness.hexEl.textContent;

		harness.setTheme("light");
		harness.stepFrame(16);
		const lightHex = harness.hexEl.textContent;

		expect(darkHex).not.toBe(lightHex);
		expect(lightHex).toMatch(/^#[0-9a-f]{6}$/);
	});

	test("respects prefers-reduced-motion by skipping rAF loop and preserving static wordmark", () => {
		const harness = runSpotlightHarness({ reducedMotion: true });
		expect(harness.getPendingRafCount()).toBe(0);
		expect(harness.charSpans.map((span) => span.textContent).join("")).toBe(
			HERO_WORDMARK,
		);
		for (const span of harness.charSpans) {
			expect(span.classList.contains("is-scrambling")).toBe(false);
		}
	});

	test("pauses animation loop when hero leaves viewport or tab is hidden, then resumes", () => {
		const harness = runSpotlightHarness();
		expect(harness.getPendingRafCount()).toBe(1);

		harness.setHeroIntersecting(false);
		harness.stepFrame(16);
		expect(harness.getPendingRafCount()).toBe(0);

		harness.setHeroIntersecting(true);
		expect(harness.getPendingRafCount()).toBe(1);

		harness.setDocumentHidden(true);
		harness.stepFrame(16);
		expect(harness.getPendingRafCount()).toBe(0);

		harness.setDocumentHidden(false);
		expect(harness.getPendingRafCount()).toBe(1);
	});

	test("exits safely without throwing when hero DOM elements are missing", () => {
		expect(() => runSpotlightHarness({ missingHero: true })).not.toThrow();
	});

	test("only injects hero spotlight markup/script on home route and ships matching CSS", async () => {
		const homeEnRes = await app.fetch(new Request("http://localhost/?lang=en"));
		expect(homeEnRes.status).toBe(200);
		const homeEnHtml = await homeEnRes.text();
		expect(homeEnHtml).toContain('id="hero-wordmark"');
		expect(homeEnHtml).toContain('id="hero-spotlight-bg"');
		expect(homeEnHtml).toContain(
			`<script defer src="${HERO_SPOTLIGHT_JS_HREF}"></script>`,
		);

		const scriptRes = await app.fetch(
			new Request(`http://localhost${HERO_SPOTLIGHT_JS_HREF}`),
		);
		expect(scriptRes.status).toBe(200);
		expect(await scriptRes.text()).toContain("updateSpotlightChars");

		for (const path of ["/about", "/products", "/work", "/docs"]) {
			const res = await app.fetch(new Request(`http://localhost${path}`));
			expect(res.status).toBe(200);
			const html = await res.text();
			expect(html).not.toContain('id="hero-spotlight-bg"');
			expect(html).not.toContain("/hero-spotlight.js");
		}

		const cssRes = await app.fetch(new Request("http://localhost/styles.css"));
		expect(cssRes.status).toBe(200);
		const css = await cssRes.text();
		expect(css).toContain(".hero-has-spotlight");
		expect(css).toContain(".hero-spotlight-bg");
		expect(css).toContain(".spotlight-char");
		expect(css).toContain(".hero-telemetry");
		expect(css).toContain(".sr-only");
	});

	test("cancels overlapping click bounce timers, clears scramble intervals on 5x combo decode, allows click bubbling, and rejects prototype colorscheme names", () => {
		const harness = runSpotlightHarness();
		// Complete initial decode
		for (let i = 0; i < 20; i++) harness.stepFrame(80);
		const firstChar = harness.charSpans[0];
		expect(firstChar).toBeDefined();
		if (!firstChar) return;

		// Click at t=0 -> bounce active; click does NOT call stopPropagation so overlays dismiss naturally
		let stopped = false;
		firstChar.dispatch("click", {
			stopPropagation: () => {
				stopped = true;
			},
		});
		expect(stopped).toBe(false);
		expect(firstChar.classList.contains("is-bouncing")).toBe(true);

		// Advance 300ms (past 5*38ms scramble, before 500ms bounce end) and click again
		harness.stepFrame(300);
		expect(firstChar.classList.contains("is-bouncing")).toBe(true);
		expect(firstChar.textContent).toBe("k");
		firstChar.dispatch("click", {});

		// Advance 250ms (t=550ms, past first 500ms bounce timer): must STILL be bouncing because first timer was cancelled
		harness.stepFrame(250);
		expect(firstChar.classList.contains("is-bouncing")).toBe(true);

		// Advance 300ms (t=850ms, past second bounce timer at t=800ms): bounce finishes cleanly
		harness.stepFrame(300);
		expect(firstChar.classList.contains("is-bouncing")).toBe(false);
		expect(firstChar.textContent).toBe("k");

		// Reset combo window, then fire 4 clicks (leaving live bounceTimer + scIv) followed by 5th combo click
		harness.stepFrame(1700);
		for (let i = 0; i < 4; i++) firstChar.dispatch("click", {});
		expect(harness.getActiveTimerCount()).toBe(3);
		firstChar.dispatch("click", {});
		// 5th click triggers triggerDecode -> clearAllCharTimers cancels both bounceTimer and scIv (leaving only comboTimer)
		expect(harness.getActiveTimerCount()).toBe(1);
		expect(firstChar.classList.contains("is-bouncing")).toBe(false);
		expect(firstChar.classList.contains("is-scrambling")).toBe(true);

		// Stepping across decode completion + extra 38ms scramble intervals must never corrupt settled text
		for (let i = 0; i < 25; i++) harness.stepFrame(80);
		expect(harness.charSpans.map((span) => span.textContent).join("")).toBe(
			HERO_WORDMARK,
		);
		harness.stepFrame(38);
		harness.stepFrame(38);
		expect(harness.charSpans.map((span) => span.textContent).join("")).toBe(
			HERO_WORDMARK,
		);
		expect(harness.getActiveTimerCount()).toBe(0);

		// Valid extra colorscheme and malicious Object.prototype key both render safely without throwing
		harness.setColorScheme("everforest");
		harness.stepFrame(32);
		expect(harness.hexEl.textContent).toMatch(/^#[0-9a-f]{6}$/);

		harness.setColorScheme("toString");
		expect(() => harness.stepFrame(32)).not.toThrow();
		expect(harness.hexEl.textContent).toMatch(/^#[0-9a-f]{6}$/);
	});
});
