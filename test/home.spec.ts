import { expect, test } from "@playwright/test";

test("Home offers a playable Studio preview with the controls below it", async ({ page }) => {
	await page.addInitScript(() => {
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
	const timeline = deck.getByRole("group", { name: "Effect keyframes" });
	const trigger = timeline.getByRole("button", { name: /^Fire / }).first();
	await expect(trigger).toHaveCSS("width", "40px");
	const previewBox = (await preview.boundingBox())!;
	const tempoBox = (await tempo.boundingBox())!;
	const deckBox = (await deck.boundingBox())!;
	const playbackBox = (await playback.boundingBox())!;
	const launcherBox = (await deck.locator(".home-studio__launcher").boundingBox())!;
	const timelineBox = (await timeline.boundingBox())!;
	expect(tempoBox.y).toBeGreaterThanOrEqual(previewBox.y + previewBox.height);
	expect(deckBox.y).toBeGreaterThanOrEqual(tempoBox.y + tempoBox.height);
	expect(playbackBox.y).toBeCloseTo(launcherBox.y);
	expect(launcherBox.x).toBeGreaterThanOrEqual(playbackBox.x + playbackBox.width);
	expect(timelineBox.y).toBeGreaterThanOrEqual(
		Math.max(playbackBox.y + playbackBox.height, launcherBox.y + launcherBox.height),
	);
	await expect(tempo.getByRole("button")).toHaveText(["Set", "Tap"]);

	const stop = playback.getByRole("button", { name: "Stop playback" });
	await stop.click();
	await expect(stop).toHaveAttribute("aria-pressed", "true");
	await playback.getByRole("button", { name: "Normal" }).click();
	const glitchPage = launcher.getByRole("button", { name: "Launch Glitch, Page 1", exact: true });
	await glitchPage.click();
	await expect(glitchPage).toHaveClass(/page-launcher__button--live/);
	await playback.getByRole("button", { name: "1/2", exact: true }).click();
	await expect(launcher.getByRole("button", { name: "Launch Glitch, Page 2", exact: true })).toHaveClass(
		/page-launcher__button--live/,
	);
	await playback.getByRole("button", { name: "Stop page auto-advance" }).click();

	await tempo.getByRole("spinbutton").fill("90");
	await tempo.getByRole("button", { name: "Set", exact: true }).click();
	await expect(tempo.getByRole("img", { name: "Beat and bar indicator at 90 BPM" })).toBeVisible();
	await deck.getByRole("group", { name: "Effect presets" }).getByRole("button", { name: "2", exact: true }).click();
	// Sample 13 ms into the beat so the 30 ms flash is still active.
	await page.evaluate(() => window.dispatchEvent(new CustomEvent("test-demo-time", { detail: 680 })));
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await page.setViewportSize({ width: 768, height: 800 });
	await expect(trigger).toHaveCSS("width", "40px");
});

test("Home reflows the demo on phones and links to the About page", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const studio = page.locator('[data-feature-demo="home-studio"]');
	const preview = studio.locator(".home-studio__preview");
	const playback = studio.getByRole("region", { name: "Playback and page advance controls" });
	const launcher = studio.getByRole("region", { name: "Page Launcher" });
	await expect(launcher).toBeVisible();
	await expect(launcher.getByRole("button")).toHaveCount(22);
	const image = preview.locator("img");
	const mediaUrl = (path: string) => new URL(`/_site/media/${path}`, page.url()).href;
	await expect(image).toHaveJSProperty("currentSrc", mediaUrl("gif-posters/glitch/glitchytransition.webp.webp"));
	await expect(playback).toHaveCount(0);
	await expect(studio.getByRole("form", { name: "Beat clock" })).toHaveCount(0);
	await expect(studio.getByRole("group", { name: "Effect presets" })).toHaveCount(0);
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
