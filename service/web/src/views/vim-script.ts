/**
 * Modular client-side script generator for kyosuke.dev Terminal Craft & Neovim UX.
 *
 * Implements:
 * - 01: Smear Cursor Glide (header nav, Hero buffer tabs, /products filter bar)
 * - 02: Relative Line Number + Cursorline + Interactive Hero Buffer focus (j/k/y/Enter)
 * - 05: Yank Highlight (vim.highlight.on_yank) & bottom-left Vim echo toast (including Jiku code blocks)
 * - 06: Noice ':' Command Bar, Telescope '⌘K' Fuzzy Finder (match highlight) & Live Grep
 * - 08: In-Page Vim Search ('/' incsearch/hlsearch, n/N + Beacon, :noh)
 * - 09: Option A 'which-key.nvim' ('?' header button / '?' key) & 'flash.nvim' ('f'/'s')
 * - 10: Normal motions (j/k/gg/G/^d/^u) + showcmd HUD, Theme Ripple, Hairline Spotlight,
 *       Reading Progress, Aerial Outline scroll spy, scroll-triggered command typing, :zen, :blame
 */

import {
	CONTACT_EMAIL,
	LEGAL_PATH,
	PERSONAL_BRAND_NAME,
	PRIVACY_PATH,
	SECURITY_PATH,
	TERMS_PATH,
} from "../config/constants";
import { renderPlayfulClientJs } from "./playful-script";

function renderCoreHelpersJs(): string {
	return `
			var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			var shortcutRoutes = { "0": "/", "1": "/about", "2": "/products", "3": "/work", "4": "/docs" };
			var smearUpdaters = [];
			var echoTimer = null;
			var showcmdTimer = null;
			var statusMode = document.getElementById("status-mode");
			var defaultModeLabel = statusMode ? (statusMode.textContent || "NORMAL") : "NORMAL";

			function getCurrentLang() {
				return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "ja";
			}

			function escapeClientHtml(str) {
				return String(str || "")
					.replace(/&/g, "&amp;")
					.replace(/</g, "&lt;")
					.replace(/>/g, "&gt;")
					.replace(/"/g, "&quot;");
			}

			function setStatusMode(label, modeAttr) {
				if (!statusMode) return;
				statusMode.textContent = label || defaultModeLabel;
				if (modeAttr) {
					statusMode.setAttribute("data-mode", modeAttr);
				} else {
					statusMode.removeAttribute("data-mode");
				}
			}

			function flashShowCmd(keys) {
				var hud = document.getElementById("vim-showcmd");
				if (!hud || !keys) return;
				hud.textContent = keys;
				hud.removeAttribute("hidden");
				clearTimeout(showcmdTimer);
				showcmdTimer = setTimeout(function () {
					hud.setAttribute("hidden", "");
				}, 950);
			}

			function showVimEcho(message, isError) {
				var toast = document.getElementById("vim-echo-toast");
				var textEl = document.getElementById("vim-echo-text");
				if (!toast || !textEl || !message) return;
				textEl.textContent = message;
				toast.classList.toggle("is-error", Boolean(isError));
				toast.removeAttribute("hidden");
				toast.classList.remove("is-visible");
				void toast.offsetWidth;
				toast.classList.add("is-visible");
				clearTimeout(echoTimer);
				echoTimer = setTimeout(function () {
					toast.classList.remove("is-visible");
					setTimeout(function () {
						if (!toast.classList.contains("is-visible")) {
							toast.setAttribute("hidden", "");
						}
					}, 200);
				}, 2300);
			}

			function syncAllSmearTracks() {
				smearUpdaters.forEach(function (fn) { fn(); });
			}

			function applyLangState(lang) {
				document.documentElement.setAttribute("data-lang", lang);
				document.documentElement.setAttribute("lang", lang);
				try {
					localStorage.setItem("kyosuke-lang", lang);
				} catch (_) {}

				var jaBtn = document.getElementById("lang-ja");
				var enBtn = document.getElementById("lang-en");
				if (jaBtn) jaBtn.setAttribute("aria-pressed", String(lang === "ja"));
				if (enBtn) enBtn.setAttribute("aria-pressed", String(lang === "en"));

				document.querySelectorAll("[data-doc-slug]").forEach(function (el) {
					var slug = el.getAttribute("data-doc-slug");
					if (slug) {
						el.setAttribute("href", "/docs/" + lang + "/" + slug);
					}
				});

				requestAnimationFrame(syncAllSmearTracks);
			}

			function setTheme(next, announce, originX, originY) {
				var resolvedScheme = next === "light" ? "terminal-paper" : "graphite-dark";
				applyColorScheme(resolvedScheme, Boolean(announce), originX, originY);
			}

			function toggleTheme(announce, originX, originY) {
				var current = document.documentElement.getAttribute("data-theme") || "dark";
				setTheme(current === "dark" ? "light" : "dark", announce, originX, originY);
			}

			function switchLanguage(nextLang, announce) {
				var targetLang = nextLang === "en" ? "en" : "ja";
				var btn = document.getElementById(targetLang === "en" ? "lang-en" : "lang-ja");
				var targetHref = btn ? btn.getAttribute("data-lang-href") : null;
				try {
					localStorage.setItem("kyosuke-lang", targetLang);
				} catch (_) {}
				if (targetHref) {
					window.location.href = targetHref;
					return;
				}
				applyLangState(targetLang);
				if (announce) {
					showVimEcho("locale = " + targetLang);
				}
			}

			function toggleZenMode(forceState) {
				var next = typeof forceState === "boolean"
					? forceState
					: !document.documentElement.classList.contains("is-zen");
				document.documentElement.classList.toggle("is-zen", next);
				var exitBtn = document.getElementById("vim-zen-exit");
				if (exitBtn) {
					if (next) exitBtn.removeAttribute("hidden");
					else exitBtn.setAttribute("hidden", "");
				}
				setStatusMode(next ? "ZEN" : defaultModeLabel, next ? "zen" : "");
				showVimEcho(next ? "zen-mode enabled (Esc / :zen)" : "zen-mode disabled");
				requestAnimationFrame(syncAllSmearTracks);
			}

			function toggleBlameMode(forceState) {
				var next = typeof forceState === "boolean"
					? forceState
					: !document.documentElement.classList.contains("is-blame");
				document.documentElement.classList.toggle("is-blame", next);
				showVimEcho(next ? "git blame annotations: ON" : "git blame annotations: OFF");
			}`;
}

function renderSmearCursorJs(): string {
	return `
			// 01: Smear Cursor Glide for nav, terminal buffer tabs, and product filter bar
			function createSmearController(container, items, options) {
				if (!container || !items || items.length === 0) return;
				var indicator = document.createElement("span");
				indicator.className = options.className;
				indicator.setAttribute("aria-hidden", "true");
				container.classList.add("has-smear");
				container.insertBefore(indicator, container.firstChild);

				var lastLeft = null;
				var lastTop = null;
				var smearTimer = null;

				function applyPosition(target) {
					var left = target.offsetLeft;
					var top = target.offsetTop;
					indicator.style.width = target.offsetWidth + "px";
					if (options.trackY) {
						indicator.style.height = target.offsetHeight + "px";
						indicator.style.transform = "translate(" + left + "px, " + top + "px)";
					} else {
						indicator.style.transform = "translateX(" + left + "px)";
					}
					return { left: left, top: top };
				}

				function moveTo(target, animate) {
					if (!target || target.offsetWidth === 0) {
						indicator.classList.remove("is-ready");
						return;
					}
					var accent = options.getAccent ? options.getAccent(target) : "";
					if (accent) indicator.setAttribute("data-accent", accent);
					else indicator.removeAttribute("data-accent");

					if (!animate || prefersReducedMotion || lastLeft === null) {
						indicator.classList.add("no-anim");
						var initPos = applyPosition(target);
						indicator.classList.add("is-ready");
						void indicator.offsetWidth;
						indicator.classList.remove("no-anim");
						lastLeft = initPos.left;
						lastTop = initPos.top;
					} else {
						var pos = applyPosition(target);
						var dist = Math.abs(pos.left - lastLeft) + Math.abs(pos.top - (lastTop || 0));
						indicator.classList.add("is-ready");
						if (dist > 6) {
							indicator.classList.add("is-smearing");
							clearTimeout(smearTimer);
							smearTimer = setTimeout(function () {
								indicator.classList.remove("is-smearing");
							}, 170);
						}
						lastLeft = pos.left;
						lastTop = pos.top;
					}
				}

				function sync(animate) {
					var active = options.getActive();
					if (active) {
						moveTo(active, Boolean(animate));
					} else {
						indicator.classList.remove("is-ready");
						lastLeft = null;
					}
				}

				if (options.trackHover) {
					items.forEach(function (item) {
						item.addEventListener("mouseenter", function () { moveTo(item, true); });
						item.addEventListener("focus", function () { moveTo(item, true); });
					});
					container.addEventListener("mouseleave", function () { sync(true); });
					container.addEventListener("focusout", function (e) {
						if (!container.contains(e.relatedTarget)) sync(true);
					});
				} else {
					items.forEach(function (item) {
						item.addEventListener("click", function () {
							requestAnimationFrame(function () { sync(true); });
						});
					});
				}

				smearUpdaters.push(function () { sync(false); });
				requestAnimationFrame(function () { sync(false); });
			}

			function initSmearTracks() {
				var navList = document.querySelector(".nav-links");
				if (navList) {
					var navLinks = Array.from(navList.querySelectorAll("a"));
					createSmearController(navList, navLinks, {
						className: "smear-nav-indicator",
						trackHover: true,
						getActive: function () { return navList.querySelector("a.is-active"); },
						getAccent: function (el) { return el.classList.contains("nav-work") ? "green" : "amber"; }
					});
				}

				document.querySelectorAll(".term-tabs").forEach(function (tabsWrap) {
					var tabBtns = Array.from(tabsWrap.querySelectorAll('[role="tab"]'));
					createSmearController(tabsWrap, tabBtns, {
						className: "smear-pill",
						trackHover: false,
						trackY: true,
						getActive: function () { return tabsWrap.querySelector('[role="tab"][aria-selected="true"]'); }
					});
				});

				document.querySelectorAll(".filter-bar").forEach(function (filterWrap) {
					var filterBtns = Array.from(filterWrap.querySelectorAll(".filter-btn"));
					createSmearController(filterWrap, filterBtns, {
						className: "smear-pill smear-pill-amber",
						trackHover: false,
						trackY: true,
						getActive: function () { return filterWrap.querySelector('.filter-btn[aria-pressed="true"]'); }
					});
				});

				window.addEventListener("resize", syncAllSmearTracks, { passive: true });
				window.addEventListener("load", syncAllSmearTracks, { once: true });
				if (document.fonts && document.fonts.ready) {
					document.fonts.ready.then(function () {
						syncAllSmearTracks();
						relBufferSyncs.forEach(function (fn) { fn(); });
					});
				}
			}`;
}

