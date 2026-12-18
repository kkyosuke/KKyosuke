import { app } from "../index";
import type { ContactEmailPayload } from "../src/config/env";
import { describe, expect, test } from "bun:test";

const origin = "https://kyosuke.dev";
const inquiry = {
	name: "Contact test",
	email: "sender@example.test",
	message: "A synthetic inquiry for the portfolio form.",
	pagePath: "/about",
	lang: "en",
};

describe("contact service selection", () => {
	test("only one known query slug is preselected and it is not publicly cached", async () => {
		const res = await app.request(`${origin}/about?service=taka&lang=en`);
		const html = await res.text();
		expect(res.headers.get("cache-control")).toBe("private, no-store");
		expect(html).toContain('id="contact"');
		expect(html).toContain('for="contact-about-service"');
		expect(html).toContain('name="service"');
		expect(html).toContain(
			'<option value="taka" data-option-ja="TAKA（鷹）" data-option-en="TAKA" selected>TAKA</option>',
		);
		expect(html).toContain('value="tenpla"');

		for (const query of [
			"",
			"?service=invalid",
			"?service=taka&service=tenpla",
			"?service=%3Cx-choice%3E",
		]) {
			const fallback = await (
				await app.request(`${origin}/about${query}`)
			).text();
			expect(fallback).toContain('data-option-en="General / other" selected');
			expect(fallback).not.toContain('data-option-en="TAKA" selected');
			expect(fallback).not.toContain("<x-choice>");
		}
		const work = await (await app.request(`${origin}/work`)).text();
		expect(work).toContain('for="contact-work-service"');
		expect(work).toContain('data-option-en="General / other" selected');
	});

	test("selected services reach the mocked delivery, including a native form override", async () => {
		const deliveries: ContactEmailPayload[] = [];
		const env = {
			SITE_URL: origin,
			EMAIL: {
				async send(payload: ContactEmailPayload) {
					deliveries.push(payload);
					return { messageId: "synthetic" };
				},
			},
		};
		const json = (service?: unknown) =>
			app.request(
				`${origin}/api/contact`,
				{
					method: "POST",
					headers: { origin, "Content-Type": "application/json" },
					body: JSON.stringify({ ...inquiry, service }),
				},
				env,
			);
		expect((await json("taka")).status).toBe(200);
		expect(deliveries[0]?.text).toContain("対象サービス / Service: TAKA");
		expect(deliveries[0]?.html).toContain(">TAKA</td>");
		expect((await json()).status).toBe(200);
		expect(deliveries[1]?.text).not.toContain("対象サービス");

		for (const invalid of ["unknown", "constructor", ["taka"], null]) {
			const res = await json(invalid);
			expect(res.status).toBe(400);
			expect(await res.json()).toMatchObject({
				fieldErrors: { service: "Select a service from the list." },
			});
		}
		expect(deliveries).toHaveLength(2);

		const form = new FormData();
		for (const [key, value] of Object.entries(inquiry)) form.set(key, value);
		form.set("service", "general");
		const native = await app.request(
			`${origin}/api/contact`,
			{
				method: "POST",
				headers: { origin, accept: "text/html" },
				body: form,
			},
			env,
		);
		expect(native.status).toBe(303);
		expect(native.headers.get("location")).toBe(
			"/about?lang=en&contact=sent&service=general#contact",
		);
		expect(deliveries[2]?.text).toContain(
			"対象サービス / Service: General / other",
		);
		form.append("service", "taka");
		const duplicate = await app.request(
			`${origin}/api/contact`,
			{
				method: "POST",
				headers: { origin },
				body: form,
			},
			env,
		);
		expect(duplicate.status).toBe(400);
		expect(await duplicate.json()).toMatchObject({
			fieldErrors: { service: "Select a service from the list." },
		});
		expect(deliveries).toHaveLength(3);
	});
});
