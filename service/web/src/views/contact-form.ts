import type { SupportedLang } from "../../../shared/lang";
import {
	CONTACT_API_PATH,
	CONTACT_EMAIL,
	CONTACT_EMAIL_MAX_LENGTH,
	CONTACT_MESSAGE_MAX_LENGTH,
	CONTACT_MESSAGE_MIN_LENGTH,
	CONTACT_NAME_MAX_LENGTH,
	CONTACT_PHONE_MAX_LENGTH,
	PRIVACY_PATH,
	TERMS_PATH,
} from "../config/constants";
import {
	CONTACT_SERVICES,
	type ContactService,
} from "../config/contact-services";
import { escapeHtml } from "../lib/html";

export interface ContactFormOptions {
	pageId: "work" | "about";
	pagePath: "/work" | "/about";
	lang: SupportedLang;
	turnstileSiteKey?: string;
	contactSent?: boolean;
	contactService?: ContactService;
}

const PLACEHOLDERS = {
	name: { ja: "山田 太郎", en: "Jane Doe" },
	email: { ja: "you@example.com", en: "you@example.com" },
	phone: { ja: "090-1234-5678", en: "+81 90-1234-5678" },
	message: {
		ja: "実現したいこと・現在の課題・ご希望の時期など、箇条書きでもお気軽にご記入ください。",
		en: "Share what you want to achieve, current challenges, or rough timeline — bullet points are welcome.",
	},
} as const;

function renderContactStatusBanner(contactSent: boolean): string {
	if (!contactSent) {
		return '<div class="contact-form-status" role="status" aria-live="polite" data-contact-status hidden></div>';
	}
	return `
		<div class="contact-form-status" role="status" aria-live="polite" data-contact-status data-state="success">
			<span data-i18n="ja">お問い合わせを受け付けました。内容を確認のうえ折り返しご連絡いたします。</span>
			<span data-i18n="en">Your inquiry has been sent. I will review it and get back to you soon.</span>
		</div>`;
}

function renderContactIdentityFields(
	prefix: string,
	lang: SupportedLang,
): string {
	return `
				<div class="contact-form-row">
					<div class="contact-field">
						<label class="contact-label" for="${prefix}-name">
							<span data-i18n="ja">お名前</span>
							<span data-i18n="en">Name</span>
							<span class="contact-req" aria-hidden="true">*</span>
						</label>
						<input
							class="contact-input"
							id="${prefix}-name"
							name="name"
							type="text"
							required
							maxlength="${CONTACT_NAME_MAX_LENGTH}"
							autocomplete="name"
							aria-describedby="${prefix}-name-error"
							placeholder="${escapeHtml(PLACEHOLDERS.name[lang])}"
							data-placeholder-ja="${escapeHtml(PLACEHOLDERS.name.ja)}"
							data-placeholder-en="${escapeHtml(PLACEHOLDERS.name.en)}"
						/>
						<p class="contact-field-error" id="${prefix}-name-error" data-field-error="name" hidden></p>
					</div>

					<div class="contact-field">
						<label class="contact-label" for="${prefix}-email">
							<span data-i18n="ja">メールアドレス</span>
							<span data-i18n="en">Email</span>
							<span class="contact-req" aria-hidden="true">*</span>
						</label>
						<input
							class="contact-input"
							id="${prefix}-email"
							name="email"
							type="email"
							required
							maxlength="${CONTACT_EMAIL_MAX_LENGTH}"
							autocomplete="email"
							aria-describedby="${prefix}-email-error"
							placeholder="${escapeHtml(PLACEHOLDERS.email[lang])}"
							data-placeholder-ja="${escapeHtml(PLACEHOLDERS.email.ja)}"
							data-placeholder-en="${escapeHtml(PLACEHOLDERS.email.en)}"
						/>
						<p class="contact-field-error" id="${prefix}-email-error" data-field-error="email" hidden></p>
					</div>
				</div>`;
}

