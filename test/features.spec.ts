import { expect, test, type Locator, type Page } from "@playwright/test";
import { controlDemoTime } from "./demo-time";

async function openFeature(page: Page, name: string) {
	await page.goto("/features/");
	const demo = page.locator(`[data-feature-demo="${name}"]`);
	await demo.scrollIntoViewIfNeeded();
	return demo;
}

test("Features loads independently of the Studio application", async ({ page }) => {
	await page.goto("/features/");
	await expect(page.getByRole("heading", { level: 1, name: "RifGif Features" })).toBeVisible();
	expect((await page.request.get("/studio/")).status()).toBe(404);
});

test("Media Library filters folders and toggles tile previews", async ({ page }) => {
	const library = await openFeature(page, "library");
	const grid = library.locator(".feature-demo__library-grid");
	await expect(grid).toHaveCSS("grid-template-columns", /^84px(?: 84px){3,}$/);
	await expect(library.locator(".library-sidebar__section")).toHaveCSS("width", "172px");
	await expect(library.getByText("All media", { exact: true })).toHaveCount(0);
	await expect(library.getByRole("heading", { name: "Cartoons" })).toBeVisible();
	await expect(grid.getByRole("button")).toHaveCount(15);
	await expect(grid).toHaveCSS("font-family", /Manrope/);
	await grid.evaluate((element) => (element.style.maxWidth = "375px"));
	const gridDimensions = () => grid.evaluate((element) => ({
		visible: element.clientHeight,
		total: element.scrollHeight,
	}));
	await expect(grid).toHaveCSS("grid-template-columns", "84px 84px 84px 84px");
	expect(await gridDimensions()).toEqual({ visible: 268, total: 360 });
	const firstTile = grid.getByRole("button").first();
	const secondTile = grid.getByRole("button").nth(1);
	await expect(firstTile.locator("source")).toHaveAttribute("srcset", /gifs\/animations\/adventuretime\.webp$/);
	await expect(grid.locator("source")).toHaveCount(1);
	await secondTile.hover();
	await expect(secondTile.locator("source")).toHaveCount(1);
	await expect(firstTile.locator("source")).toHaveCount(0);
	const animationsFolder = library.getByRole("button", { name: "Open Cartoons" });
	await animationsFolder.hover();
	await expect(grid.locator("source")).toHaveCount(0);
	for (const [name, count] of [
		["Cartoons", 15],
		["Glitch", 7],
		["3D", 6],
		["Flicker", 7],
		["The office", 8],
	] as const) {
		await library.getByRole("button", { name: `Open ${name}`, exact: true }).click();
		await expect(grid.getByRole("button")).toHaveCount(count);
	}
	await grid.evaluate((element) => (element.style.maxWidth = "288px"));
	await expect(grid).toHaveCSS("grid-template-columns", "84px 84px 84px");
	expect(await gridDimensions()).toEqual({ visible: 268, total: 268 });
	await animationsFolder.click();
	const tile = library.getByRole("button", { name: "Preview adventure time 2" });
	await tile.hover();
	await expect(tile).toHaveAttribute("aria-pressed", "true");
	await expect(tile.locator("source")).toHaveAttribute("srcset", /gifs\/animations\/adventuretime2\.webp$/);
	await expect(tile.locator("img")).toHaveJSProperty("naturalHeight", 288);
	await expect(tile.locator("img")).toHaveCSS("object-fit", "cover");
	await tile.click();
	await animationsFolder.hover();
	await expect(tile).toHaveAttribute("aria-pressed", "true");
	await tile.click();
	await expect(tile).toHaveAttribute("aria-pressed", "false");
});