function renderRelativeNumberJs(): string {
	return `
			// 02: Relative Line Number + Cursorline + Interactive Hero Buffer focus (j/k/y/Enter)
			var relBufferSyncs = [];
			var heroBufferState = { focused: false, activePanel: null, controllers: [] };

			function setHeroBufferFocus(focused) {
				var termWin = document.querySelector("[data-interactive-buffer]");
				if (!termWin) return;
				heroBufferState.focused = Boolean(focused);
				termWin.classList.toggle("is-buffer-focused", heroBufferState.focused);
				if (heroBufferState.focused) {
					setStatusMode("BUFFER", "buffer");
				} else if (!document.documentElement.classList.contains("is-zen")) {
					setStatusMode(defaultModeLabel, "");
				}
				relBufferSyncs.forEach(function (fn) { fn(); });
			}

			function initRelativeBuffer(panel) {
				var rows = Array.from(panel.querySelectorAll(".buffer-line"));
				if (rows.length === 0) return;

				panel.classList.add("has-relnum");
				var cursorline = document.createElement("div");
				cursorline.className = "buffer-cursorline";
				cursorline.setAttribute("aria-hidden", "true");
				panel.insertBefore(cursorline, panel.firstChild);

				var activeIdx = rows.length > 1 ? 1 : 0;
				var posEl = document.getElementById("term-cursor-pos");

				function render(idx, updateFooter) {
					activeIdx = Math.max(0, Math.min(rows.length - 1, idx));
					var activeRow = rows[activeIdx];
					if (activeRow && activeRow.offsetHeight > 0) {
						cursorline.style.height = activeRow.offsetHeight + "px";
						cursorline.style.transform = "translateY(" + activeRow.offsetTop + "px)";
						cursorline.classList.add("is-ready");
					}

					rows.forEach(function (row, i) {
						var isCur = i === activeIdx;
						row.classList.toggle("is-active-line", isCur);
						var ln = row.querySelector(".ln");
						if (ln) {
							ln.textContent = isCur
								? String(i + 1).padStart(2, "0")
								: String(Math.abs(i - activeIdx));
						}
					});

					if (updateFooter && posEl && !panel.hasAttribute("hidden")) {
						posEl.textContent = heroBufferState.focused
							? "Ln " + String(activeIdx + 1).padStart(2, "0") + " · BUFFER (j/k · y · ↵ · Esc)"
							: "Ln " + String(activeIdx + 1).padStart(2, "0") + " · relnum";
					}
				}

				rows.forEach(function (row, i) {
					row.addEventListener("mouseenter", function () { render(i, true); });
					row.addEventListener("click", function (e) {
						render(i, true);
						if (!e.target || !e.target.closest("a")) {
							setHeroBufferFocus(true);
						}
					});
				});

				var controller = {
					panel: panel,
					move: function (delta) {
						render(activeIdx + delta, true);
					},
					yankCurrent: function () {
						var row = rows[activeIdx];
						if (!row) return;
						var text = row.getAttribute("data-yank") || (row.textContent || "").trim();
						if (navigator.clipboard && navigator.clipboard.writeText) {
							navigator.clipboard.writeText(text).catch(function () {});
						}
						triggerYankHighlight(row, text);
						flashShowCmd("y");
					},
					openCurrent: function () {
						var row = rows[activeIdx];
						var link = row ? row.querySelector("a") : null;
						if (link) {
							link.click();
						} else {
							showVimEcho("No link on line " + (activeIdx + 1));
						}
					}
				};
				heroBufferState.controllers.push(controller);

				var syncFn = function () {
					if (!panel.hasAttribute("hidden")) {
						heroBufferState.activePanel = controller;
						render(activeIdx, true);
					}
				};
				relBufferSyncs.push(syncFn);
				requestAnimationFrame(syncFn);
			}

			function handleHeroBufferKey(key) {
				if (!heroBufferState.focused || !heroBufferState.activePanel) return false;
				var ctrl = heroBufferState.activePanel;
				if (key === "j" || key === "ArrowDown") {
					ctrl.move(1);
					flashShowCmd("j");
					return true;
				}
				if (key === "k" || key === "ArrowUp") {
					ctrl.move(-1);
					flashShowCmd("k");
					return true;
				}
				if (key === "y") {
					ctrl.yankCurrent();
					return true;
				}
				if (key === "Enter") {
					ctrl.openCurrent();
					return true;
				}
				if (key === "Escape") {
					setHeroBufferFocus(false);
					return true;
				}
				return false;
			}

			function initRelativeProjectList() {
				document.querySelectorAll(".project-list[data-relnum-list]").forEach(function (list) {
					var rows = Array.from(list.querySelectorAll(".project-row"));
					if (rows.length === 0) return;

					list.classList.add("has-relnum");
					var cursorline = document.createElement("div");
					cursorline.className = "project-cursorline";
					cursorline.setAttribute("aria-hidden", "true");
					list.insertBefore(cursorline, list.firstChild);

					var activeIdx = 0;
					function render(idx, showBar) {
						activeIdx = Math.max(0, Math.min(rows.length - 1, idx));
						var activeRow = rows[activeIdx];
						if (showBar && activeRow && activeRow.offsetHeight > 0) {
							cursorline.style.height = activeRow.offsetHeight + "px";
							cursorline.style.transform = "translateY(" + activeRow.offsetTop + "px)";
							cursorline.classList.add("is-ready");
						} else if (!showBar) {
							cursorline.classList.remove("is-ready");
						}

						rows.forEach(function (row, i) {
							var isCur = i === activeIdx;
							row.classList.toggle("is-active-row", showBar && isCur);
							var ln = row.querySelector(".project-ln");
							if (ln) {
								ln.textContent = isCur
									? String(i + 1).padStart(2, "0")
									: String(Math.abs(i - activeIdx));
							}
						});
					}

					rows.forEach(function (row, i) {
						row.addEventListener("mouseenter", function () { render(i, true); });
						row.addEventListener("focus", function () { render(i, true); });
					});
					list.addEventListener("mouseleave", function () { render(activeIdx, false); });
					render(0, false);
				});
			}`;
}

function renderYankFlashJs(): string {
	return `
			// 05: Yank Highlight (vim.highlight.on_yank) for contact, MCP, architecture & Jiku code blocks
			function triggerYankHighlight(targetEl, copiedText) {
				if (targetEl) {
					targetEl.classList.remove("is-yanked");
					void targetEl.offsetWidth;
					targetEl.classList.add("is-yanked");
				}
				var lines = String(copiedText || "").split("\\n").length;
				if (lines > 1) {
					showVimEcho(lines + ' lines yanked to "+');
				} else {
					var preview = copiedText.length > 40 ? copiedText.slice(0, 37) + "..." : copiedText;
					showVimEcho('yanked "' + preview + '" to "+');
				}
			}

			function copyWithYankFeedback(btn, text, targetEl) {
				if (!text) return;
				var original = btn ? (btn.textContent || "copy") : "copy";
				function onSuccess() {
					if (btn) {
						btn.textContent = "✓ yanked";
						btn.classList.add("is-copied");
						setTimeout(function () {
							btn.textContent = original;
							btn.classList.remove("is-copied");
						}, 1500);
					}
					triggerYankHighlight(targetEl, text);
					flashShowCmd("yy");
				}

				if (navigator.clipboard && navigator.clipboard.writeText) {
					navigator.clipboard.writeText(text).then(onSuccess).catch(onSuccess);
				} else {
					onSuccess();
				}
			}

			function initYankControls() {
				document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
					btn.addEventListener("click", function () {
						var text = btn.getAttribute("data-copy-text") || "";
						var card = btn.closest(".contact-card");
						var mcpBox = btn.closest(".mcp-cmd-box");
						var archPanel = btn.closest(".arch-panel");
						var targetEl = card
							? card.querySelector(".yank-target, .contact-value")
							: mcpBox
								? mcpBox.querySelector(".mcp-cmd-pre")
								: archPanel
									? archPanel.querySelector(".arch-pre")
									: null;
						copyWithYankFeedback(btn, text, targetEl);
					});
				});

				// Progressive yy copy button & yank highlight on Jiku code blocks in /docs/*
				document
					.querySelectorAll(".reader-article-jiku pre:not([data-mermaid])")
					.forEach(function (pre) {
						var code = pre.querySelector("code");
						if (!code) return;
						var nativeCodeContainer = pre.closest(".code-tab-panel, .code-box");
						if (nativeCodeContainer) {
							var nativeCopyBtn =
								nativeCodeContainer.querySelector("[data-copy-code]");
							if (nativeCopyBtn && !nativeCopyBtn.dataset.vimYankBound) {
								nativeCopyBtn.dataset.vimYankBound = "1";
								nativeCopyBtn.addEventListener("click", function () {
									triggerYankHighlight(pre, code.textContent || "");
								});
							}
							return;
						}
						if (pre.querySelector(".jiku-pre-copy")) return;
						var btn = document.createElement("button");
						btn.type = "button";
						btn.className = "copy-btn jiku-pre-copy";
						btn.textContent = "yy copy";
						btn.setAttribute("aria-label", "Copy code snippet");
						btn.addEventListener("click", function () {
							copyWithYankFeedback(btn, code.textContent || "", pre);
						});
						pre.appendChild(btn);
					});
			}`;
}