function renderContactDetailFields(
	prefix: string,
	lang: SupportedLang,
	turnstileSiteKey?: string,
): string {
	const turnstileBlock = turnstileSiteKey
		? `
				<div class="contact-field contact-turnstile">
					<div class="cf-turnstile" data-sitekey="${escapeHtml(turnstileSiteKey)}" data-theme="dark"></div>
					<p class="contact-field-error" id="${prefix}-turnstile-error" data-field-error="turnstileToken" hidden></p>
				</div>`
		: "";

	return `
				<div class="contact-field">
					<label class="contact-label" for="${prefix}-phone">
						<span data-i18n="ja">電話番号</span>
						<span data-i18n="en">Phone</span>
						<span class="contact-opt">
							<span data-i18n="ja">任意</span>
							<span data-i18n="en">Optional</span>
						</span>
					</label>
					<input
						class="contact-input"
						id="${prefix}-phone"
						name="phone"
						type="tel"
						maxlength="${CONTACT_PHONE_MAX_LENGTH}"
						autocomplete="tel"
						aria-describedby="${prefix}-phone-error"
						placeholder="${escapeHtml(PLACEHOLDERS.phone[lang])}"
						data-placeholder-ja="${escapeHtml(PLACEHOLDERS.phone.ja)}"
						data-placeholder-en="${escapeHtml(PLACEHOLDERS.phone.en)}"
					/>
					<p class="contact-field-error" id="${prefix}-phone-error" data-field-error="phone" hidden></p>
				</div>

				<div class="contact-field">
					<label class="contact-label" for="${prefix}-message">
						<span data-i18n="ja">要件・ご相談内容</span>
						<span data-i18n="en">Inquiry Details</span>
						<span class="contact-req" aria-hidden="true">*</span>
					</label>
					<textarea
						class="contact-input contact-textarea"
						id="${prefix}-message"
						name="message"
						rows="5"
						required
						minlength="${CONTACT_MESSAGE_MIN_LENGTH}"
						maxlength="${CONTACT_MESSAGE_MAX_LENGTH}"
						aria-describedby="${prefix}-message-error"
						placeholder="${escapeHtml(PLACEHOLDERS.message[lang])}"
						data-placeholder-ja="${escapeHtml(PLACEHOLDERS.message.ja)}"
						data-placeholder-en="${escapeHtml(PLACEHOLDERS.message.en)}"
					></textarea>
					<p class="contact-field-error" id="${prefix}-message-error" data-field-error="message" hidden></p>
				</div>
				${turnstileBlock}`;
}

function renderContactServiceField(
	prefix: string,
	options: ContactFormOptions,
): string {
	const selected = options.contactService ?? "general";
	const choices = CONTACT_SERVICES.map(
		({ id, label }) =>
			`<option value="${escapeHtml(id)}" data-option-ja="${escapeHtml(label.ja)}" data-option-en="${escapeHtml(label.en)}"${id === selected ? " selected" : ""}>${escapeHtml(label[options.lang])}</option>`,
	).join("");
	return `
				<div class="contact-field">
					<label class="contact-label" for="${prefix}-service">
						<span data-i18n="ja">対象サービス</span>
						<span data-i18n="en">Service</span>
					</label>
					<select class="contact-input" id="${prefix}-service" name="service" aria-describedby="${prefix}-service-error">${choices}</select>
					<p class="contact-field-error" id="${prefix}-service-error" data-field-error="service" hidden></p>
				</div>`;
}