test("Layout picker reflows and updates the sample composition", async ({ page }) => {
	const layouts = await openFeature(page, "layouts");
	const choices = layouts.locator(".layout-picker__choices");
	await expect(choices.getByRole("button")).toHaveText(["Full", "Side by Side", "Vertical Slice", "4 Items"]);
	await expect(choices).toHaveCSS("grid-auto-flow", "row");
	await expect(choices).toHaveCSS("grid-template-columns", /^\S+px(?: \S+px){3}$/);
	await layouts.evaluate((element) => {
		element.style.width = "420px";
	});
	await expect(choices).toHaveCSS("grid-template-columns", /^\S+px \S+px$/);
	await expect(choices).toHaveCSS("grid-template-rows", /^\S+px \S+px$/);
	await layouts.evaluate((element) => {
		element.style.width = "480px";
	});
	await expect(choices).toHaveCSS("grid-template-columns", /^\S+px(?: \S+px){3}$/);
	await expect(choices).toHaveCSS("grid-template-rows", /^\S+px$/);
	await layouts.evaluate((element) => element.style.removeProperty("width"));
	const layoutSources = layouts.locator(".feature-demo__layout-frame source");
	for (const [name, media] of [
		["Full", ["3dfluid"]],
		["Side by Side", ["3dfluid", "3dwater"]],
		["Vertical Slice", ["3dfluid", "3dwater"]],
		["4 Items", ["3dfluid", "3dwater", "3dprism", "3dfluid"]],
	] as const) {
		await choices.getByRole("button", { name }).click();
		await expect(layoutSources).toHaveCount(media.length);
		expect(
			await layoutSources.evaluateAll((sources) => sources.map((source) => source.getAttribute("srcset"))),
		).toEqual(media.map((file) => `/_site/media/gifs/3d/${file}.webp`));
	}
});

