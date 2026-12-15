import { expect, test } from "@playwright/test";

test("Home offers a playable Studio preview with the controls below it", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 800 });
	await page.addInitScript(() => {
		Math.random = () => 0;
		const origin = Date.now();
		let elapsed = 0;
		Date.now = () => origin + elapsed;
		window.addEventListener("test-demo-time", (event) => {
			elapsed = (event as CustomEvent<number>).detail;
		});
	});
	await page.goto("/");
	const heading = page.getByRole("heading", { level: 1, name: "What is RifGif", exact: true });
	await expect(heading).toBeVisible();
	await expect(page.getByText("WHAT IT DOES", { exact: true })).toHaveCount(0);

	const studio = page.locator('[data-feature-demo="home-studio"]');
	const headingBox = (await heading.boundingBox())!;
	const studioBox = (await studio.boundingBox())!;
	expect(studioBox.y).toBe(headingBox.y);
	expect(studioBox.x).toBeGreaterThan(headingBox.x + headingBox.width);
	const preview = studio.locator(".home-studio__preview");
	await expect(preview).toHaveCSS("height", "360px");
	const canvas = preview.locator("canvas");
	await expect(canvas).toBeVisible();

	const tempo = studio.getByRole("form", { name: "Beat clock" });
	const deck = studio.getByRole("region", { name: "Control deck" });
	const playback = deck.getByRole("region", { name: "Playback and page advance controls" });
	const launcher = deck.getByRole("region", { name: "Page Launcher" });
	const advance = playback.getByRole("button", { name: "1/2", exact: true });
	const stopAdvance = playback.getByRole("button", { name: "Stop page auto-advance" });
	await expect(advance).toHaveAttribute("aria-pressed", "true");
	const livePad = launcher.locator(".page-launcher__button--live");
	await expect(livePad).toHaveAccessibleName(/^Launch Glitch, Page \d$/);
	const firstLivePage = (await livePad.getAttribute("data-page-id"))!;
	await expect(livePad).not.toHaveAttribute("data-page-id", firstLivePage);
	await stopAdvance.click();
	const timeline = deck.getByRole("group", { name: "Effect keyframes" });
	const trigger = timeline.getByRole("button", { name: /^Fire / }).first();
	const timelineRow = timeline.locator("[data-effect]").first();
	await expect(trigger).toHaveCSS("width", "40px");
	await expect(timelineRow).toHaveCSS("column-gap", "2px");
	await expect(timelineRow.locator("[data-effect-step]").first()).toHaveCSS("height", "30px");
	await expect(timeline.locator(".feature-demo__timeline-markers span")).toHaveText(["1", "", "5", "", "9", "", "13", ""]);
	for (const row of await timeline.locator("[data-effect]").all()) {
		const steps = await row.locator("[data-effect-step]").evaluateAll((cells) =>
			cells.map((cell) => cell.getAttribute("data-effect-step")),
		);
		expect(steps).toEqual(["1", "3", "5", "7", "9", "11", "13", "15"]);
	}
	const previewBox = (await preview.boundingBox())!;
	const tempoBox = (await tempo.boundingBox())!;
	const deckBox = (await deck.boundingBox())!;
	const playbackBox = (await playback.boundingBox())!;
	const launcherBox = (await deck.locator(".home-studio__launcher").boundingBox())!;
	const effectsBox = (await deck.locator(".feature-demo__effects").boundingBox())!;
	expect(tempoBox.y).toBeGreaterThanOrEqual(previewBox.y + previewBox.height);
	expect(deckBox.y).toBeGreaterThanOrEqual(tempoBox.y + tempoBox.height);
	expect(playbackBox.y).toBeCloseTo(launcherBox.y);
	expect(launcherBox.x).toBeGreaterThanOrEqual(playbackBox.x + playbackBox.width);
	expect(effectsBox.y).toBeCloseTo(launcherBox.y);
	expect(effectsBox.x).toBeGreaterThanOrEqual(launcherBox.x + launcherBox.width);
	expect(await timeline.evaluate((element) => element.scrollWidth)).toBe(
		await timeline.evaluate((element) => element.clientWidth),
	);
	await expect(tempo.getByRole("button")).toHaveText(["Set", "Tap"]);

	const stop = playback.getByRole("button", { name: "Stop playback" });
	await stop.click();
	await expect(stop).toHaveAttribute("aria-pressed", "true");
	const glitchPage = launcher.getByRole("button", { name: "Launch Glitch, Page 1", exact: true });
	const nextGlitchPage = launcher.getByRole("button", { name: "Launch Glitch, Page 2", exact: true });
	await expect(glitchPage).toHaveCSS("width", "30px");
	await expect(glitchPage).toHaveCSS("height", "30px");
	await glitchPage.click();
	await expect(glitchPage).toHaveClass(/page-launcher__button--live/);
	await advance.click();
	await expect(nextGlitchPage).toHaveClass(/page-launcher__button--live/);
	await expect(stop).toHaveAttribute("aria-pressed", "true");

	await glitchPage.hover();
	await page.mouse.down();
	await expect(glitchPage).toHaveClass(/page-launcher__button--held/);
	await expect(advance).toHaveAttribute("aria-pressed", "true");
	// The half-bar advance takes two beats at 90 BPM.
	await page.waitForTimeout(1_400);
	await expect(glitchPage).toHaveClass(/page-launcher__button--held/);
	await expect(launcher.locator(".page-launcher__button--live, .page-launcher__button--queued")).toHaveCount(0);
	await page.mouse.up();
	await expect(nextGlitchPage).toHaveClass(/page-launcher__button--live/);
	await stopAdvance.click();
	await playback.getByRole("button", { name: "Normal" }).click();

	await tempo.getByRole("spinbutton").fill("90");
	await tempo.getByRole("button", { name: "Set", exact: true }).click();
	await expect(tempo.getByRole("img", { name: "Beat and bar indicator at 90 BPM" })).toBeVisible();
	const presets = deck.getByRole("group", { name: "Effect presets" });
	await expect(presets.getByRole("button")).toHaveText(["FX1", "FX2", "FX3", "FX4"]);
	await presets.getByRole("button", { name: "FX2", exact: true }).click();
	// The beat starts at 666.7 ms at 90 BPM. Check both sides of the 45 ms pulse.
	await page.evaluate(() => window.dispatchEvent(new CustomEvent("test-demo-time", { detail: 707 })));
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await page.evaluate(() => window.dispatchEvent(new CustomEvent("test-demo-time", { detail: 715 })));
	await expect(canvas).toHaveCSS("filter", "none");
	const playhead = timeline.locator(".feature-demo__timeline-playhead");
	await page.evaluate(() => window.dispatchEvent(new CustomEvent("test-demo-time", { detail: 2510 })));
	await expect(playhead).toHaveCSS("grid-column-start", "10");
	await expect(playhead).toHaveCSS("justify-self", "end");
	await page.evaluate(() => window.dispatchEvent(new CustomEvent("test-demo-time", { detail: 2680 })));
	await expect(playhead).toHaveCSS("grid-column-start", "3");
	await expect(playhead).toHaveCSS("justify-self", "start");
	await page.setViewportSize({ width: 768, height: 800 });
	await expect(trigger).toHaveCSS("width", "40px");
	await expect(timelineRow).toHaveCSS("column-gap", "2px");
});