export function renderContactForm(options: ContactFormOptions): string {
	const prefix = `contact-${options.pageId}`;
	return `
		<div class="contact-form-panel">
			<div class="contact-form-bar">
				<span class="contact-form-cmd">$ send --to ${escapeHtml(CONTACT_EMAIL)}</span>
				<span class="contact-form-badge">
					<span data-i18n="ja">● メールで折り返しご連絡します</span>
					<span data-i18n="en">● Replies sent via email</span>
				</span>
			</div>

			<form
				class="contact-form"
				action="${CONTACT_API_PATH}"
				method="post"
				enctype="multipart/form-data"
				data-contact-form
			>
				<input type="hidden" name="pagePath" value="${escapeHtml(options.pagePath)}" />
				<input type="hidden" name="lang" value="${options.lang}" data-contact-lang />

				<div class="contact-hp" aria-hidden="true">
					<label for="${prefix}-website">Leave this field empty</label>
					<input
						id="${prefix}-website"
						name="website"
						type="text"
						tabindex="-1"
						autocomplete="nope"
						data-1p-ignore
						data-lpignore="true"
					/>
				</div>

				${renderContactServiceField(prefix, options)}
				${renderContactIdentityFields(prefix, options.lang)}
				${renderContactDetailFields(prefix, options.lang, options.turnstileSiteKey)}

				<div class="contact-form-actions">
					<button type="submit" class="btn btn-primary contact-submit-btn" data-contact-submit>
						<span data-i18n="ja">この内容で送信する →</span>
						<span data-i18n="en">Send Inquiry →</span>
					</button>
					<p class="contact-form-hint">
						<span data-i18n="ja">送信内容は ${escapeHtml(CONTACT_EMAIL)} 宛てに届きます。送信により<a class="legal-inline-link" href="${PRIVACY_PATH}">プライバシーポリシー</a>および<a class="legal-inline-link" href="${TERMS_PATH}">利用規約</a>に同意したものとみなします。</span>
						<span data-i18n="en">Messages are delivered to ${escapeHtml(CONTACT_EMAIL)}. By submitting, you agree to the <a class="legal-inline-link" href="${PRIVACY_PATH}?lang=en">Privacy Policy</a> and <a class="legal-inline-link" href="${TERMS_PATH}?lang=en">Terms of Service</a>.</span>
					</p>
				</div>

				${renderContactStatusBanner(Boolean(options.contactSent))}
			</form>
		</div>`;
}

function renderContactFormDomHelpersJs(): string {
	return `
			var KNOWN_FIELDS = { name: true, email: true, phone: true, message: true, service: true, turnstileToken: true };

			function currentLang() {
				return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "ja";
			}

			function syncFormLang(form) {
				var lang = currentLang();
				var langInput = form.querySelector("[data-contact-lang]");
				if (langInput) langInput.value = lang;
				var options = form.querySelectorAll("option[data-option-ja][data-option-en]");
				for (var j = 0; j < options.length; j++) {
					options[j].textContent = options[j].getAttribute("data-option-" + lang);
				}
				var fields = form.querySelectorAll("[data-placeholder-ja][data-placeholder-en]");
				for (var i = 0; i < fields.length; i++) {
					var el = fields[i];
					var nextPlaceholder = lang === "en"
						? el.getAttribute("data-placeholder-en")
						: el.getAttribute("data-placeholder-ja");
					if (nextPlaceholder !== null) {
						el.setAttribute("placeholder", nextPlaceholder);
					}
				}
			}

			function setStatus(form, state, text) {
				var box = form.querySelector("[data-contact-status]");
				if (!box) return;
				if (!text) {
					box.hidden = true;
					box.textContent = "";
					box.removeAttribute("data-state");
					return;
				}
				box.setAttribute("data-state", state);
				box.textContent = text;
				box.hidden = false;
			}

			function clearFieldError(form, fieldName) {
				if (!KNOWN_FIELDS[fieldName]) return;
				var errEl = form.querySelector('[data-field-error="' + fieldName + '"]');
				if (errEl) {
					errEl.textContent = "";
					errEl.hidden = true;
				}
				var inputEl = form.querySelector('[name="' + fieldName + '"]');
				if (inputEl) {
					inputEl.removeAttribute("aria-invalid");
				}
			}

			function applyFieldErrors(form, fieldErrors) {
				if (!fieldErrors) return;
				var firstInvalid = null;
				var keys = Object.keys(fieldErrors);
				for (var i = 0; i < keys.length; i++) {
					var key = keys[i];
					var msg = fieldErrors[key];
					if (!KNOWN_FIELDS[key] || !msg) continue;
					var errEl = form.querySelector('[data-field-error="' + key + '"]');
					if (errEl) {
						errEl.textContent = msg;
						errEl.hidden = false;
					}
					var inputEl = form.querySelector('[name="' + key + '"]');
					if (inputEl) {
						inputEl.setAttribute("aria-invalid", "true");
						if (!firstInvalid) firstInvalid = inputEl;
					}
				}
				if (firstInvalid && typeof firstInvalid.focus === "function") {
					firstInvalid.focus();
				}
			}

			function resetTurnstile() {
				if (window.turnstile && typeof window.turnstile.reset === "function") {
					try { window.turnstile.reset(); } catch (_) {}
				}
			}`;
}