function renderInPageSearchJs(): string {
	return `
			// 08: In-Page Vim Search ('/' incsearch + hlsearch + n/N + Beacon + :noh)
			function spawnBeacon(rect) {
				if (!rect || (rect.width === 0 && rect.height === 0) || prefersReducedMotion) return;
				var beacon = document.createElement("div");
				beacon.className = "vim-beacon";
				beacon.style.left = Math.max(0, rect.left - 4) + "px";
				beacon.style.top = Math.max(0, rect.top - 3) + "px";
				beacon.style.width = (rect.width + 8) + "px";
				beacon.style.height = (rect.height + 6) + "px";
				document.body.appendChild(beacon);
				setTimeout(function () { beacon.remove(); }, 700);
			}

			function initInPageSearch(onSwitchToGrep) {
				var bar = document.getElementById("vim-search-bar");
				var input = document.getElementById("vim-search-input");
				var countEl = document.getElementById("vim-search-count");
				var prevBtn = document.getElementById("vim-search-prev");
				var nextBtn = document.getElementById("vim-search-next");
				var toGrepBtn = document.getElementById("vim-search-to-grep");
				var clearBtn = document.getElementById("vim-search-clear");
				if (!bar || !input || !countEl) return null;

				var useCustomHighlight = typeof CSS !== "undefined" && "highlights" in CSS && typeof window.Highlight === "function";
				var state = { open: false, openedAt: 0, query: "", ranges: [], marks: [], activeIdx: -1 };

				function clearVisuals() {
					if (useCustomHighlight) {
						CSS.highlights.delete("vim-search-all");
						CSS.highlights.delete("vim-search-active");
					}
					state.marks.forEach(function (mark) {
						if (mark.parentNode) {
							mark.replaceWith(document.createTextNode(mark.textContent || ""));
						}
					});
					state.marks = [];
					state.ranges = [];
					state.activeIdx = -1;
				}

				function collectVisibleTextNodes(root) {
					var nodes = [];
					var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
						acceptNode: function (node) {
							if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
							var p = node.parentElement;
							if (!p) return NodeFilter.FILTER_REJECT;
							var tag = p.tagName;
							if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return NodeFilter.FILTER_REJECT;
							if (p.closest("[hidden]") || p.closest(".sr-only")) return NodeFilter.FILTER_REJECT;
							var cs = window.getComputedStyle(p);
							if (cs.display === "none" || cs.visibility === "hidden") return NodeFilter.FILTER_REJECT;
							return NodeFilter.FILTER_ACCEPT;
						}
					});
					var cur;
					while ((cur = walker.nextNode())) nodes.push(cur);
					return nodes;
				}

				function getMatchCount() {
					return useCustomHighlight ? state.ranges.length : state.marks.length;
				}

				function updateActive(shouldScroll) {
					var total = getMatchCount();
					if (total === 0) {
						countEl.textContent = "0/0";
						return;
					}
					var idx = ((state.activeIdx % total) + total) % total;
					state.activeIdx = idx;
					countEl.textContent = (idx + 1) + "/" + total;

					var rect = null;
					if (useCustomHighlight) {
						var activeRange = state.ranges[idx];
						CSS.highlights.set("vim-search-active", new window.Highlight(activeRange));
						rect = activeRange.getBoundingClientRect();
					} else {
						state.marks.forEach(function (m, i) { m.classList.toggle("is-active", i === idx); });
						rect = state.marks[idx].getBoundingClientRect();
					}

					if (shouldScroll && rect) {
						var targetY = Math.max(0, window.scrollY + rect.top - window.innerHeight * 0.36);
						window.scrollTo({ top: targetY, behavior: prefersReducedMotion ? "auto" : "smooth" });
						setTimeout(function () {
							var freshRect = useCustomHighlight
								? state.ranges[idx].getBoundingClientRect()
								: state.marks[idx].getBoundingClientRect();
							spawnBeacon(freshRect);
						}, prefersReducedMotion ? 10 : 250);
					}
				}

				function run(query, shouldScroll) {
					clearVisuals();
					state.query = query;
					var q = String(query || "").trim().toLowerCase();
					if (!q) {
						countEl.textContent = "0/0";
						return;
					}
					var root = document.getElementById("main-content") || document.body;
					var textNodes = collectVisibleTextNodes(root);

					if (useCustomHighlight) {
						var ranges = [];
						textNodes.forEach(function (node) {
							var text = node.nodeValue.toLowerCase();
							var pos = 0;
							while ((pos = text.indexOf(q, pos)) !== -1) {
								var r = new Range();
								r.setStart(node, pos);
								r.setEnd(node, pos + q.length);
								ranges.push(r);
								pos += q.length;
							}
						});
						state.ranges = ranges;
						if (ranges.length > 0) {
							CSS.highlights.set("vim-search-all", new window.Highlight(...ranges));
							state.activeIdx = 0;
							updateActive(shouldScroll);
						} else {
							countEl.textContent = "0/0";
						}
					} else {
						var marks = [];
						textNodes.forEach(function (node) {
							var raw = node.nodeValue;
							var lower = raw.toLowerCase();
							if (lower.indexOf(q) === -1) return;
							var frag = document.createDocumentFragment();
							var last = 0;
							var pos = 0;
							while ((pos = lower.indexOf(q, pos)) !== -1) {
								if (pos > last) frag.appendChild(document.createTextNode(raw.slice(last, pos)));
								var mark = document.createElement("mark");
								mark.className = "vim-hl";
								mark.textContent = raw.slice(pos, pos + q.length);
								frag.appendChild(mark);
								marks.push(mark);
								last = pos + q.length;
								pos = last;
							}
							if (last < raw.length) frag.appendChild(document.createTextNode(raw.slice(last)));
							node.parentNode.replaceChild(frag, node);
						});
						state.marks = marks;
						if (marks.length > 0) {
							state.activeIdx = 0;
							updateActive(shouldScroll);
						} else {
							countEl.textContent = "0/0";
						}
					}
				}

				function step(delta) {
					var total = getMatchCount();
					if (total === 0) {
						showVimEcho("E486: Pattern not found", true);
						return;
					}
					state.activeIdx = (state.activeIdx + delta + total) % total;
					updateActive(true);
					flashShowCmd((delta > 0 ? "n " : "N ") + (state.activeIdx + 1) + "/" + total);
				}

				function open(initialQuery, autoConfirm) {
					state.open = true;
					state.openedAt = Date.now();
					bar.removeAttribute("hidden");
					setStatusMode("SEARCH", "search");
					if (typeof initialQuery === "string") {
						input.value = initialQuery;
						run(initialQuery, true);
					}
					if (!autoConfirm) {
						requestAnimationFrame(function () {
							input.focus();
							input.select();
						});
					}
				}

				function clear(announce) {
					state.open = false;
					state.query = "";
					input.value = "";
					bar.setAttribute("hidden", "");
					clearVisuals();
					setStatusMode(defaultModeLabel, "");
					if (announce) showVimEcho("nohlsearch");
				}

				input.addEventListener("input", function () {
					if (Date.now() - (state.openedAt || 0) < 120 && input.value === "/") {
						input.value = "";
					}
					run(input.value, true);
				});
				input.addEventListener("keydown", function (e) {
					if (e.key === "Escape") {
						e.preventDefault();
						clear(true);
					} else if (e.key === "Enter") {
						e.preventDefault();
						input.blur();
						var total = getMatchCount();
						if (total > 0) {
							showVimEcho("/" + input.value + " [" + (state.activeIdx + 1) + "/" + total + "] · n/N jump · :noh clear");
						} else {
							showVimEcho("E486: Pattern not found: " + input.value, true);
						}
					} else if (e.key === "Tab") {
						e.preventDefault();
						var q = input.value;
						clear(false);
						if (onSwitchToGrep) onSwitchToGrep(q);
					}
				});

				if (prevBtn) prevBtn.addEventListener("click", function () { step(-1); });
				if (nextBtn) nextBtn.addEventListener("click", function () { step(1); });
				if (clearBtn) clearBtn.addEventListener("click", function () { clear(true); });
				if (toGrepBtn) {
					toGrepBtn.addEventListener("click", function () {
						var q = input.value;
						clear(false);
						if (onSwitchToGrep) onSwitchToGrep(q);
					});
				}

				// Auto-highlight when arriving from Telescope Live Grep (?q=...)
				try {
					var qParam = new URLSearchParams(window.location.search).get("q");
					if (qParam) {
						setTimeout(function () { open(qParam, true); }, 180);
					}
				} catch (_) {}

				return {
					isOpen: function () { return state.open; },
					hasQuery: function () { return Boolean(state.query); },
					open: open,
					clear: clear,
					step: step
				};
			}`;
}

function renderFlashAndWhichKeyJs(): string {
	return `
			// 09: Option A 'which-key.nvim' ('?' header button / '?') & 'flash.nvim' ('f'/'s')
			function initFlashJump() {
				var layer = document.getElementById("vim-flash-layer");
				var labelsRoot = document.getElementById("vim-flash-labels");
				var cancelBtn = document.getElementById("vim-flash-cancel");
				if (!layer || !labelsRoot) return null;

				var KEYS = "asdfjklghqweruiopzxcvbnm";
				var state = { active: false, targets: [] };

				function close() {
					if (!state.active) return;
					state.active = false;
					state.targets = [];
					labelsRoot.innerHTML = "";
					layer.setAttribute("hidden", "");
					setStatusMode(defaultModeLabel, "");
				}

				function activateTarget(el, key) {
					var rect = el.getBoundingClientRect();
					close();
					spawnBeacon(rect);
					flashShowCmd("f" + key);
					if (el.tagName === "H2" || el.tagName === "H3" || el.tagName === "SECTION") {
						el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
						showVimEcho("flash → " + (el.textContent || "").trim().slice(0, 48));
					} else {
						el.focus();
						el.click();
					}
				}

				function open() {
					var candidates = Array.from(
						document.querySelectorAll("header a, header button, main a, main button, main section[id] h2")
					).filter(function (el) {
						if (el.closest("[hidden]") || el.closest(".sr-only")) return false;
						var r = el.getBoundingClientRect();
						return r.width > 8 && r.height > 8 && r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth;
					});

					if (candidates.length === 0) {
						showVimEcho("flash: no visible jump targets");
						return;
					}

					state.active = true;
					state.targets = [];
					labelsRoot.innerHTML = "";

					var count = Math.min(candidates.length, KEYS.length);
					for (var i = 0; i < count; i++) {
						(function (el, key) {
							var r = el.getBoundingClientRect();
							var badge = document.createElement("button");
							badge.type = "button";
							badge.className = "vim-flash-label";
							badge.textContent = key;
							badge.style.left = Math.min(window.innerWidth - 28, Math.max(6, r.left)) + "px";
							badge.style.top = Math.min(window.innerHeight - 28, Math.max(6, r.top)) + "px";
							badge.addEventListener("click", function () { activateTarget(el, key); });
							labelsRoot.appendChild(badge);
							state.targets.push({ key: key, el: el });
						})(candidates[i], KEYS[i]);
					}

					layer.removeAttribute("hidden");
					setStatusMode("FLASH", "flash");
					flashShowCmd("f");
				}

				function handleKey(key) {
					if (!state.active) return false;
					if (key === "Escape") {
						close();
						return true;
					}
					var lower = String(key || "").toLowerCase();
					var found = state.targets.find(function (t) { return t.key === lower; });
					if (found) {
						activateTarget(found.el, found.key);
					}
					return true;
				}

				if (cancelBtn) cancelBtn.addEventListener("click", close);

				return {
					isActive: function () { return state.active; },
					open: open,
					close: close,
					handleKey: handleKey
				};
			}

			function initWhichKey(dispatchAction) {
				var panel = document.getElementById("vim-whichkey");
				var closeBtn = document.getElementById("vim-whichkey-close");
				var headerBtn = document.getElementById("which-key-toggle");
				if (!panel) return null;

				var openState = false;

				function open() {
					openState = true;
					panel.removeAttribute("hidden");
					panel.classList.remove("is-open");
					void panel.offsetWidth;
					panel.classList.add("is-open");
					if (headerBtn) headerBtn.setAttribute("aria-expanded", "true");
					setStatusMode("WHICH-KEY", "whichkey");
					flashShowCmd("?");
				}

				function close() {
					if (!openState) return;
					openState = false;
					panel.classList.remove("is-open");
					panel.setAttribute("hidden", "");
					if (headerBtn) headerBtn.setAttribute("aria-expanded", "false");
					setStatusMode(defaultModeLabel, "");
				}

				function toggle() {
					if (openState) close();
					else open();
				}

				if (headerBtn) {
					headerBtn.setAttribute("aria-expanded", "false");
					headerBtn.addEventListener("click", toggle);
				}
				if (closeBtn) closeBtn.addEventListener("click", close);

				panel.querySelectorAll("[data-wk-action]").forEach(function (btn) {
					btn.addEventListener("click", function () {
						var action = btn.getAttribute("data-wk-action");
						close();
						if (dispatchAction && action) dispatchAction(action);
					});
				});

				return {
					isOpen: function () { return openState; },
					open: open,
					close: close,
					toggle: toggle
				};
			}`;
}