test("Home reflows the demo on phones and links to the About page", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const studio = page.locator('[data-feature-demo="home-studio"]');
	const preview = studio.getByRole("region", { name: "Mobile playback preview" });
	const video = preview.locator("video");
	const playback = preview.getByRole("group", { name: "Playback controls" });
	const launcher = studio.getByRole("region", { name: "Page Launcher" });
	await expect(launcher.getByRole("button")).toHaveCount(22);
	await expect(video).toHaveJSProperty("paused", true);
	await expect(playback.getByRole("button", { name: "Stop", exact: true })).toHaveAttribute("aria-pressed", "true");
	await launcher.getByRole("button", { name: "Launch Glitch, Page 1", exact: true }).click();
	await expect(video).toHaveAttribute("src", "/_site/media/previews/glitch-1.mp4");
	await expect(video).toHaveAttribute("poster", "/_site/media/previews/glitch-1.webp");
	await expect(studio.getByRole("form", { name: "Beat clock" })).toHaveCount(0);
	await expect(studio.getByRole("group", { name: "Effect presets" })).toHaveCount(0);
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await playback.getByRole("button", { name: "Play", exact: true }).click();
	await expect(video).toHaveJSProperty("paused", false);
	await launcher.getByRole("button", { name: "Launch Flicker, Page 4", exact: true }).click();
	await expect(video).toHaveAttribute("src", "/_site/media/previews/flicker-4.mp4");
	await expect(video).toHaveJSProperty("paused", false);
	await expect(preview.locator("canvas")).toHaveCount(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

	await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "About" }).click();
	await expect(page).toHaveURL("/about/");
	await expect(page.getByRole("heading", { level: 1, name: "About RifGif" })).toBeVisible();
	await expect(page.locator("#what-is-rifgif, #share")).toHaveCount(0);
	const collaboration = page.locator("#collaborate");
	await expect(collaboration.getByRole("heading", { level: 1, name: "Let's collaborate" })).toBeVisible();
	await expect(collaboration.getByRole("link", { name: "Send me an email" })).toHaveAttribute(
		"href",
		"mailto:fperalov@gmail.com?subject=RifGif%20collaboration",
	);
});