function renderContactFormSubmitJs(): string {
	return `
			function clearAllErrors(form) {
				var names = Object.keys(KNOWN_FIELDS);
				for (var i = 0; i < names.length; i++) {
					clearFieldError(form, names[i]);
				}
			}

			function bindForm(form) {
				form.noValidate = true;
				syncFormLang(form);

				form.addEventListener("input", function (event) {
					var target = event.target;
					if (target && target.name) {
						clearFieldError(form, target.name);
					}
				});

				form.addEventListener("submit", function (event) {
					if (typeof window.fetch !== "function") return;
					event.preventDefault();
					var submitBtn = form.querySelector("[data-contact-submit]");
					if (submitBtn && submitBtn.disabled) return;

					clearAllErrors(form);
					var lang = currentLang();
					var fd = new FormData(form);
					var payload = {
						name: String(fd.get("name") || ""),
						email: String(fd.get("email") || ""),
						phone: String(fd.get("phone") || ""),
						message: String(fd.get("message") || ""),
						service: String(fd.get("service") || ""),
						website: String(fd.get("website") || ""),
						pagePath: String(fd.get("pagePath") || window.location.pathname || "/work"),
						lang: lang,
						turnstileToken: String(fd.get("cf-turnstile-response") || "")
					};

					if (submitBtn) {
						submitBtn.disabled = true;
						submitBtn.setAttribute("aria-busy", "true");
					}
					setStatus(form, "submitting", lang === "en" ? "Sending your inquiry..." : "送信中です...");

					fetch(form.getAttribute("action") || ${JSON.stringify(CONTACT_API_PATH)}, {
						method: "POST",
						headers: { "Content-Type": "application/json", Accept: "application/json" },
						body: JSON.stringify(payload)
					})
						.then(function (res) {
							return res.json().catch(function () {
								return { ok: false, message: "" };
							}).then(function (data) {
								return { ok: res.ok && Boolean(data && data.ok), data: data || {} };
							});
						})
						.then(function (result) {
							if (result.ok) {
								form.reset();
								var service = form.querySelector("[name=service]");
								if (service) service.value = payload.service;
								syncFormLang(form);
								resetTurnstile();
								setStatus(form, "success", result.data.message || (lang === "en" ? "Your inquiry has been sent." : "お問い合わせを送信しました。"));
								return;
							}
							applyFieldErrors(form, result.data.fieldErrors);
							resetTurnstile();
							setStatus(form, "error", result.data.message || (lang === "en" ? "Failed to send. Please email " + fallbackEmail + " directly." : "送信に失敗しました。お手数ですが " + fallbackEmail + " へ直接ご連絡ください。"));
						})
						.catch(function () {
							resetTurnstile();
							setStatus(form, "error", lang === "en" ? "Network error. Please retry or email " + fallbackEmail + " directly." : "通信エラーが発生しました。再度お試しいただくか " + fallbackEmail + " へ直接ご連絡ください。");
						})
						.finally(function () {
							if (submitBtn) {
								submitBtn.disabled = false;
								submitBtn.removeAttribute("aria-busy");
							}
						});
				});
			}`;
}

export function buildContactFormJs(): string {
	return `(function () {
			var forms = document.querySelectorAll("[data-contact-form]");
			if (!forms.length) return;
			var fallbackEmail = ${JSON.stringify(CONTACT_EMAIL)};
			${renderContactFormDomHelpersJs()}
			${renderContactFormSubmitJs()}

			for (var i = 0; i < forms.length; i++) {
				bindForm(forms[i]);
			}

			if (typeof MutationObserver !== "undefined") {
				var observer = new MutationObserver(function () {
					for (var j = 0; j < forms.length; j++) {
						syncFormLang(forms[j]);
					}
				});
				observer.observe(document.documentElement, {
					attributes: true,
					attributeFilter: ["data-lang"]
				});
			}
		})();`;
}

export function renderContactFormScript(
	scriptHref: string,
	turnstileSiteKey?: string,
): string {
	const turnstileTag = turnstileSiteKey
		? '\n\t<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>'
		: "";

	return `${turnstileTag}\n\t<script defer src="${escapeHtml(scriptHref)}"></script>`;
}