function renderPaletteJs(): string {
	return `
			// 06: Noice ':' Command Bar, Telescope '⌘K' Fuzzy Finder & Live Grep
			function initVimPalette(deps) {
				var backdrop = document.getElementById("vim-palette-backdrop");
				var dialog = backdrop ? backdrop.querySelector(".vim-palette-dialog") : null;
				var input = document.getElementById("vim-palette-input");
				var sigil = document.getElementById("vim-palette-sigil");
				var cmdBody = document.getElementById("vim-palette-cmd-body");
				var findBody = document.getElementById("vim-palette-find-body");
				var cmdList = document.getElementById("vim-cmd-list");
				var findList = document.getElementById("vim-find-list");
				var countEl = document.getElementById("vim-palette-count");
				var modeCmdBtn = document.getElementById("vim-mode-cmd");
				var modeFindBtn = document.getElementById("vim-mode-find");
				var modeGrepBtn = document.getElementById("vim-mode-grep");
				var closeBtn = document.getElementById("vim-palette-close");
				var indexUrl = backdrop ? backdrop.getAttribute("data-vim-index-url") : "";
				if (!backdrop || !dialog || !input || !indexUrl) return null;

				var entries = [];
				var grepEntries = [];
				var indexState = "idle";
				var indexPromise = null;

				var builtinCommands = [
					{ name: "home", desc: { ja: "トップページへ移動", en: "Go to home page" }, run: function () { window.location.href = "/"; } },
					{ name: "about", desc: { ja: "私について・スタンス", en: "Open about & philosophy" }, run: function () { window.location.href = "/about"; } },
					{ name: "products", desc: { ja: "サービス・制作物一覧", en: "Browse products & OSS" }, run: function () { window.location.href = "/products"; } },
					{ name: "work", desc: { ja: "お仕事のご相談・メニュー", en: "Work with me & advisory" }, run: function () { window.location.href = "/work"; } },
					{ name: "docs", desc: { ja: "開発規約・ドキュメント", en: "Engineering handbook & docs" }, run: function () { window.location.href = "/docs"; } },
					{ name: "playbook", desc: { ja: "開発プレイブック・標準ディレクトリ構成", en: "Development playbook & blueprints" }, run: function () { window.location.href = "/docs#playbook"; } },
					{ name: "legal", desc: { ja: ${JSON.stringify(`利用規約・ポリシー一覧 (${PERSONAL_BRAND_NAME})`)}, en: "Legal, policies & security hub" }, run: function () { window.location.href = ${JSON.stringify(LEGAL_PATH)}; } },
					{ name: "terms", desc: { ja: "各種サービス利用規約", en: "Terms of Service" }, run: function () { window.location.href = ${JSON.stringify(TERMS_PATH)}; } },
					{ name: "privacy", desc: { ja: "プライバシーポリシー", en: "Privacy Policy" }, run: function () { window.location.href = ${JSON.stringify(PRIVACY_PATH)}; } },
					{ name: "security", desc: { ja: "セキュリティ・脆弱性報告ポリシー", en: "Security disclosure policy" }, run: function () { window.location.href = ${JSON.stringify(SECURITY_PATH)}; } },
					{ name: "find", desc: { ja: "Telescope ファイル検索を開く (⌘K)", en: "Open Telescope fuzzy finder (⌘K)" }, keepOpen: true, run: function () { setPaletteMode("find", ""); } },
					{ name: "grep", desc: { ja: "Telescope 全文 Live Grep を開く", en: "Open Telescope Live Grep" }, keepOpen: true, run: function () { setPaletteMode("grep", ""); } },
					{ name: "zen", desc: { ja: "Zen 集中モードを切替", en: "Toggle Zen reading mode" }, run: function () { toggleZenMode(); } },
					{ name: "blame", desc: { ja: "インライン git blame 注釈を切替", en: "Toggle inline git blame annotations" }, run: function () { toggleBlameMode(); } },
					{ name: "noh", desc: { ja: "ページ内検索ハイライトを解除", en: "Clear in-page search highlights" }, run: function () { if (deps.inPageSearch) deps.inPageSearch.clear(true); } },
					{ name: "flash", desc: { ja: "Flash.nvim リンクジャンプを起動 (f)", en: "Launch Flash.nvim link jump (f)" }, run: function () { if (deps.flash) deps.flash.open(); } },
					{ name: "help", desc: { ja: "which-key キーマップ一覧を開く (?)", en: "Open which-key shortcuts (?)" }, run: function () { if (deps.whichKey) deps.whichKey.open(); } },
					{ name: "theme", desc: { ja: "ダーク / ライトテーマ切替（円形リビール）", en: "Toggle dark / light Theme Ripple" }, run: function () { toggleTheme(true); } },
					{ name: "theme dark", desc: { ja: "Smoked Graphite Dark に切替", en: "Switch to Smoked Graphite Dark" }, run: function () { setTheme("dark", true); } },
					{ name: "theme light", desc: { ja: "Warm Terminal Paper Light に切替", en: "Switch to Warm Terminal Paper" }, run: function () { setTheme("light", true); } },
					{ name: "lang", desc: { ja: "日本語 / 英語を切替", en: "Toggle JA / EN locale" }, run: function () { switchLanguage(getCurrentLang() === "ja" ? "en" : "ja", true); } },
					{ name: "lang ja", desc: { ja: "表示言語を日本語に変更", en: "Set locale to Japanese" }, run: function () { switchLanguage("ja", true); } },
					{ name: "lang en", desc: { ja: "表示言語を英語に変更", en: "Set locale to English" }, run: function () { switchLanguage("en", true); } },
					{ name: "copy email", desc: { ja: "連絡先メールアドレスを即 Yank", en: "Yank contact email immediately" }, run: function () { copyWithYankFeedback(null, ${JSON.stringify(CONTACT_EMAIL)}, null); } },
					{ name: "copy mcp", desc: { ja: "Personal MCP ワンライナーを即 Yank", en: "Yank Personal MCP install command" }, run: function () { copyWithYankFeedback(null, "curl -fsSL https://mcp.kyosuke.dev/install.sh | sh", null); } },
					{ name: "top", desc: { ja: "ページ先頭へスクロール (gg)", en: "Scroll to top of page (gg)" }, run: function () { window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" }); showVimEcho("top of buffer"); } },
					{ name: "bottom", desc: { ja: "ページ末尾へスクロール (G)", en: "Scroll to bottom of page (G)" }, run: function () { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: prefersReducedMotion ? "auto" : "smooth" }); showVimEcho("bottom of buffer"); } },
					{ name: "mcp", desc: { ja: "mcp.kyosuke.dev を新しいタブで開く", en: "Open mcp.kyosuke.dev in new tab" }, run: function () { window.open("https://mcp.kyosuke.dev", "_blank", "noopener,noreferrer"); } },
					{ name: "github", desc: { ja: "github.com/kkyosuke を開く", en: "Open github.com/kkyosuke" }, run: function () { window.open("https://github.com/kkyosuke", "_blank", "noopener,noreferrer"); } },
					{ name: "arcade", desc: { ja: "GUTARA ARCADE · USAGI RUN を起動 🕹️", en: "Launch GUTARA ARCADE · USAGI RUN 🕹️" }, run: function () { if (deps.arcade) deps.arcade.open(); } },
					{ name: "usagi", desc: { ja: "画面を自由に走るうさぎコンパニオン切替 🐇", en: "Toggle free-roaming usagi companion 🐇" }, run: function () { if (deps.usagi) deps.usagi.toggle(); } },
					{ name: "usagi-cli", desc: { ja: "usagi（Rust Worktree CLI）詳細ページへ", en: "Open usagi Rust Worktree CLI page" }, run: function () { window.location.href = "/products/usagi"; } },
					{ name: "sound", desc: { ja: "打鍵サウンド（Web Audio）切替 ♫", en: "Toggle opt-in tactile key sound ♫" }, run: function () { toggleSound(); } },
					{ name: "colorscheme", desc: { ja: "Neovim 配色 5種を循環切替", en: "Cycle 5 curated Neovim colorschemes" }, run: function () { cycleColorScheme(); } },
					{ name: "cs", desc: { ja: ":colorscheme の短縮エイリアス", en: "Short alias for :colorscheme" }, run: function () { cycleColorScheme(); } },
					{ name: "colorscheme graphite-dark", desc: { ja: "Smoked Graphite Dark（既定）", en: "Smoked Graphite Dark (Default)" }, run: function () { applyColorScheme("graphite-dark", true); } },
					{ name: "colorscheme terminal-paper", desc: { ja: "Warm Terminal Paper（ライト）", en: "Warm Terminal Paper (Light)" }, run: function () { applyColorScheme("terminal-paper", true); } },
					{ name: "colorscheme everforest", desc: { ja: "Everforest Moss & Terracotta", en: "Everforest Moss & Terracotta" }, run: function () { applyColorScheme("everforest", true); } },
					{ name: "colorscheme kanagawa", desc: { ja: "Kanagawa Sumi Ink & Wave Gold", en: "Kanagawa Sumi Ink & Wave Gold" }, run: function () { applyColorScheme("kanagawa", true); } },
					{ name: "colorscheme amber-crt", desc: { ja: "Retro Amber Phosphor CRT", en: "Retro Amber Phosphor CRT" }, run: function () { applyColorScheme("amber-crt", true); } },
					{ name: "fortune", desc: { ja: "kyosuke のひとことを表示 ✨", en: "Display a kyosuke craft aphorism ✨" }, run: function () { showVimEcho("✨ " + FORTUNES[Math.floor(Math.random() * FORTUNES.length)]); } },
					{ name: "q", desc: { ja: "終了する…？", en: "Quit buffer...?" }, run: function () { showVimEcho("E37: No write since last change — try :arcade instead", true); } },
					{ name: "wq", desc: { ja: "保存して終了…？", en: "Write and quit...?" }, run: function () { showVimEcho("Saved kyosuke.dev — stay and explore :arcade or :usagi"); } }
				];

				function registerDynamicEntryCommands(loadedEntries) {
					loadedEntries.forEach(function (entry) {
						if (entry.command && entry.href && !builtinCommands.some(function (c) { return c.name === entry.command; })) {
							builtinCommands.push({
								name: entry.command,
								desc: entry.title,
								run: function () { window.location.href = entry.href; }
							});
						}
					});
				}

				function ensureIndexLoaded() {
					if (indexState === "loaded") return Promise.resolve(true);
					if (indexState === "loading" && indexPromise) return indexPromise;
					if (typeof window.fetch !== "function") {
						indexState = "error";
						return Promise.resolve(false);
					}
					indexState = "loading";
					indexPromise = fetch(indexUrl, { headers: { Accept: "application/json" } })
						.then(function (res) {
							if (!res.ok) throw new Error("HTTP " + res.status);
							return res.json();
						})
						.then(function (payload) {
							entries = Array.isArray(payload && payload.entries) ? payload.entries : [];
							grepEntries = Array.isArray(payload && payload.grep) ? payload.grep : [];
							registerDynamicEntryCommands(entries);
							indexState = "loaded";
							indexPromise = null;
							if (state.open) renderList();
							return true;
						})
						.catch(function () {
							indexState = "error";
							indexPromise = null;
							if (state.open) renderList();
							return false;
						});
					return indexPromise;
				}

				var state = { open: false, mode: "command", activeIndex: 0, items: [], lastFocus: null };

				function resolveEntryHref(entry) {
					if (entry.docSlug) return "/docs/" + getCurrentLang() + "/" + entry.docSlug;
					return entry.href || "/";
				}

				function fuzzyMatchPositions(text, query) {
					if (!query) return { score: 1, positions: [] };
					var t = text.toLowerCase();
					var q = query.toLowerCase();
					var subIdx = t.indexOf(q);
					if (subIdx !== -1) {
						var pos = [];
						for (var k = 0; k < q.length; k++) pos.push(subIdx + k);
						return { score: 110 - subIdx, positions: pos };
					}
					var ti = 0;
					var score = 0;
					var positions = [];
					for (var qi = 0; qi < q.length; qi++) {
						var found = t.indexOf(q[qi], ti);
						if (found === -1) return { score: 0, positions: [] };
						score += found === ti ? 4 : 1;
						positions.push(found);
						ti = found + 1;
					}
					return { score: score, positions: positions };
				}

				function highlightFuzzyHtml(text, positions) {
					if (!positions || positions.length === 0) return escapeClientHtml(text);
					var posSet = {};
					positions.forEach(function (idx) { posSet[idx] = true; });
					var out = "";
					for (var i = 0; i < text.length; i++) {
						var ch = escapeClientHtml(text.charAt(i));
						out += posSet[i] ? '<mark class="vim-fuzzy-match">' + ch + "</mark>" : ch;
					}
					return out;
				}

				function highlightSubstringHtml(text, query) {
					var safe = escapeClientHtml(text);
					if (!query) return safe;
					var escaped = query.replace(/[.*+?^$()|[\\]\\\\{}]/g, "\\\\$&");
					return safe.replace(new RegExp("(" + escaped + ")", "gi"), '<mark class="vim-fuzzy-match">$1</mark>');
				}

				function renderPreview(item, query, statusOverride) {
					var pathEl = document.getElementById("vim-preview-path");
					var badgeEl = document.getElementById("vim-preview-badge");
					var titleEl = document.getElementById("vim-preview-title");
					var summaryEl = document.getElementById("vim-preview-summary");
					var metaEl = document.getElementById("vim-preview-meta");
					var lang = getCurrentLang();
					if (statusOverride === "loading") {
						if (pathEl) pathEl.textContent = "loading";
						if (badgeEl) badgeEl.textContent = "...";
						if (titleEl) titleEl.textContent = lang === "en" ? "Loading search index..." : "検索インデックスを読み込み中...";
						if (summaryEl) summaryEl.textContent = lang === "en" ? "Fetching pages, products, and Jiku guidelines." : "ページ・制作物・Jiku ガイドラインを取得しています。";
						if (metaEl) metaEl.textContent = indexUrl;
						return;
					}
					if (statusOverride === "error") {
						if (pathEl) pathEl.textContent = "index-error";
						if (badgeEl) badgeEl.textContent = "!";
						if (titleEl) titleEl.textContent = lang === "en" ? "Failed to load search index" : "検索インデックスの取得に失敗しました";
						if (summaryEl) summaryEl.textContent = lang === "en" ? "Press Enter or click Retry to fetch the index again." : "Enter キーまたは再試行ボタンで再取得できます。";
						if (metaEl) metaEl.textContent = lang === "en" ? "Enter: retry" : "Enter: 再試行";
						return;
					}
					if (!item) {
						if (pathEl) pathEl.textContent = "no-match";
						if (badgeEl) badgeEl.textContent = "0";
						if (titleEl) titleEl.textContent = lang === "en" ? "No matching buffer" : "一致する項目がありません";
						if (summaryEl) summaryEl.textContent = lang === "en" ? "Try another keyword (e.g. usagi, adet, SSoT, commit)." : "別のキーワードで検索してください（例: usagi, adet, SSoT, commit）。";
						if (metaEl) metaEl.textContent = "";
						return;
					}
					if (state.mode === "grep") {
						if (pathEl) pathEl.textContent = item.path + "#" + item.section;
						if (badgeEl) badgeEl.textContent = item.badge;
						if (titleEl) titleEl.textContent = item.title;
						if (summaryEl) {
							summaryEl.innerHTML =
								'<span class="vim-grep-preview"><span class="vim-grep-ln">§' +
								escapeClientHtml(item.section) +
								" │ </span>" +
								highlightSubstringHtml(item.snippet, query) +
								"</span>";
						}
						if (metaEl) metaEl.textContent = lang === "en" ? "Enter to jump & highlight match" : "Enter で該当セクションへジャンプ＆ハイライト";
						return;
					}
					if (pathEl) pathEl.textContent = item.path[lang] || item.path.ja;
					if (badgeEl) badgeEl.textContent = item.badge[lang] || item.badge.ja;
					if (titleEl) titleEl.innerHTML = highlightSubstringHtml(item.title[lang] || item.title.ja, query);
					if (summaryEl) summaryEl.innerHTML = highlightSubstringHtml(item.summary[lang] || item.summary.ja, query);
					if (metaEl) metaEl.textContent = item.meta || resolveEntryHref(item);
				}

				function buildPaletteItemButton(caretText, mainClass, mainHtml, rightClass, rightText, selected) {
					var btn = document.createElement("button");
					btn.type = "button";
					btn.className = "vim-palette-item" + (selected ? " is-selected" : "");
					btn.setAttribute("role", "option");
					btn.setAttribute("aria-selected", String(selected));

					var mainWrap = document.createElement("span");
					mainWrap.className = "vim-item-main";
					var caret = document.createElement("span");
					caret.className = "vim-item-caret";
					caret.textContent = caretText;
					var mainSpan = document.createElement("span");
					mainSpan.className = mainClass;
					mainSpan.innerHTML = mainHtml;
					mainWrap.appendChild(caret);
					mainWrap.appendChild(mainSpan);

					var rightSpan = document.createElement("span");
					rightSpan.className = rightClass;
					rightSpan.textContent = rightText;

					btn.appendChild(mainWrap);
					btn.appendChild(rightSpan);
					return btn;
				}

				function renderList() {
					var lang = getCurrentLang();
					var query = (input.value || "").trim();

					if (state.mode === "command") {
						var qCmd = query.replace(/^:/, "").toLowerCase();
						function rankCommand(c) {
							if (!qCmd) return 0;
							if (c.name === qCmd) return 0;
							if (c.name.indexOf(qCmd) === 0) return 1;
							if (c.name.indexOf(qCmd) !== -1) return 2;
							return 3;
						}
						var filteredCmds = builtinCommands.filter(function (c) {
							if (!qCmd) return true;
							var desc = (c.desc[lang] || c.desc.ja || "").toLowerCase();
							return c.name.indexOf(qCmd) !== -1 || desc.indexOf(qCmd) !== -1;
						});
						if (qCmd) {
							filteredCmds.sort(function (a, b) { return rankCommand(a) - rankCommand(b); });
						}
						state.items = filteredCmds;
						if (state.activeIndex >= filteredCmds.length) state.activeIndex = 0;

						cmdList.innerHTML = "";
						if (filteredCmds.length === 0) {
							var emptyLi = document.createElement("li");
							emptyLi.className = "vim-palette-empty";
							emptyLi.textContent = lang === "en" ? 'Press Enter to run ":' + qCmd + '"' : 'Enter で ":' + qCmd + '" を実行';
							cmdList.appendChild(emptyLi);
						} else {
							filteredCmds.forEach(function (cmd, idx) {
								var li = document.createElement("li");
								var selected = idx === state.activeIndex;
								var btn = buildPaletteItemButton(
									selected ? "▸" : " ",
									"vim-item-cmd",
									escapeClientHtml(":" + cmd.name),
									"vim-item-meta",
									cmd.desc[lang] || cmd.desc.ja,
									selected
								);
								btn.addEventListener("mouseenter", function () {
									state.activeIndex = idx;
									updateSelectionHighlight(cmdList);
								});
								btn.addEventListener("click", function () { executeCommandItem(cmd); });
								li.appendChild(btn);
								cmdList.appendChild(li);
							});
						}
						if (countEl) countEl.textContent = filteredCmds.length + " commands";
						return;
					}

					if (state.mode !== "command" && indexState !== "loaded") {
						state.items = [];
						state.activeIndex = 0;
						findList.innerHTML = "";
						if (indexState === "error") {
							var retryLi = document.createElement("li");
							var retryBtn = buildPaletteItemButton(
								"↻",
								"vim-item-cmd",
								escapeClientHtml(lang === "en" ? "Retry loading index" : "検索インデックスを再読み込み"),
								"vim-item-meta",
								lang === "en" ? "Enter / click" : "Enter / クリック",
								true
							);
							retryBtn.addEventListener("click", function () {
								ensureIndexLoaded();
								renderList();
							});
							retryLi.appendChild(retryBtn);
							findList.appendChild(retryLi);
							renderPreview(null, query, "error");
							if (countEl) countEl.textContent = "index error";
							return;
						}
						var statusLi = document.createElement("li");
						statusLi.className = "vim-palette-empty";
						statusLi.textContent = lang === "en" ? "Loading index..." : "インデックス読込中...";
						findList.appendChild(statusLi);
						renderPreview(null, query, "loading");
						if (countEl) countEl.textContent = "loading...";
						return;
					}

					if (state.mode === "grep") {
						var qGrep = query.toLowerCase();
						var matched = grepEntries.filter(function (row) {
							if (row.lang && row.lang !== lang) return false;
							if (!qGrep) return true;
							return (row.path + " " + row.title + " " + row.snippet).toLowerCase().indexOf(qGrep) !== -1;
						}).slice(0, 40);

						state.items = matched;
						if (state.activeIndex >= matched.length) state.activeIndex = 0;
						findList.innerHTML = "";

						if (matched.length === 0) {
							var emptyGrep = document.createElement("li");
							emptyGrep.className = "vim-palette-empty";
							emptyGrep.textContent = "No grep matches";
							findList.appendChild(emptyGrep);
							renderPreview(null, query);
						} else {
							matched.forEach(function (row, idx) {
								var li = document.createElement("li");
								var selected = idx === state.activeIndex;
								var btn = buildPaletteItemButton(
									selected ? "▸" : " ",
									"vim-item-label",
									escapeClientHtml(row.path) + '<span class="vim-grep-ln"> #' + escapeClientHtml(row.section) + "</span>",
									"vim-item-badge",
									row.badge,
									selected
								);
								btn.addEventListener("mouseenter", function () {
									state.activeIndex = idx;
									updateSelectionHighlight(findList);
									renderPreview(row, query);
								});
								btn.addEventListener("click", function () { openGrepEntry(row, query); });
								li.appendChild(btn);
								findList.appendChild(li);
							});
							renderPreview(matched[state.activeIndex], query);
						}
						if (countEl) countEl.textContent = matched.length + " grep matches";
						return;
					}

					var scored = entries
						.map(function (entry) {
							var label = entry.path[lang] || entry.path.ja;
							var mPath = fuzzyMatchPositions(label, query);
							var haystack = [
								entry.path.ja, entry.path.en,
								entry.title.ja, entry.title.en,
								entry.summary.ja, entry.summary.en,
								entry.badge.ja, entry.badge.en,
								entry.meta || ""
							].join(" ");
							var mAll = fuzzyMatchPositions(haystack, query);
							var best = Math.max(mPath.score * 1.35, mAll.score);
							return { entry: entry, score: best, pathPositions: mPath.score > 0 ? mPath.positions : [] };
						})
						.filter(function (row) { return row.score > 0; })
						.sort(function (a, b) { return b.score - a.score; });

					state.items = scored.map(function (row) { return row.entry; });
					if (state.activeIndex >= state.items.length) state.activeIndex = 0;

					findList.innerHTML = "";
					if (scored.length === 0) {
						var emptyFind = document.createElement("li");
						emptyFind.className = "vim-palette-empty";
						emptyFind.textContent = "No matches";
						findList.appendChild(emptyFind);
						renderPreview(null, query);
					} else {
						scored.forEach(function (row, idx) {
							var entry = row.entry;
							var li = document.createElement("li");
							var selected = idx === state.activeIndex;
							var label = entry.path[lang] || entry.path.ja;
							var badge = entry.badge[lang] || entry.badge.ja;
							var btn = buildPaletteItemButton(
								selected ? "▸" : " ",
								"vim-item-label",
								highlightFuzzyHtml(label, row.pathPositions),
								"vim-item-badge",
								badge,
								selected
							);
							btn.addEventListener("mouseenter", function () {
								state.activeIndex = idx;
								updateSelectionHighlight(findList);
								renderPreview(entry, query);
							});
							btn.addEventListener("click", function () { openEntry(entry); });
							li.appendChild(btn);
							findList.appendChild(li);
						});
						renderPreview(state.items[state.activeIndex], query);
					}
					if (countEl) countEl.textContent = state.items.length + " / " + entries.length + " buffers";
				}

				function updateSelectionHighlight(listEl) {
					var btns = listEl.querySelectorAll(".vim-palette-item");
					btns.forEach(function (btn, idx) {
						var selected = idx === state.activeIndex;
						btn.classList.toggle("is-selected", selected);
						btn.setAttribute("aria-selected", String(selected));
						var caret = btn.querySelector(".vim-item-caret");
						if (caret) caret.textContent = selected ? "▸" : " ";
						if (selected && btn.scrollIntoView) {
							btn.scrollIntoView({ block: "nearest" });
						}
					});
				}

				function openEntry(entry) {
					closePalette();
					var href = resolveEntryHref(entry);
					if (entry.external) {
						window.open(href, "_blank", "noopener,noreferrer");
					} else {
						window.location.href = href;
					}
				}

				function openGrepEntry(row, query) {
					closePalette();
					var href = row.href || "/docs";
					if (query) {
						var hashIdx = href.indexOf("#");
						var base = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
						var hash = hashIdx >= 0 ? href.slice(hashIdx) : "";
						var sep = base.indexOf("?") >= 0 ? "&" : "?";
						href = base + sep + "q=" + encodeURIComponent(query) + hash;
					}
					window.location.href = href;
				}

				function executeCommandItem(cmd) {
					if (!cmd.keepOpen) closePalette();
					cmd.run();
				}

				function runRawCommand(raw) {
					var normalized = raw.trim().replace(/^:/, "").toLowerCase();
					if (!normalized) {
						closePalette();
						return;
					}
					if (normalized === "gg") normalized = "top";
					if (normalized === "g") normalized = "bottom";
					if (normalized === "/") normalized = "find";
					if (normalized === "nohlsearch") normalized = "noh";
					if (normalized === "q!" || normalized === "qa!") {
						closePalette();
						showVimEcho("E37: Even :q! cannot escape kyosuke.dev", true);
						return;
					}
					if (shortcutRoutes[normalized]) {
						closePalette();
						window.location.href = shortcutRoutes[normalized];
						return;
					}
					var exact = builtinCommands.find(function (c) { return c.name === normalized; });
					if (exact) {
						executeCommandItem(exact);
						return;
					}
					if (state.items.length > 0 && state.items[state.activeIndex]) {
						executeCommandItem(state.items[state.activeIndex]);
						return;
					}
					if (indexState === "loading" && indexPromise) {
						indexPromise.then(function () {
							var loadedExact = builtinCommands.find(function (c) { return c.name === normalized; });
							if (loadedExact) {
								executeCommandItem(loadedExact);
								return;
							}
							closePalette();
							showVimEcho("E492: Not an editor command: :" + normalized, true);
						});
						return;
					}
					closePalette();
					showVimEcho("E492: Not an editor command: :" + normalized, true);
				}

				function setPaletteMode(mode, initialQuery) {
					state.mode = mode === "find" || mode === "grep" ? mode : "command";
					state.activeIndex = 0;
					dialog.setAttribute("data-palette-mode", state.mode);
					sigil.textContent = state.mode === "command" ? ":" : state.mode === "grep" ? "✱" : "❯";
					var lang = getCurrentLang();
					input.placeholder = state.mode === "command"
						? "arcade, usagi, colorscheme, sound, work, zen, blame..."
						: state.mode === "grep"
							? (lang === "en" ? "Live Grep across docs & products (SSoT, Rust, MCP...)" : "ドキュメント・制作物を全文検索 (SSoT, Rust, MCP...)")
							: (lang === "en" ? "Find pages, products, docs (usagi, adet, commit)..." : "ページ・制作物・規約を検索 (usagi, adet, commit...)");

					if (modeCmdBtn) modeCmdBtn.setAttribute("aria-selected", String(state.mode === "command"));
					if (modeFindBtn) modeFindBtn.setAttribute("aria-selected", String(state.mode === "find"));
					if (modeGrepBtn) modeGrepBtn.setAttribute("aria-selected", String(state.mode === "grep"));

					if (state.mode === "command") {
						cmdBody.removeAttribute("hidden");
						findBody.setAttribute("hidden", "");
					} else {
						findBody.removeAttribute("hidden");
						cmdBody.setAttribute("hidden", "");
					}
					if (typeof initialQuery === "string") {
						input.value = initialQuery;
					}
					setStatusMode(state.mode === "command" ? "COMMAND" : "SEARCH", state.mode === "command" ? "command" : "search");
					ensureIndexLoaded();
					renderList();
					input.focus();
				}

				function openPalette(mode, initialQuery) {
					if (deps.branch) deps.branch.close(false);
					if (!state.open) state.lastFocus = document.activeElement;
					state.open = true;
					state.openedAt = Date.now();
					backdrop.removeAttribute("hidden");
					backdrop.classList.remove("is-open");
					void backdrop.offsetWidth;
					backdrop.classList.add("is-open");
					ensureIndexLoaded();
					setPaletteMode(mode, typeof initialQuery === "string" ? initialQuery : "");
				}

				function closePalette() {
					if (!state.open) return;
					state.open = false;
					backdrop.classList.remove("is-open");
					backdrop.setAttribute("hidden", "");
					setStatusMode(defaultModeLabel, "");
					if (state.lastFocus && typeof state.lastFocus.focus === "function") {
						state.lastFocus.focus();
					}
				}

				input.addEventListener("input", function () {
					if (Date.now() - (state.openedAt || 0) < 80) {
						var trigger = state.mode === "command" ? ":" : "/";
						if (input.value === trigger) input.value = "";
					}
					state.activeIndex = 0;
					renderList();
				});

				input.addEventListener("keydown", function (e) {
					if (e.key === "Escape") {
						e.preventDefault();
						closePalette();
						return;
					}
					if (e.key === "Tab") {
						e.preventDefault();
						var modes = ["command", "find", "grep"];
						var nextMode = modes[(modes.indexOf(state.mode) + 1) % modes.length];
						setPaletteMode(nextMode, "");
						return;
					}
					if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
						e.preventDefault();
						if (state.items.length > 0) {
							state.activeIndex = (state.activeIndex + 1) % state.items.length;
							updateSelectionHighlight(state.mode === "command" ? cmdList : findList);
							if (state.mode !== "command") renderPreview(state.items[state.activeIndex], input.value.trim());
						}
						return;
					}
					if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
						e.preventDefault();
						if (state.items.length > 0) {
							state.activeIndex = (state.activeIndex - 1 + state.items.length) % state.items.length;
							updateSelectionHighlight(state.mode === "command" ? cmdList : findList);
							if (state.mode !== "command") renderPreview(state.items[state.activeIndex], input.value.trim());
						}
						return;
					}
					if (e.key === "Enter") {
						e.preventDefault();
						if (state.mode === "command") {
							runRawCommand(input.value);
						} else if (indexState === "error") {
							ensureIndexLoaded();
							renderList();
						} else if (state.mode === "grep" && state.items[state.activeIndex]) {
							openGrepEntry(state.items[state.activeIndex], input.value.trim());
						} else if (state.items[state.activeIndex]) {
							openEntry(state.items[state.activeIndex]);
						}
					}
				});

				document.querySelectorAll("[data-switch-palette]").forEach(function (btn) {
					btn.addEventListener("click", function () {
						setPaletteMode(btn.getAttribute("data-switch-palette"), "");
					});
				});
				document.querySelectorAll("[data-open-palette]").forEach(function (btn) {
					btn.addEventListener("click", function () {
						openPalette(btn.getAttribute("data-open-palette"));
					});
				});

				if (closeBtn) closeBtn.addEventListener("click", closePalette);
				backdrop.addEventListener("click", function (e) {
					if (e.target === backdrop) closePalette();
				});

				return {
					isOpen: function () { return state.open; },
					open: openPalette,
					close: closePalette
				};
			}`;
}

