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
	const heading = page.getByRole("heading", { level: 1, name: "RifGif", exact: true });
	await expect(heading).toBeVisible();
	await expect(page.getByText("WHAT IT DOES", { exact: true })).toHaveCount(0);

	const studio = page.locator('[data-feature-demo="home-studio"]');
	const headingBox = (await heading.boundingBox())!;
	const studioBox = (await studio.boundingBox())!;
	expect(studioBox.y).toBe(headingBox.y);
	expect(studioBox.x).toBeGreaterThan(headingBox.x + headingBox.width);
	const preview = studio.locator(".home-studio__preview");
	await expect(preview).toHaveCSS("height", "480px");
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
	// Hold through a full advance interval at 120 BPM.
	await page.waitForTimeout(1_100);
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
	await page.addInitScript(() => {
		Math.random = () => 0.99;
	});
	const backgroundImages = new Set<string>();
	page.on("request", (request) => {
		if (request.resourceType() === "fetch") backgroundImages.add(new URL(request.url()).pathname);
	});
	await page.goto("/");
	const studio = page.locator('[data-feature-demo="home-studio"]');
	const preview = studio.locator(".home-studio__preview");
	const playback = studio.getByRole("region", { name: "Playback and page advance controls" });
	const launcher = studio.getByRole("region", { name: "Page Launcher" });
	await expect(launcher).toBeVisible();
	await expect(launcher.locator(".page-launcher__column-header")).toBeVisible();
	await expect(launcher.locator(".page-launcher__column-number")).toHaveText(["1", "", "", "", "5"]);
	const pads = launcher.getByRole("button");
	await expect(pads).toHaveCount(22);
	await expect(pads.first()).toHaveCSS("width", "32px");
	await expect(pads.first()).toHaveCSS("height", "32px");
	expect(await pads.first().evaluate((pad) => getComputedStyle(pad, "::before").content)).toBe("none");
	const image = preview.locator("img");
	const mediaUrl = (path: string) => new URL(`/_site/media/${path}`, page.url()).href;
	await expect(image).toHaveJSProperty("currentSrc", mediaUrl("scenes/oscilloscope-poster.webp"));
	await expect(launcher.getByRole("button", { name: "Launch Flicker, Page 4", exact: true })).toHaveClass(
		/page-launcher__button--live/,
	);
	await expect.poll(() => backgroundImages.has("/_site/media/scenes/glitch-pulse-poster.webp")).toBe(true);
	await expect(playback).toHaveCount(0);
	await expect(studio.getByRole("form", { name: "Beat clock" })).toHaveCount(0);
	await expect(studio.getByRole("group", { name: "Effect presets" })).toHaveCount(0);
	await launcher.getByRole("button", { name: "Launch Glitch, Page 1", exact: true }).click();
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect(image).toHaveJSProperty("currentSrc", mediaUrl("gifs/glitch/glitchytransition.webp"));
	await launcher.getByRole("button", { name: "Launch Animated, Page 1", exact: true }).click();
	await expect(preview.locator("img").first()).toHaveJSProperty(
		"currentSrc",
		mediaUrl("gifs/animations/batman2.webp"),
	);
	await launcher.getByRole("button", { name: "Launch Flicker, Page 4", exact: true }).click();
	await expect(preview.locator('[data-placement-count="288"] img')).toHaveCount(1);
	await expect(image).toHaveJSProperty("currentSrc", mediaUrl("scenes/oscilloscope.webp"));
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(image).toHaveJSProperty("currentSrc", mediaUrl("scenes/oscilloscope-poster.webp"));
	await expect(preview.locator("canvas")).toHaveCount(0);
	expect((await preview.boundingBox())!.height).toBeLessThan(480);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

	await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "About" }).click();
	await expect(page).toHaveURL("/about/");
	await expect(page.getByRole("heading", { level: 1, name: "What is RifGif?" })).toBeVisible();
	for (const label of ["WHY I MADE IT", "EXPORT AND SHARE", "THE ROADMAP"]) {
		await expect(page.getByText(label, { exact: true })).toHaveCount(0);
	}
	for (const id of ["about", "share", "roadmap"]) {
		await expect(page.locator(`#${id}`).getByRole("heading", { level: 2 })).toBeVisible();
	}
});