test("Live Sets supports keyboard tabs and remembers each selected page", async ({ page }) => {
	const sets = await openFeature(page, "live-sets");
	const liveSets = page.locator(".features-page .landing-feature").first();
	await expect(liveSets.getByRole("heading", { name: "Live Sets", exact: true })).toBeVisible();
	await expect(page.getByRole("heading", { name: "Create sets", exact: true })).toHaveCount(0);
	await expect(liveSets.getByRole("region", { name: "Page Launcher" })).toHaveCount(0);
	await expect(sets.getByRole("tab")).toHaveText(["Glitch", "3D", "Cartoons", "Flicker", "The office"]);
	await sets.getByRole("tab", { name: "Glitch" }).press("ArrowRight");
	await expect(sets.getByRole("tab", { name: "3D", exact: true })).toBeFocused();
	await sets.getByRole("tab", { name: "3D", exact: true }).press("End");
	await expect(sets.getByRole("tab", { name: "The office" })).toBeFocused();
	await sets.getByRole("tab", { name: "Cartoons" }).click();
	const setPanel = sets.getByRole("tabpanel");
	await expect(setPanel.locator(".feature-demo__set-preview")).toHaveCSS("aspect-ratio", "16 / 9");
	const animatedPages = setPanel.getByRole("navigation", { name: "Cartoons Pages" });
	await expect(setPanel.locator("figcaption")).toHaveCount(0);
	await expect(animatedPages.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute(
		"aria-current",
		"step",
	);
	await expect(setPanel.locator("source").first()).toHaveAttribute("srcset", /gifs\/animations\/batman2\.webp$/);
	await expect(animatedPages.getByRole("button")).toHaveCount(4);
	const animatedPageTwo = animatedPages.getByRole("button", { name: "Page 2", exact: true });
	await animatedPageTwo.click();
	await expect(animatedPageTwo).toHaveAttribute("aria-current", "step");
	await expect(setPanel.locator("source").first()).toHaveAttribute("srcset", /turtle2-2x\.webp$/);

	await sets.getByRole("tab", { name: "Glitch" }).click();
	await setPanel.getByRole("button", { name: "Page 2", exact: true }).click();
	const pulse = setPanel.locator('[data-placement-count="16"] source');
	await expect(pulse).toHaveAttribute("srcset", /scenes\/glitch-pulse\.webp$/);

	await sets.getByRole("tab", { name: "Cartoons" }).click();
	await expect(animatedPages.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute("aria-current", "step");
});

test("Desktop Playback Control lays out the deck and launches sample pages", async ({ page }) => {
	const speed = await openFeature(page, "speed");
	const speedFooter = speed.getByRole("region", { name: "Playback Control demo" });
	await expect(speedFooter).toHaveCSS("height", "220px");
	await expect(speedFooter).toHaveCSS("display", "flex");
	await expect(speedFooter.locator(".speed-demo__playback")).toHaveCSS("width", "240px");
	await expect(speed.locator(".speed-demo__tempo + .feature-demo__speed-footer")).toHaveCount(1);
	const speedPreview = speed.getByRole("region", { name: "Playback Control preview" });
	await expect(speedPreview.locator("canvas")).toBeVisible();
	await expect(speedPreview.getByText("3D · Page 1")).toBeVisible();
	const compactLauncher = speedFooter.getByRole("region", { name: "Page Launcher" });
	const setLabels = compactLauncher.locator(".page-launcher__set-name");
	await expect(setLabels).toHaveText(["Glitch", "3D", "Cartoons", "Flicker", "The office"]);
	await expect(setLabels.first()).toHaveCSS("width", "64px");
	await expect(compactLauncher.locator(".page-launcher__column-number")).toHaveCount(5);
	await compactLauncher.getByRole("button", { name: "Launch Cartoons, Page 1", exact: true }).click();
	await expect(speedPreview.getByText("Cartoons · Page 1")).toBeVisible();
	const tempo = speed.getByRole("form", { name: "Beat clock" });
	const tempoBounds = (await tempo.boundingBox())!;
	const footerBounds = (await speedFooter.boundingBox())!;
	expect(tempoBounds.x + tempoBounds.width / 2).toBeCloseTo(footerBounds.x + footerBounds.width / 2, 0);
	const monitorBounds = (await speedPreview.boundingBox())!;
	expect(monitorBounds.x + monitorBounds.width).toBeCloseTo(footerBounds.x + footerBounds.width - 1, 0);
});

test("Desktop Playback Control sets and taps the tempo", async ({ page }) => {
	const speed = await openFeature(page, "speed");
	const tempo = speed.getByRole("form", { name: "Beat clock" });
	const setTempo = tempo.getByRole("button", { name: "Set", exact: true });
	const tapTempo = tempo.getByRole("button", { name: "Tap tempo" });
	for (const button of [setTempo, tapTempo]) {
		await button.hover();
		await expect(button).toHaveCSS("color", "rgb(242, 244, 242)");
		await expect(button).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
	}
	await tapTempo.click();
	await expect(tapTempo).toHaveCSS("background-color", "rgb(27, 59, 45)");
	await expect(tempo).toContainText("2 more taps needed.");
	await tempo.getByRole("spinbutton").fill("90");
	await setTempo.click();
	await expect(tempo).toContainText("Set tempo to 90 BPM.");
	await expect(tempo.getByRole("img", { name: "Beat and bar indicator at 90 BPM" })).toBeVisible();
});

test("Desktop Playback Control changes speed and advances pages", async ({ page }) => {
	const speed = await openFeature(page, "speed");
	const speedPreview = speed.getByRole("region", { name: "Playback Control preview" });
	const compactLauncher = speed.getByRole("region", { name: "Page Launcher" });
	await compactLauncher.getByRole("button", { name: "Launch Cartoons, Page 1", exact: true }).click();
	const playback = speed.getByRole("group", { name: "Playback controls" });
	await expect(playback.getByRole("button", { name: "Normal" })).toHaveAttribute("aria-pressed", "true");
	await playback.getByRole("button", { name: "Half" }).click();
	await expect(playback.getByRole("button", { name: "Half" })).toHaveAttribute("aria-pressed", "true");
	await playback.getByRole("button", { name: "Stop playback" }).click();
	await expect(playback.getByRole("button", { name: "Stop playback" })).toHaveAttribute("aria-pressed", "true");
	await playback.getByRole("button", { name: "Double" }).click();
	await expect(playback.getByRole("button", { name: "Double" })).toHaveAttribute("aria-pressed", "true");

	const pageAdvance = speed.getByRole("group", { name: "Page advance timing" });
	await expect(pageAdvance.getByRole("button")).toHaveText(["Stop", "1/8", "1/4", "1/2"]);
	await pageAdvance.getByRole("button", { name: "1/4", exact: true }).click();
	await expect(speedPreview.getByText("Cartoons · Page 2")).toBeVisible();
	await expect(compactLauncher.getByRole("button", { name: "Launch Cartoons, Page 2", exact: true })).toHaveClass(
		/page-launcher__button--live/,
	);
	await pageAdvance.getByRole("button", { name: "Stop page auto-advance" }).click();
	await expect(pageAdvance.getByRole("button", { name: "Stop page auto-advance" })).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(compactLauncher.getByRole("button", { name: "Launch Cartoons, Page 2", exact: true })).toHaveClass(/page-launcher__button--live/);
});

test("Desktop Beat Sync reflows and resets the selected duration", async ({ page }) => {
	const beatSync = await openFeature(page, "beat-sync");
	const syncLayout = beatSync.locator(".feature-demo__beat-sync");
	await beatSync.evaluate((element) => {
		element.style.width = "720px";
	});
	await expect(page.getByRole("heading", { name: "Beat Sync", exact: true }).first()).toBeVisible();
	await expect(syncLayout).toHaveCSS("grid-template-columns", /^\S+px 260px$/);
	const media = syncLayout.locator(".feature-demo__sync-media");
	const controls = syncLayout.locator(".feature-demo__sync-controls");
	const widerPreview = (await media.boundingBox())!;
	await expect(controls).toHaveCSS("width", "260px");
	expect(widerPreview.width / widerPreview.height).toBeCloseTo(4 / 3, 2);
	await beatSync.evaluate((element) => {
		element.style.width = "680px";
	});
	await expect.poll(async () => (await media.boundingBox())?.width).toBeCloseTo(widerPreview.width - 40, 0);
	await expect(controls).toHaveCSS("width", "260px");
	await beatSync.evaluate((element) => {
		element.style.width = "360px";
	});
	await expect(syncLayout).toHaveCSS("grid-template-columns", /^\S+px$/);
	const stackedPreview = (await media.boundingBox())!;
	const stackedControl = (await controls.boundingBox())!;
	expect(stackedControl.width).toBeCloseTo(stackedPreview.width, 0);
	expect(stackedControl.y).toBeGreaterThanOrEqual(stackedPreview.y + stackedPreview.height);
	await beatSync.evaluate((element) => element.style.removeProperty("width"));
	await beatSync.getByRole("button", { name: "1/2", exact: true }).click();
	await expect(beatSync.locator(".panel__header-value")).toHaveText("1/2");
	await expect(beatSync.locator("canvas")).toBeVisible();
	await beatSync.getByRole("button", { name: "Reset beat sync to Auto" }).click();
	await expect(beatSync.locator(".panel__header-value")).toHaveText("Auto");
});

test("Tempo estimation toggles frequency bands and pauses the sample", async ({ page }) => {
	const audio = await openFeature(page, "audio");
	expect((await audio.locator(".audio-band-chart__fill").first().boundingBox())?.height).toBeGreaterThan(0);
	await audio.getByRole("button", { name: /^Sub,/ }).click();
	await expect(audio).toContainText("3 bands");
	await expect(audio.locator(".feature-demo__estimate")).toHaveText("90 BPM");
	await audio.getByRole("button", { name: "Pause sample" }).click();
	await expect(audio.getByRole("button", { name: "Play sample" })).toBeVisible();
});

test.describe("Live Sets media", () => {
	const sets = [
		{ folder: "glitch", label: "Glitch", placements: [1, 16, 1, 48, 117] },
		{ folder: "3d", label: "3D", placements: [1, 7, 9, 49, 165] },
		{ folder: "animations", label: "Cartoons", placements: [2, 3, 25, 4] },
		{ folder: "flicker", label: "Flicker", placements: [9, 56, 315, 288] },
		{ folder: "tv", label: "The office", placements: [25, 1, 9, 36] },
	];

	for (const { folder, label, placements } of sets) {
		test(`${label} loads a clip and poster for every page`, async ({ page }) => {
			const demo = await openFeature(page, "live-sets");
			await expect(demo.locator(".feature-demo__set-preview source")).toHaveCount(1);
			await demo.getByRole("tab", { name: label, exact: true }).click();
			const panel = demo.getByRole("tabpanel");
			const preview = panel.locator(".feature-demo__set-preview");
			const pages = panel.getByRole("navigation");
			await expect(pages.getByRole("button")).toHaveCount(placements.length);

			for (const [index, expectedCount] of placements.entries()) {
				await test.step(`Page ${index + 1}`, async () => {
					const button = pages.getByRole("button", { name: `Page ${index + 1}`, exact: true });
					await button.click();
					await expect(button).toHaveAttribute("aria-current", "step");
					const sources = await preview.locator("source").evaluateAll((nodes) =>
						nodes.map((source) => source.getAttribute("srcset")),
					);
					expect(sources.length).toBeGreaterThan(0);
					const count = Number(await preview.locator("[data-placement-count]").getAttribute("data-placement-count"));
					expect(count).toBe(expectedCount);
					if (sources.length === 1 && count > 1) {
						expect(sources[0]).toMatch(/^\/_site\/media\/scenes\/.*\.webp$/);
					} else {
						expect(sources).toHaveLength(count);
						expect(sources.every((src) => src?.startsWith(`/_site/media/gifs/${folder}/`))).toBe(true);
					}
					await expect(preview.locator("img")).toHaveCount(sources.length);
					await preview.locator("img").evaluateAll((images: HTMLImageElement[]) =>
						Promise.all(images.map(async (image) => {
							await image.decode();
							const poster = new Image();
							poster.src = image.src;
							await poster.decode();
						})),
					);
					if (folder === "flicker" && sources.length > 1) {
						const unique = new Set(sources).size;
						expect(unique).toBeGreaterThan(1);
						expect(unique).toBeLessThan(sources.length);
					}
				});
			}
		});
	}
});

async function readRenderedFrame(canvas: Locator): Promise<string | null> {
	return canvas.evaluate((element: HTMLCanvasElement) => {
		const sample = document.createElement("canvas");
		sample.width = 32;
		sample.height = 32;
		const context = sample.getContext("2d")!;
		context.drawImage(element, 0, 0, sample.width, sample.height);
		const { data } = context.getImageData(0, 0, sample.width, sample.height);
		return data.some((value, index) => index % 4 === 3 && value > 0) ? sample.toDataURL() : null;
	});
}

test("Desktop Beat Sync changes the duration of the full Marsupilami loop", async ({ page }) => {
	const setTime = await controlDemoTime(page);
	const clip = page.waitForResponse((response) => response.url().endsWith("/samples/marsupilami-full.webp"));
	await page.goto("/features/");
	const sync = page.locator('[data-feature-demo="beat-sync"]');
	await sync.scrollIntoViewIfNeeded();
	await expect(sync.locator(".panel__header-value")).toHaveText("2");
	const canvas = sync.locator("canvas");
	await expect(canvas).toBeVisible();
	expect((await clip).ok()).toBe(true);
	await expect
		.poll(async () => {
			const bounds = await canvas.boundingBox();
			return bounds ? bounds.width / bounds.height : 0;
		})
		.toBeCloseTo(4 / 3, 2);
	const select = (name: string) => sync.getByRole("button", { name, exact: true }).click();
	await select("1/2");
	await expect.poll(() => readRenderedFrame(canvas)).not.toBeNull();
	const firstFrame = await readRenderedFrame(canvas);
	await setTime(170);
	await expect
		.poll(async () => {
			const frame = await readRenderedFrame(canvas);
			return frame !== null && frame !== firstFrame;
		})
		.toBe(true);
	const shortLoopFrame = await readRenderedFrame(canvas);
	// Half a bar is two beats, or about 1,333 ms at 90 BPM.
	await setTime(1_334);
	await expect.poll(() => readRenderedFrame(canvas)).toBe(firstFrame);
	await setTime(1_504);
	await expect.poll(() => readRenderedFrame(canvas)).toBe(shortLoopFrame);

	await select("4");
	await setTime(170);
	await expect.poll(() => readRenderedFrame(canvas)).toBe(firstFrame);
});

test("Effects switches between the four pre-rendered presets", async ({ page }) => {
	const effects = await openFeature(page, "effects");
	const video = effects.locator("video");
	const presets = effects.getByRole("group", { name: "Effect presets" });
	await expect(presets.getByRole("button")).toHaveText(["FX1", "FX2", "FX3", "FX4"]);
	for (const [id, activeSteps] of [[1, 2], [2, 8], [3, 6], [4, 17]]) {
		await test.step(`Select FX${id}`, async () => {
			const button = presets.getByRole("button", { name: `FX${id}` });
			await button.click();
			await expect(button).toHaveAttribute("aria-pressed", "true");
			await expect(video).toHaveAttribute("src", `/_site/media/previews/fx${id}.mp4`);
			await expect(video).toHaveJSProperty("paused", false);
			await expect(effects.locator(".feature-demo__timeline-cell--saved")).toHaveCount(activeSteps);
		});
	}
});

test("Effects keeps the timeline read-only", async ({ page }) => {
	const effects = await openFeature(page, "effects");
	await expect(effects.getByRole("group", { name: "Effect presets" })).toBeVisible();
	await expect(effects.locator(".feature-demo__timeline button, canvas")).toHaveCount(0);
});

test("Effects pauses the clip when reduced motion is enabled", async ({ page }) => {
	const effects = await openFeature(page, "effects");
	const video = effects.locator("video");
	await expect(video).toHaveJSProperty("paused", false);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(video).toHaveJSProperty("paused", true);
});

test("Features places project sharing after the YouTube Extension", async ({ page }) => {
	await page.goto("/features/");
	const projectExport = page.locator('[aria-labelledby="feature-youtube-extension"] + #share');
	await expect(projectExport.getByRole("heading", { name: "Save a .rifgif" })).toBeVisible();
});

test("Export GIF opens settings from the Set button and Page context menu", async ({ page }) => {
	const demo = await openFeature(page, "export");
	await expect(page.getByRole("heading", { name: "Export GIF" })).toBeVisible();

	await demo.getByRole("button", { name: "Export Set" }).click();
	await expect(demo.getByRole("heading", { name: "Export Settings" })).toBeVisible();
	await demo.getByRole("button", { name: "Open sample Page context menu" }).click({ button: "right" });
	await demo.getByRole("button", { name: "Export Page" }).click();
	await expect(demo.getByRole("heading", { name: "Export Settings" })).toBeVisible();
});

test("Export GIF keeps settings when a render is cancelled and retried", async ({ page }) => {
	const demo = await openFeature(page, "export");
	await demo.getByRole("button", { name: "Open sample Page context menu" }).click({ button: "right" });
	await demo.getByRole("button", { name: "Export Page" }).click();
	await demo.getByRole("combobox", { name: "Resolution" }).selectOption("480");
	await demo.getByRole("combobox", { name: "Frame rate" }).selectOption("30");
	await demo.getByRole("combobox", { name: "Playback speed" }).selectOption("half");

	await demo.getByRole("button", { name: "Simulate export" }).click();
	const progress = demo.getByRole("progressbar", { name: "Animation export" });
	await expect(progress).toHaveAttribute("aria-valuetext", /of 60 frames rendered/);
	await demo.getByRole("button", { name: "Cancel" }).click();
	await expect(demo.getByText("Export cancelled", { exact: true })).toBeVisible();
	await demo.getByRole("button", { name: "Dismiss" }).click();
	await expect(demo.getByRole("combobox", { name: "Resolution" })).toHaveValue("480");
	await demo.getByRole("button", { name: "Simulate export" }).click();
	await expect(progress).toBeVisible();
	await expect(demo.getByText("Render preview complete")).toBeVisible();
	await expect(progress).toHaveCount(0);
});

test("Fine tune the frames changes the rendered loop from the Item Inspector", async ({ page }) => {
	await controlDemoTime(page);
	await page.goto("/features/");
	const demo = page.locator('[data-feature-demo="frames"]');
	await demo.scrollIntoViewIfNeeded();

	const editor = demo.locator(".feature-demo__frame-editor");
	const inspector = demo.getByRole("region", { name: "Item Inspector" });
	const canvas = demo.locator(".feature-demo__frame-preview canvas");
	await expect(editor).toHaveCSS("grid-template-columns", /^\S+px \S+px$/);
	await expect(inspector.locator(".inspector-panel__summary")).toContainText("480 × 288 · WebP");
	await expect(canvas).toBeVisible();
	await expect.poll(() => readRenderedFrame(canvas)).not.toBeNull();
	const firstFrame = await readRenderedFrame(canvas);

	const frames = inspector.getByRole("group", { name: "Included GIF frames" });
	await expect(frames.getByRole("button")).toHaveCount(16);
	const first = frames.getByRole("button", { name: "Frames 1–1", exact: true });
	await first.press("Space");
	await expect(first).toHaveAttribute("aria-pressed", "false");
	await expect(inspector.locator(".panel__header-value")).toHaveText("15 / 16");
	await expect
		.poll(async () => {
			const frame = await readRenderedFrame(canvas);
			return frame !== null && frame !== firstFrame;
		})
		.toBe(true);

	await first.press("Space");
	await expect(first).toHaveAttribute("aria-pressed", "true");
	await expect(inspector.locator(".panel__header-value")).toHaveText("16 / 16");
	await expect.poll(() => readRenderedFrame(canvas)).toBe(firstFrame);
});

test("Custom Layouts shows thirteen editable placements with no controls below the grid", async ({ page }) => {
	await page.goto("/features/");
	const demo = page.locator('[data-feature-demo="custom-layouts"]');
	await demo.scrollIntoViewIfNeeded();
	await expect(page.getByRole("heading", { name: "Custom Layouts" })).toBeVisible();

	const grid = demo.getByRole("group", { name: "Custom layout grid" });
	const placements = grid.getByRole("button", { name: /^Placement / });
	await expect(grid.locator(".layout-editor-canvas__cell")).toHaveCount(49);
	await expect(placements).toHaveCount(13);
	await expect(demo.getByRole("button")).toHaveCount(13);
	await expect(demo.locator("p")).toHaveCount(0);
	const primary = grid.locator(".layout-editor-canvas__placement--primary");
	await expect(primary).toHaveAttribute("aria-label", "Placement 1, 3 by 4, 12 cells");
	await expect(primary).toHaveAttribute("aria-pressed", "true");
	const canvas = (await grid.boundingBox())!;
	const handle = (await primary.locator(".layout-editor-canvas__resize-handle--south-east").boundingBox())!;
	await page.mouse.move(handle.x + 2, handle.y + 2);
	await page.mouse.down();
	await page.mouse.move(handle.x + canvas.width / 7, handle.y + 2, { steps: 5 });
	await page.mouse.up();
	await expect(primary).toHaveAttribute("aria-label", "Placement 1, 4 by 4, 16 cells");
});