function renderReaderTocJs(): string {
	return `
			// SP/Tablet sticky TOC overlay & Docs / On-This-Page tab switcher
			function initReaderToc() {
				var tocBar = document.getElementById("reader-toc-bar");
				var toggleBtn = document.getElementById("reader-toc-toggle");
				var sidebar = document.getElementById("reader-sidebar");
				var backdrop = document.getElementById("reader-toc-backdrop");
				if (!tocBar || !toggleBtn || !sidebar || !backdrop) return null;

				var tabButtons = Array.from(sidebar.querySelectorAll("[data-reader-tab]"));
				var docsPanel = document.getElementById("reader-panel-docs");
				var sectionsPanel = document.getElementById("reader-panel-sections");
				var desktopQuery = window.matchMedia ? window.matchMedia("(min-width: 921px)") : null;
				var isOpen = false;

				function syncTopOffset() {
					var rect = tocBar.getBoundingClientRect();
					var topPx = Math.max(58, Math.round(rect.bottom));
					document.documentElement.style.setProperty("--reader-toc-top", topPx + "px");
				}

				function setActiveTab(tabName) {
					var target = tabName === "sections" && sectionsPanel ? "sections" : "docs";
					tabButtons.forEach(function (btn) {
						var selected = btn.getAttribute("data-reader-tab") === target;
						btn.setAttribute("aria-selected", String(selected));
					});
					if (docsPanel && sectionsPanel) {
						if (target === "sections") {
							docsPanel.setAttribute("hidden", "");
							sectionsPanel.removeAttribute("hidden");
						} else {
							sectionsPanel.setAttribute("hidden", "");
							docsPanel.removeAttribute("hidden");
						}
					}
					sidebar.scrollTop = 0;
				}

				function close(restoreFocus) {
					if (!isOpen) return;
					isOpen = false;
					toggleBtn.setAttribute("aria-expanded", "false");
					sidebar.classList.remove("is-open");
					backdrop.setAttribute("hidden", "");
					document.body.classList.remove("is-reader-toc-open");
					if (restoreFocus && typeof toggleBtn.focus === "function") {
						toggleBtn.focus();
					}
				}

				function open() {
					if (desktopQuery && desktopQuery.matches) return;
					var mobileBtn = document.getElementById("mobile-nav-toggle");
					var mobilePanel = document.getElementById("mobile-nav-panel");
					if (mobileBtn && mobilePanel && mobileBtn.getAttribute("aria-expanded") === "true") {
						mobileBtn.setAttribute("aria-expanded", "false");
						mobilePanel.setAttribute("hidden", "");
					}
					syncTopOffset();
					isOpen = true;
					toggleBtn.setAttribute("aria-expanded", "true");
					backdrop.removeAttribute("hidden");
					sidebar.classList.add("is-open");
					document.body.classList.add("is-reader-toc-open");
					sidebar.scrollTop = 0;
				}

				toggleBtn.addEventListener("click", function () {
					if (isOpen) {
						close(false);
					} else {
						open();
					}
				});

				backdrop.addEventListener("click", function () {
					close(true);
				});

				tabButtons.forEach(function (btn) {
					btn.addEventListener("click", function () {
						setActiveTab(btn.getAttribute("data-reader-tab") || "docs");
					});
				});

				sidebar.querySelectorAll("a[href]").forEach(function (link) {
					link.addEventListener("click", function () {
						close(false);
					});
				});

				window.addEventListener("resize", function () {
					if (desktopQuery && desktopQuery.matches) {
						close(false);
						setActiveTab("docs");
					} else if (isOpen) {
						syncTopOffset();
					}
				}, { passive: true });

				return {
					isOpen: function () { return isOpen; },
					close: close
				};
			}`;
}

