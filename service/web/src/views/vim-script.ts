/**
 * Modular client-side script generator for kyosuke.dev Terminal Craft & Vim motions.
 *
 * Implements:
 * - 01: Smear Cursor Glide (header nav, Hero buffer tabs, /products filter bar)
 * - 02: Relative Line Number + Cursorline (Hero buffer & /products OSS list)
 * - 05: Yank Highlight (vim.highlight.on_yank) & bottom Vim echo toast
 * - 06: Hidden `:` Noice Command Bar & `/` Telescope Fuzzy Finder
 * - Plus existing theme/lang/mobile-nav/reveal/scroll statusline behaviors
 */

function renderCoreHelpersJs(): string {
	return `
			var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			var shortcutRoutes = { "0": "/", "1": "/about", "2": "/products", "3": "/work", "4": "/docs" };
			var smearUpdaters = [];
			var echoTimer = null;

			function getCurrentLang() {
				return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "ja";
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
				}, 2200);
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

			function setTheme(next, announce) {
				var resolved = next === "light" ? "light" : "dark";
				document.documentElement.setAttribute("data-theme", resolved);
				try {
					localStorage.setItem("kyosuke-theme", resolved);
				} catch (_) {}
				if (announce) {
					showVimEcho("colorscheme = " + (resolved === "dark" ? "graphite-dark" : "terminal-paper"));
				}
			}

			function toggleTheme(announce) {
				var current = document.documentElement.getAttribute("data-theme") || "dark";
				setTheme(current === "dark" ? "light" : "dark", announce);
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
					if (accent) {
						indicator.setAttribute("data-accent", accent);
					} else {
						indicator.removeAttribute("data-accent");
					}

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
			// 02: Relative Line Number + Cursorline tracking for Hero buffers and OSS list
			var relBufferSyncs = [];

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
						posEl.textContent = "Ln " + String(activeIdx + 1).padStart(2, "0") + " · relnum";
					}
				}

				rows.forEach(function (row, i) {
					row.addEventListener("mouseenter", function () { render(i, true); });
					row.addEventListener("click", function () { render(i, true); });
				});

				var syncFn = function () {
					if (!panel.hasAttribute("hidden")) {
						render(activeIdx, true);
					}
				};
				relBufferSyncs.push(syncFn);
				requestAnimationFrame(syncFn);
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
			// 05: Yank Highlight (vim.highlight.on_yank) for contact copy & doc code blocks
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
				var original = btn.textContent || "copy";
				function onSuccess() {
					btn.textContent = "✓ yanked";
					btn.classList.add("is-copied");
					triggerYankHighlight(targetEl, text);
					setTimeout(function () {
						btn.textContent = original;
						btn.classList.remove("is-copied");
					}, 1500);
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
						var targetEl = card
							? card.querySelector(".yank-target, .contact-value")
							: mcpBox
								? mcpBox.querySelector(".mcp-cmd-pre")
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

function renderPaletteJs(): string {
	return `
			// 06: Hidden Noice ':' Command Bar & Telescope '/' Fuzzy Finder
			function initVimPalette() {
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
				var closeBtn = document.getElementById("vim-palette-close");
				var statusMode = document.getElementById("status-mode");
				var dataNode = document.getElementById("vim-palette-data");
				if (!backdrop || !dialog || !input || !dataNode) return null;

				var defaultModeLabel = statusMode ? (statusMode.textContent || "NORMAL") : "NORMAL";
				var entries = [];
				try {
					entries = JSON.parse(dataNode.textContent || "[]");
				} catch (_) {
					entries = [];
				}

				var builtinCommands = [
					{ name: "home", desc: { ja: "トップページへ移動", en: "Go to home page" }, run: function () { window.location.href = "/"; } },
					{ name: "about", desc: { ja: "私について・スタンス", en: "Open about & philosophy" }, run: function () { window.location.href = "/about"; } },
					{ name: "products", desc: { ja: "サービス・制作物一覧", en: "Browse products & OSS" }, run: function () { window.location.href = "/products"; } },
					{ name: "work", desc: { ja: "お仕事のご相談・メニュー", en: "Work with me & advisory" }, run: function () { window.location.href = "/work"; } },
					{ name: "docs", desc: { ja: "開発規約・ドキュメント", en: "Engineering handbook & docs" }, run: function () { window.location.href = "/docs"; } },
					{ name: "playbook", desc: { ja: "開発プレイブック・標準ディレクトリ構成", en: "Development playbook & directory blueprints" }, run: function () { window.location.href = "/docs#playbook"; } },
					{ name: "theme", desc: { ja: "ダーク / ライトテーマ切替", en: "Toggle dark / light colorscheme" }, run: function () { toggleTheme(true); } },
					{ name: "theme dark", desc: { ja: "Smoked Graphite Dark に切替", en: "Switch to Smoked Graphite Dark" }, run: function () { setTheme("dark", true); } },
					{ name: "theme light", desc: { ja: "Warm Terminal Paper Light に切替", en: "Switch to Warm Terminal Paper" }, run: function () { setTheme("light", true); } },
					{ name: "lang", desc: { ja: "日本語 / 英語を切替", en: "Toggle JA / EN locale" }, run: function () { switchLanguage(getCurrentLang() === "ja" ? "en" : "ja", true); } },
					{ name: "lang ja", desc: { ja: "表示言語を日本語に変更", en: "Set locale to Japanese" }, run: function () { switchLanguage("ja", true); } },
					{ name: "lang en", desc: { ja: "表示言語を英語に変更", en: "Set locale to English" }, run: function () { switchLanguage("en", true); } },
					{ name: "top", desc: { ja: "ページ先頭へスクロール (gg)", en: "Scroll to top of page (gg)" }, run: function () { window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" }); showVimEcho("top of buffer"); } },
					{ name: "bottom", desc: { ja: "ページ末尾へスクロール (G)", en: "Scroll to bottom of page (G)" }, run: function () { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: prefersReducedMotion ? "auto" : "smooth" }); showVimEcho("bottom of buffer"); } },
					{ name: "find", desc: { ja: "Telescope ファジー検索を開く (/)", en: "Switch to Telescope fuzzy finder (/)" }, keepOpen: true, run: function () { setPaletteMode("find", ""); } },
					{ name: "mcp", desc: { ja: "mcp.kyosuke.dev を新しいタブで開く", en: "Open mcp.kyosuke.dev in new tab" }, run: function () { window.open("https://mcp.kyosuke.dev", "_blank", "noopener,noreferrer"); } },
					{ name: "github", desc: { ja: "github.com/kkyosuke を開く", en: "Open github.com/kkyosuke" }, run: function () { window.open("https://github.com/kkyosuke", "_blank", "noopener,noreferrer"); } }
				];

				entries.forEach(function (entry) {
					if (entry.command && entry.href && !builtinCommands.some(function (c) { return c.name === entry.command; })) {
						builtinCommands.push({
							name: entry.command,
							desc: entry.title,
							run: function () { window.location.href = entry.href; }
						});
					}
				});

				var state = { open: false, mode: "command", activeIndex: 0, items: [], lastFocus: null };

				function resolveEntryHref(entry) {
					if (entry.docSlug) {
						return "/docs/" + getCurrentLang() + "/" + entry.docSlug;
					}
					return entry.href || "/";
				}

				function fuzzyScore(text, query) {
					if (!query) return 1;
					var t = text.toLowerCase();
					var q = query.toLowerCase();
					var subIdx = t.indexOf(q);
					if (subIdx !== -1) return 100 - subIdx;
					var ti = 0;
					var score = 0;
					for (var qi = 0; qi < q.length; qi++) {
						var found = t.indexOf(q[qi], ti);
						if (found === -1) return 0;
						score += found === ti ? 4 : 1;
						ti = found + 1;
					}
					return score;
				}

				function setStatusBadge(mode) {
					if (!statusMode) return;
					if (mode === "command") {
						statusMode.textContent = "COMMAND";
						statusMode.setAttribute("data-mode", "command");
					} else if (mode === "find") {
						statusMode.textContent = "SEARCH";
						statusMode.setAttribute("data-mode", "search");
					} else {
						statusMode.textContent = defaultModeLabel;
						statusMode.removeAttribute("data-mode");
					}
				}

				function renderPreview(entry) {
					var pathEl = document.getElementById("vim-preview-path");
					var badgeEl = document.getElementById("vim-preview-badge");
					var titleEl = document.getElementById("vim-preview-title");
					var summaryEl = document.getElementById("vim-preview-summary");
					var metaEl = document.getElementById("vim-preview-meta");
					var lang = getCurrentLang();
					if (!entry) {
						if (pathEl) pathEl.textContent = "no-match";
						if (badgeEl) badgeEl.textContent = "0";
						if (titleEl) titleEl.textContent = lang === "en" ? "No matching buffer" : "一致する項目がありません";
						if (summaryEl) summaryEl.textContent = lang === "en" ? "Try another keyword (e.g. usagi, adet, work, commit)." : "別のキーワードで検索してください（例: usagi, adet, work, commit）。";
						if (metaEl) metaEl.textContent = "";
						return;
					}
					if (pathEl) pathEl.textContent = entry.path[lang] || entry.path.ja;
					if (badgeEl) badgeEl.textContent = entry.badge[lang] || entry.badge.ja;
					if (titleEl) titleEl.textContent = entry.title[lang] || entry.title.ja;
					if (summaryEl) summaryEl.textContent = entry.summary[lang] || entry.summary.ja;
					if (metaEl) metaEl.textContent = entry.meta || resolveEntryHref(entry);
				}

				function buildPaletteItemButton(caretText, mainClass, mainText, rightClass, rightText, selected) {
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
					mainSpan.textContent = mainText;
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
						var filteredCmds = builtinCommands.filter(function (c) {
							if (!query) return true;
							var desc = (c.desc[lang] || c.desc.ja || "").toLowerCase();
							return c.name.indexOf(query.toLowerCase()) !== -1 || desc.indexOf(query.toLowerCase()) !== -1;
						});
						state.items = filteredCmds;
						if (state.activeIndex >= filteredCmds.length) state.activeIndex = 0;

						cmdList.innerHTML = "";
						if (filteredCmds.length === 0) {
							var emptyLi = document.createElement("li");
							emptyLi.className = "vim-palette-empty";
							emptyLi.textContent = lang === "en" ? 'Press Enter to run ":' + query + '"' : 'Enter で ":' + query + '" を実行';
							cmdList.appendChild(emptyLi);
						} else {
							filteredCmds.forEach(function (cmd, idx) {
								var li = document.createElement("li");
								var selected = idx === state.activeIndex;
								var btn = buildPaletteItemButton(
									selected ? "▸" : " ",
									"vim-item-cmd",
									":" + cmd.name,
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

					var scored = entries
						.map(function (entry) {
							var haystack = [
								entry.path.ja,
								entry.path.en,
								entry.title.ja,
								entry.title.en,
								entry.summary.ja,
								entry.summary.en,
								entry.badge.ja,
								entry.badge.en,
								entry.meta || ""
							].join(" ");
							return { entry: entry, score: fuzzyScore(haystack, query) };
						})
						.filter(function (row) { return row.score > 0; })
						.sort(function (a, b) { return b.score - a.score; });

					state.items = scored.map(function (row) { return row.entry; });
					if (state.activeIndex >= state.items.length) state.activeIndex = 0;

					findList.innerHTML = "";
					if (state.items.length === 0) {
						var emptyFind = document.createElement("li");
						emptyFind.className = "vim-palette-empty";
						emptyFind.textContent = "No matches";
						findList.appendChild(emptyFind);
						renderPreview(null);
					} else {
						state.items.forEach(function (entry, idx) {
							var li = document.createElement("li");
							var selected = idx === state.activeIndex;
							var label = entry.path[lang] || entry.path.ja;
							var badge = entry.badge[lang] || entry.badge.ja;
							var btn = buildPaletteItemButton(
								selected ? "▸" : " ",
								"vim-item-label",
								label,
								"vim-item-badge",
								badge,
								selected
							);
							btn.addEventListener("mouseenter", function () {
								state.activeIndex = idx;
								updateSelectionHighlight(findList);
								renderPreview(entry);
							});
							btn.addEventListener("click", function () { openEntry(entry); });
							li.appendChild(btn);
							findList.appendChild(li);
						});
						renderPreview(state.items[state.activeIndex]);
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
					closePalette();
					showVimEcho("E492: Not an editor command: :" + normalized, true);
				}

				function setPaletteMode(mode, initialQuery) {
					state.mode = mode === "find" ? "find" : "command";
					state.activeIndex = 0;
					dialog.setAttribute("data-palette-mode", state.mode);
					sigil.textContent = state.mode === "command" ? ":" : "❯";
					var lang = getCurrentLang();
					input.placeholder = state.mode === "command"
						? (lang === "en" ? "work, products, theme, lang, top..." : "work, products, theme, lang, top...")
						: (lang === "en" ? "Find pages, products, docs (usagi, adet, commit)..." : "ページ・制作物・規約を検索 (usagi, adet, commit...)");

					if (modeCmdBtn) modeCmdBtn.setAttribute("aria-selected", String(state.mode === "command"));
					if (modeFindBtn) modeFindBtn.setAttribute("aria-selected", String(state.mode === "find"));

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
					setStatusBadge(state.mode);
					renderList();
					input.focus();
				}

				function openPalette(mode) {
					if (!state.open) {
						state.lastFocus = document.activeElement;
					}
					state.open = true;
					state.openedAt = Date.now();
					backdrop.removeAttribute("hidden");
					backdrop.classList.remove("is-open");
					void backdrop.offsetWidth;
					backdrop.classList.add("is-open");
					setPaletteMode(mode, "");
				}

				function closePalette() {
					if (!state.open) return;
					state.open = false;
					backdrop.classList.remove("is-open");
					backdrop.setAttribute("hidden", "");
					setStatusBadge("default");
					if (state.lastFocus && typeof state.lastFocus.focus === "function") {
						state.lastFocus.focus();
					}
				}

				input.addEventListener("input", function () {
					if (Date.now() - (state.openedAt || 0) < 80) {
						var trigger = state.mode === "command" ? ":" : "/";
						if (input.value === trigger) {
							input.value = "";
						}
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
						setPaletteMode(state.mode === "command" ? "find" : "command", "");
						return;
					}
					if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
						e.preventDefault();
						if (state.items.length > 0) {
							state.activeIndex = (state.activeIndex + 1) % state.items.length;
							updateSelectionHighlight(state.mode === "command" ? cmdList : findList);
							if (state.mode === "find") renderPreview(state.items[state.activeIndex]);
						}
						return;
					}
					if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
						e.preventDefault();
						if (state.items.length > 0) {
							state.activeIndex = (state.activeIndex - 1 + state.items.length) % state.items.length;
							updateSelectionHighlight(state.mode === "command" ? cmdList : findList);
							if (state.mode === "find") renderPreview(state.items[state.activeIndex]);
						}
						return;
					}
					if (e.key === "Enter") {
						e.preventDefault();
						if (state.mode === "command") {
							runRawCommand(input.value);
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
				themeToggle.addEventListener("click", function () { toggleTheme(true); });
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
					if (expanded) {
						mobilePanel.setAttribute("hidden", "");
					} else {
						mobilePanel.removeAttribute("hidden");
					}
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
						if (charIndex >= fullCommand.length) {
							clearInterval(typeInterval);
						}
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
						if (cmdHint && typedTarget) {
							typedTarget.textContent = cmdHint;
						}
						requestAnimationFrame(function () {
							relBufferSyncs.forEach(function (fn) { fn(); });
						});
					});
				});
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
							if (selected === "all" || value === selected) {
								target.removeAttribute("hidden");
							} else {
								target.setAttribute("hidden", "");
							}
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
				revealNodes.forEach(function (node) {
					revealObserver.observe(node);
				});
			} else {
				revealNodes.forEach(function (node) {
					node.classList.add("is-visible");
				});
			}

			// Scroll statusline percentage
			var scrollPctEl = document.getElementById("scroll-percent");
			function updateScrollStatus() {
				var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
				var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
				if (scrollPctEl) {
					if (scrollTop <= 8) {
						scrollPctEl.textContent = "Top";
					} else if (maxScroll > 0 && scrollTop >= maxScroll - 8) {
						scrollPctEl.textContent = "Bot";
					} else if (maxScroll > 0) {
						scrollPctEl.textContent = Math.round((scrollTop / maxScroll) * 100) + "%";
					}
				}
			}
			window.addEventListener("scroll", updateScrollStatus, { passive: true });
			updateScrollStatus();

			// Initialize Vim motion subsystems
			initSmearTracks();
			document.querySelectorAll('.buffer-body [role="tabpanel"]').forEach(initRelativeBuffer);
			initRelativeProjectList();
			initYankControls();
			var palette = initVimPalette();

			// Global Neovim-style keyboard shortcuts
			document.addEventListener("keydown", function (e) {
				if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
					if (palette) {
						e.preventDefault();
						if (palette.isOpen()) {
							palette.close();
						} else {
							palette.open("find");
						}
					}
					return;
				}
				if (e.metaKey || e.ctrlKey || e.altKey) return;
				var tag = (e.target && e.target.tagName) || "";
				if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
				if (palette && palette.isOpen()) return;

				if (e.key === "Escape" && readerToc && readerToc.isOpen()) {
					e.preventDefault();
					readerToc.close(true);
					return;
				}

				if (e.key === ":") {
					if (palette) {
						e.preventDefault();
						palette.open("command");
					}
				} else if (e.key === "/") {
					if (palette) {
						e.preventDefault();
						palette.open("find");
					}
				} else if (e.key === "t") {
					toggleTheme(true);
				} else if (e.key === "l") {
					switchLanguage(getCurrentLang() === "ja" ? "en" : "ja", true);
				} else if (shortcutRoutes[e.key]) {
					window.location.href = shortcutRoutes[e.key];
				}
			});`;
}

export function renderVimClientScript(): string {
	return `<script>
		(function () {${renderCoreHelpersJs()}${renderSmearCursorJs()}${renderRelativeNumberJs()}${renderYankFlashJs()}${renderPaletteJs()}${renderReaderTocJs()}${renderBootstrapJs()}
		})();
	</script>`;
}
