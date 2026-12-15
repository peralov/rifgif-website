import type { Page } from "@playwright/test";

export async function controlDemoTime(page: Page) {
	await page.addInitScript(() => {
		const origin = Date.now();
		let elapsed = 0;
		Date.now = () => origin + elapsed;
		window.addEventListener("test-demo-time", (event) => {
			elapsed = (event as CustomEvent<number>).detail;
		});
	});
	return (time: number) =>
		page.evaluate((detail) => window.dispatchEvent(new CustomEvent("test-demo-time", { detail })), time);
}