function renderPolishAnimationsJs(): string {
	return `
			// 10: Hairline Spotlight borders, scroll command typing, Aerial outline scroll spy
			function initHairlineSpotlightCards() {
				if (prefersReducedMotion) return;
				var selector = ".product-card, .service-card, .doc-card, .setup-card, .pillar-card, .contact-card, .case-nav-link";
				document.addEventListener("pointermove", function (e) {
					var card = e.target && e.target.closest ? e.target.closest(selector) : null;
					if (!card) return;
					var rect = card.getBoundingClientRect();
					card.style.setProperty("--mx", (e.clientX - rect.left).toFixed(1) + "px");
					card.style.setProperty("--my", (e.clientY - rect.top).toFixed(1) + "px");
				}, { passive: true });
			}

			function initScrollCommandTyping() {
				if (prefersReducedMotion || !("IntersectionObserver" in window)) return;
				var seen = new WeakSet();
				var observer = new IntersectionObserver(function (entries) {
					entries.forEach(function (entry) {
						if (!entry.isIntersecting || seen.has(entry.target)) return;
						seen.add(entry.target);
						var el = entry.target;
						var prefixEl = el.querySelector(".section-cmd-dim");
						var prefixHtml = prefixEl ? prefixEl.outerHTML : "";
						var rawText = (el.textContent || "").replace(/^\\$\\s*/, "").trim();
						if (!rawText) return;
						var idx = 0;
						var textSpan = document.createElement("span");
						el.innerHTML = prefixHtml + " ";
						el.appendChild(textSpan);
						var timer = setInterval(function () {
							idx += 1;
							textSpan.textContent = rawText.slice(0, idx);
							if (idx >= rawText.length) clearInterval(timer);
						}, 22);
					});
				}, { threshold: 0.35 });

				document.querySelectorAll(".section-cmd").forEach(function (el) {
					observer.observe(el);
				});
			}

			function initOutlineScrollSpy() {
				var links = Array.from(document.querySelectorAll(".outline-link"));
				var smear = document.getElementById("outline-smear");
				if (links.length === 0 || !smear) return function () {};

				var targets = links
					.map(function (link) {
						var id = link.getAttribute("data-outline-id");
						return { link: link, el: id ? document.getElementById(id) : null };
					})
					.filter(function (row) { return Boolean(row.el); });

				function syncOutline() {
					if (targets.length === 0) return;
					var active = targets[0];
					for (var i = 0; i < targets.length; i++) {
						if (targets[i].el.getBoundingClientRect().top <= 130) {
							active = targets[i];
						}
					}
					links.forEach(function (link) {
						var isCur = active && link === active.link;
						link.classList.toggle("is-active", Boolean(isCur));
						if (isCur) {
							smear.style.height = link.offsetHeight + "px";
							smear.style.transform = "translateY(" + link.offsetTop + "px)";
							smear.classList.add("is-ready");
						}
					});
				}

				requestAnimationFrame(syncOutline);
				return syncOutline;
			}`;
}

function renderBootstrapJs(): string {
	return `
			var initialLang = document.documentElement.getAttribute("data-lang") || "ja";
			applyLangState(initialLang);

			document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
				btn.addEventListener("click", function () {
					var nextLang = btn.getAttribute("data-set-lang") || "ja";
					switchLanguage(nextLang, true);
				});
			});

			var themeToggle = document.getElementById("theme-toggle");
			if (themeToggle) {
				themeToggle.addEventListener("click", function (e) {
					var r = e.currentTarget.getBoundingClientRect();
					if (e.shiftKey) cycleColorScheme(r.left + r.width * 0.5, r.top + r.height * 0.5);
					else toggleTheme(true, r.left + r.width * 0.5, r.top + r.height * 0.5);
				});
			}

			var zenExitBtn = document.getElementById("vim-zen-exit");
			if (zenExitBtn) {
				zenExitBtn.addEventListener("click", function () { toggleZenMode(false); });
			}

			var readerToc = initReaderToc();

			// Mobile menu drawer toggle
			var mobileBtn = document.getElementById("mobile-nav-toggle");
			var mobilePanel = document.getElementById("mobile-nav-panel");
			if (mobileBtn && mobilePanel) {
				mobileBtn.addEventListener("click", function () {
					var expanded = mobileBtn.getAttribute("aria-expanded") === "true";
					if (!expanded && readerToc && readerToc.isOpen()) {
						readerToc.close(false);
					}
					mobileBtn.setAttribute("aria-expanded", String(!expanded));
					if (expanded) mobilePanel.setAttribute("hidden", "");
					else mobilePanel.removeAttribute("hidden");
				});
			}

			// Hero terminal typing animation
			var typedTarget = document.getElementById("hero-typed-cmd");
			if (typedTarget) {
				var fullCommand = typedTarget.getAttribute("data-command") || "whoami --verbose";
				if (!prefersReducedMotion) {
					typedTarget.textContent = "";
					var charIndex = 0;
					var typeInterval = setInterval(function () {
						charIndex += 1;
						typedTarget.textContent = fullCommand.slice(0, charIndex);
						if (charIndex >= fullCommand.length) clearInterval(typeInterval);
					}, 38);
				}
			}

			// Accessible tab switcher (Hero terminal buffers)
			document.querySelectorAll("[data-tabs]").forEach(function (container) {
				var tabs = container.querySelectorAll('[role="tab"]');
				tabs.forEach(function (tab) {
					tab.addEventListener("click", function () {
						var panelId = tab.getAttribute("aria-controls");
						var cmdHint = tab.getAttribute("data-buffer-cmd");
						tabs.forEach(function (t) {
							t.setAttribute("aria-selected", String(t === tab));
						});
						container.querySelectorAll('[role="tabpanel"]').forEach(function (panel) {
							if (panel.id === panelId) {
								panel.removeAttribute("hidden");
								panel.classList.remove("buffer-animate");
								void panel.offsetWidth;
								panel.classList.add("buffer-animate");
							} else {
								panel.setAttribute("hidden", "");
							}
						});
						if (cmdHint && typedTarget) typedTarget.textContent = cmdHint;
						requestAnimationFrame(function () {
							relBufferSyncs.forEach(function (fn) { fn(); });
						});
					});
				});
			});

			// Click outside Hero buffer releases Buffer Focus Mode
			document.addEventListener("click", function (e) {
				var termWin = document.querySelector("[data-interactive-buffer]");
				if (heroBufferState.focused && termWin && !termWin.contains(e.target)) {
					setHeroBufferFocus(false);
				}
			});

			// Product group filter on /products
			document.querySelectorAll("[data-filter-group]").forEach(function (group) {
				var buttons = group.querySelectorAll("[data-filter]");
				var targets = document.querySelectorAll("[data-filter-target]");
				buttons.forEach(function (btn) {
					btn.addEventListener("click", function () {
						var selected = btn.getAttribute("data-filter") || "all";
						buttons.forEach(function (b) {
							b.setAttribute("aria-pressed", String(b === btn));
						});
						targets.forEach(function (target) {
							var value = target.getAttribute("data-filter-target");
							if (selected === "all" || value === selected) target.removeAttribute("hidden");
							else target.setAttribute("hidden", "");
						});
					});
				});
			});

			// Scroll reveal
			var revealNodes = document.querySelectorAll(".reveal");
			if ("IntersectionObserver" in window && !prefersReducedMotion) {
				var revealObserver = new IntersectionObserver(function (entries) {
					entries.forEach(function (entry) {
						if (entry.isIntersecting) {
							entry.target.classList.add("is-visible");
							revealObserver.unobserve(entry.target);
						}
					});
				}, { threshold: 0.04, rootMargin: "0px 0px -24px 0px" });
				revealNodes.forEach(function (node) { revealObserver.observe(node); });
			} else {
				revealNodes.forEach(function (node) { node.classList.add("is-visible"); });
			}

			// Scroll statusline percentage + 1.5px reading progress + Aerial outline spy
			var scrollPctEl = document.getElementById("scroll-percent");
			var progressBarEl = document.getElementById("reading-progress");
			var syncOutline = initOutlineScrollSpy();

			function updateScrollStatus() {
				var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
				var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
				var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
				if (progressBarEl) {
					progressBarEl.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
				}
				if (scrollPctEl) {
					if (scrollTop <= 8) scrollPctEl.textContent = "Top";
					else if (maxScroll > 0 && scrollTop >= maxScroll - 8) scrollPctEl.textContent = "Bot";
					else if (maxScroll > 0) scrollPctEl.textContent = Math.round(ratio * 100) + "%";
				}
				syncOutline();
			}
			window.addEventListener("scroll", updateScrollStatus, { passive: true });
			updateScrollStatus();

			// Initialize all Vim motion subsystems
			initSmearTracks();
			document.querySelectorAll('.buffer-body [role="tabpanel"]').forEach(initRelativeBuffer);
			initRelativeProjectList();
			initYankControls();
			initHairlineSpotlightCards();
			initScrollCommandTyping();

			var paletteRef = null;
			var whichKeyRef = null;
			var branchApi = null;
			var flashRef = initFlashJump();

			function closeCompetingOverlays() {
				if (heroBufferState.focused) setHeroBufferFocus(false);
				if (paletteRef && paletteRef.isOpen()) paletteRef.close();
				if (whichKeyRef && whichKeyRef.isOpen()) whichKeyRef.close();
				if (flashRef && flashRef.isActive()) flashRef.close();
				if (branchApi && branchApi.isOpen()) branchApi.close(false);
				if (readerToc && readerToc.isOpen()) readerToc.close(false);
			}

			var arcadeApi = initArcadeGame(closeCompetingOverlays);
			var usagiApi = initUsagiCompanion(function () {
				return Boolean(
					(arcadeApi && arcadeApi.isOpen())
					|| (paletteRef && paletteRef.isOpen())
					|| (flashRef && flashRef.isActive())
					|| (whichKeyRef && whichKeyRef.isOpen())
					|| (branchApi && branchApi.isOpen())
				);
			});
			branchApi = initBranchPopover(closeCompetingOverlays, arcadeApi, usagiApi);
			initHeroShell(arcadeApi, usagiApi);
			initPlayfulPolish();

			var shellTabBtn = document.getElementById("buf-tab-shell");
			if (shellTabBtn) {
				shellTabBtn.addEventListener("click", function () {
					if (heroBufferState.focused) setHeroBufferFocus(false);
					var posEl = document.getElementById("term-cursor-pos");
					if (posEl) posEl.textContent = "kyosuke-sh · interactive";
					var inp = document.getElementById("hero-shell-input");
					if (inp) setTimeout(function () { inp.focus(); }, 20);
				});
			}

			var inPageSearch = initInPageSearch(function (query) {
				if (paletteRef) paletteRef.open("grep", query);
			});

			whichKeyRef = initWhichKey(function (action) {
				if (action === "inpage-search" && inPageSearch) inPageSearch.open();
				else if (action === "find" && paletteRef) paletteRef.open("find");
				else if (action === "grep" && paletteRef) paletteRef.open("grep");
				else if (action === "command" && paletteRef) paletteRef.open("command");
				else if (action === "flash" && flashRef) flashRef.open();
				else if (action === "theme") toggleTheme(true);
				else if (action === "colorscheme") cycleColorScheme();
				else if (action === "arcade" && arcadeApi) arcadeApi.open();
				else if (action === "usagi" && usagiApi) usagiApi.toggle();
				else if (action === "sound") toggleSound();
				else if (action === "zen") toggleZenMode();
				else if (action === "blame") toggleBlameMode();
				else if (action === "nav-0") window.location.href = "/";
				else if (action === "top") {
					window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
					showVimEcho("top of buffer");
				} else if (action === "bottom") {
					window.scrollTo({ top: document.documentElement.scrollHeight, behavior: prefersReducedMotion ? "auto" : "smooth" });
					showVimEcho("bottom of buffer");
				}
			});

			paletteRef = initVimPalette({
				inPageSearch: inPageSearch,
				flash: flashRef,
				whichKey: whichKeyRef,
				arcade: arcadeApi,
				usagi: usagiApi,
				branch: branchApi
			});

			document.querySelectorAll("[data-open-inpage-search]").forEach(function (btn) {
				btn.addEventListener("click", function () {
					if (branchApi) branchApi.close(false);
					if (inPageSearch) inPageSearch.open();
				});
			});
			document.querySelectorAll("[data-open-flash]").forEach(function (btn) {
				btn.addEventListener("click", function () {
					if (branchApi) branchApi.close(false);
					if (flashRef) flashRef.open();
				});
			});
			document.querySelectorAll("[data-open-whichkey]").forEach(function (btn) {
				btn.addEventListener("click", function () {
					if (branchApi) branchApi.close(false);
					if (whichKeyRef) whichKeyRef.toggle();
				});
			});
			document.querySelectorAll("[data-toggle-zen]").forEach(function (btn) {
				btn.addEventListener("click", function () { toggleZenMode(); });
			});

			// Global Neovim-style keyboard shortcuts, Konami Code & Arcade controls
			var pendingG = false;
			var pendingGTimer = null;
			var konamiSeq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
			var konamiIdx = 0;

			document.addEventListener("keydown", function (e) {
				var kLower = (e.key || "").toLowerCase();

				if (arcadeApi && arcadeApi.isOpen()) {
					if (e.key === "Escape") { e.preventDefault(); arcadeApi.close(); return; }
					if (e.code === "Space" || e.key === "ArrowUp" || kLower === "w") { e.preventDefault(); if (!e.repeat) arcadeApi.jump(); return; }
					if (e.key === "ArrowDown" || kLower === "s") { e.preventDefault(); arcadeApi.setDuck(true); return; }
					return;
				}

				if ((e.metaKey || e.ctrlKey) && kLower === "k") {
					if (paletteRef) {
						e.preventDefault();
						if (whichKeyRef) whichKeyRef.close();
						if (flashRef) flashRef.close();
						if (branchApi) branchApi.close(false);
						if (paletteRef.isOpen()) paletteRef.close();
						else paletteRef.open("find");
					}
					return;
				}

				if (flashRef && flashRef.isActive()) {
					e.preventDefault();
					flashRef.handleKey(e.key);
					return;
				}

				var tag = (e.target && e.target.tagName) || "";
				if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
				if (paletteRef && paletteRef.isOpen()) return;

				if (!e.metaKey && !e.ctrlKey && !e.altKey) {
					if (e.key === konamiSeq[konamiIdx] || kLower === konamiSeq[konamiIdx]) {
						konamiIdx += 1;
						if (konamiIdx === konamiSeq.length) {
							konamiIdx = 0;
							showVimEcho("🎮 Konami Code unlocked! Launching GUTARA ARCADE...");
							if (arcadeApi) arcadeApi.open();
							return;
						}
					} else {
						konamiIdx = 0;
					}
				}

				if (e.key === "Escape" && readerToc && readerToc.isOpen()) {
					e.preventDefault();
					readerToc.close(true);
					return;
				}

				if (e.key === "Escape" && branchApi && branchApi.isOpen()) {
					e.preventDefault();
					branchApi.close(true);
					return;
				}

				if (whichKeyRef && whichKeyRef.isOpen()) {
					if (e.key === "Escape" || e.key === "?") {
						e.preventDefault();
						whichKeyRef.close();
						return;
					}
					whichKeyRef.close();
				}

				if (heroBufferState.focused && !e.metaKey && !e.ctrlKey && !e.altKey) {
					if (handleHeroBufferKey(e.key)) {
						e.preventDefault();
						return;
					}
				}

				if (e.ctrlKey && !e.metaKey && !e.altKey) {
					if (e.key === "d") {
						e.preventDefault();
						window.scrollBy({ top: window.innerHeight * 0.45, behavior: prefersReducedMotion ? "auto" : "smooth" });
						flashShowCmd("^d");
						return;
					}
					if (e.key === "u") {
						e.preventDefault();
						window.scrollBy({ top: -window.innerHeight * 0.45, behavior: prefersReducedMotion ? "auto" : "smooth" });
						flashShowCmd("^u");
						return;
					}
				}

				if (e.metaKey || e.ctrlKey || e.altKey) return;

				if (e.key === "Escape") {
					if (document.documentElement.classList.contains("is-zen")) {
						toggleZenMode(false);
						return;
					}
					if (inPageSearch && inPageSearch.isOpen()) {
						inPageSearch.clear(true);
						return;
					}
				}

				if (e.key === "g") {
					if (pendingG) {
						clearTimeout(pendingGTimer);
						pendingG = false;
						window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
						showVimEcho("top of buffer");
						flashShowCmd("gg");
					} else {
						pendingG = true;
						flashShowCmd("g");
						pendingGTimer = setTimeout(function () { pendingG = false; }, 550);
					}
					return;
				}
				pendingG = false;

				if (e.key === "G") {
					window.scrollTo({ top: document.documentElement.scrollHeight, behavior: prefersReducedMotion ? "auto" : "smooth" });
					showVimEcho("bottom of buffer");
					flashShowCmd("G");
				} else if (e.key === "j") {
					window.scrollBy({ top: 110, behavior: prefersReducedMotion ? "auto" : "smooth" });
					flashShowCmd("j");
				} else if (e.key === "k") {
					window.scrollBy({ top: -110, behavior: prefersReducedMotion ? "auto" : "smooth" });
					flashShowCmd("k");
				} else if (e.key === ":") {
					if (paletteRef) {
						e.preventDefault();
						paletteRef.open("command");
					}
				} else if (e.key === "/") {
					if (inPageSearch) {
						e.preventDefault();
						if (branchApi) branchApi.close(false);
						inPageSearch.open();
					}
				} else if (e.key === "n" && inPageSearch && inPageSearch.hasQuery()) {
					e.preventDefault();
					inPageSearch.step(1);
				} else if (e.key === "N" && inPageSearch && inPageSearch.hasQuery()) {
					e.preventDefault();
					inPageSearch.step(-1);
				} else if (e.key === "f" || e.key === "s") {
					if (flashRef) {
						e.preventDefault();
						if (branchApi) branchApi.close(false);
						flashRef.open();
					}
				} else if (e.key === "?") {
					if (whichKeyRef) {
						e.preventDefault();
						if (branchApi) branchApi.close(false);
						whichKeyRef.toggle();
					}
				} else if (e.key === "t") {
					toggleTheme(true);
					flashShowCmd("t");
				} else if (e.key === "l") {
					switchLanguage(getCurrentLang() === "ja" ? "en" : "ja", true);
					flashShowCmd("l");
				} else if (shortcutRoutes[e.key]) {
					flashShowCmd(e.key);
					window.location.href = shortcutRoutes[e.key];
				}
			});

			document.addEventListener("keyup", function (e) {
				if (!arcadeApi || !arcadeApi.isOpen()) return;
				var kLower = (e.key || "").toLowerCase();
				if (e.key === "ArrowDown" || kLower === "s") {
					arcadeApi.setDuck(false);
				}
			});
			window.addEventListener("blur", function () {
				if (arcadeApi && arcadeApi.isOpen()) arcadeApi.setDuck(false);
			});`;
}

export function buildVimClientJs(): string {
	return `(function () {${renderCoreHelpersJs()}${renderPlayfulClientJs()}${renderSmearCursorJs()}${renderRelativeNumberJs()}${renderYankFlashJs()}${renderInPageSearchJs()}${renderFlashAndWhichKeyJs()}${renderPaletteJs()}${renderReaderTocJs()}${renderPolishAnimationsJs()}${renderBootstrapJs()}
})();`;
}
