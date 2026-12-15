import { expect, test, type Locator, type Page } from "@playwright/test";

const rendererAsset = /\/(?:ViewerPreview-|effects-renderer-|pixi-gif-scene-|image-decoder\.worker-)/;

test("standard demos update their own controls with the application unavailable", async ({ page }) => {
	await page.goto("/features/");
	expect((await page.request.get("/studio/")).status()).toBe(404);

	const section = async (name: string) => {
		const demo = page.locator(`[data-feature-demo="${name}"]`);
		await demo.scrollIntoViewIfNeeded();
		return demo;
	};
	const library = await section("library");
	const grid = library.locator(".feature-demo__library-grid");
	await expect(grid).toHaveCSS("grid-template-columns", /^84px(?: 84px){3,}$/);
	await expect(library.locator(".library-sidebar__section")).toHaveCSS("width", "172px");
	await expect(library.getByText("All media", { exact: true })).toHaveCount(0);
	await expect(library.getByRole("heading", { name: "Animations" })).toBeVisible();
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
	const animationsFolder = library.getByRole("button", { name: "Open Animations" });
	await animationsFolder.hover();
	await expect(grid.locator("source")).toHaveCount(0);
	for (const [name, count] of [
		["Animations", 15],
		["Glitch", 7],
		["3D", 6],
		["Flicker", 7],
		["TV", 8],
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

	const layouts = await section("layouts");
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

	const sets = await section("live-sets");
	const liveSets = page.locator(".features-page .landing-feature").first();
	await expect(liveSets.getByRole("heading", { name: "Live Sets", exact: true })).toBeVisible();
	await expect(page.getByRole("heading", { name: "Create sets", exact: true })).toHaveCount(0);
	const launchPads = liveSets.locator(".landing-feature__copy > p + #live-sets-launch-pads");
	await expect(launchPads.locator(".page-launcher__column-number")).toHaveCount(5);
	await expect(sets.getByRole("tab")).toHaveText(["Glitch", "3D", "Animated", "Flicker", "TV"]);
	await sets.getByRole("tab", { name: "Glitch" }).press("ArrowRight");
	await expect(sets.getByRole("tab", { name: "3D", exact: true })).toBeFocused();
	await sets.getByRole("tab", { name: "3D", exact: true }).press("End");
	await expect(sets.getByRole("tab", { name: "TV" })).toBeFocused();
	await sets.getByRole("tab", { name: "Animated" }).click();
	const setPanel = sets.getByRole("tabpanel");
	await expect(setPanel.locator(".feature-demo__set-preview")).toHaveCSS("aspect-ratio", "4 / 3");
	const animatedPages = setPanel.getByRole("navigation", { name: "Animated Pages" });
	await expect(launchPads.getByRole("button")).toHaveCount(22);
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

	await expect(launchPads.getByRole("button", { name: "Launch Glitch, Page 2", exact: true })).toHaveClass(
		/page-launcher__button--live/,
	);
	const launchAnimated = launchPads.getByRole("button", { name: "Launch Animated, Page 1", exact: true });
	await launchAnimated.click();
	await expect(launchAnimated).toHaveClass(/page-launcher__button--live/);
	await expect(sets.getByRole("tab", { name: "Animated" })).toHaveAttribute("aria-selected", "true");
	await expect(animatedPages.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute("aria-current", "step");
	await expect(setPanel.locator("source").first()).toHaveAttribute("srcset", /batman2\.webp$/);
	const padBounds = (await launchPads.locator(".live-sets__launcher").boundingBox())!;
	const previewBounds = (await setPanel.locator(".feature-demo__set-preview").boundingBox())!;
	expect(padBounds.x + padBounds.width).toBeLessThanOrEqual(previewBounds.x);
	const speed = await section("speed");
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
	await expect(setLabels).toHaveText(["Glitch", "3D", "Animated", "Flicker", "TV"]);
	await expect(setLabels.first()).toHaveCSS("width", "64px");
	await expect(compactLauncher.locator(".page-launcher__column-number")).toHaveCount(5);
	await compactLauncher.getByRole("button", { name: "Launch Animated, Page 1", exact: true }).click();
	await expect(speedPreview.getByText("Animated · Page 1")).toBeVisible();
	const tempo = speed.getByRole("form", { name: "Beat clock" });
	const tempoBounds = (await tempo.boundingBox())!;
	const footerBounds = (await speedFooter.boundingBox())!;
	expect(tempoBounds.x + tempoBounds.width / 2).toBeCloseTo(footerBounds.x + footerBounds.width / 2, 0);
	const monitorBounds = (await speedPreview.boundingBox())!;
	expect(monitorBounds.x + monitorBounds.width).toBeCloseTo(footerBounds.x + footerBounds.width - 1, 0);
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
	await expect(speedPreview.getByText("Animated · Page 2")).toBeVisible();
	await expect(compactLauncher.getByRole("button", { name: "Launch Animated, Page 2", exact: true })).toHaveClass(
		/page-launcher__button--live/,
	);
	await pageAdvance.getByRole("button", { name: "Stop page auto-advance" }).click();
	await expect(pageAdvance.getByRole("button", { name: "Stop page auto-advance" })).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(launchAnimated).toHaveClass(/page-launcher__button--live/);

	const beatSync = await section("beat-sync");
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

	const audio = await section("audio");
	expect((await audio.locator(".audio-band-chart__fill").first().boundingBox())?.height).toBeGreaterThan(0);
	await audio.getByRole("button", { name: /^Sub,/ }).click();
	await expect(audio).toContainText("3 bands");
	await expect(audio.locator(".feature-demo__estimate")).toHaveText("120 BPM");
	await audio.getByRole("button", { name: "Pause sample" }).click();
	await expect(audio.getByRole("button", { name: "Play sample" })).toBeVisible();
});

test("Live Sets load matching clips and posters for every page", async ({ page }) => {
	await page.goto("/features/");
	const demo = page.locator('[data-feature-demo="live-sets"]');
	const editor = demo.locator(".feature-demo__set-editor");
	const preview = editor.locator(".feature-demo__set-preview");
	await demo.scrollIntoViewIfNeeded();
	await expect(preview.locator("source")).toHaveCount(1);
	for (const [folder, expected] of Object.entries({
		glitch: [1, 16, 1, 48, 117],
		"3d": [1, 7, 9, 49, 165],
		animations: [2, 3, 25, 4],
		flicker: [9, 56, 315, 288],
		tv: [25, 1, 9, 36],
	})) {
		await editor.locator(`#site-set-tab-${folder}`).click();
		const pages = editor.getByRole("navigation").getByRole("button");
		await expect(pages).toHaveCount(expected.length);
		const counts = [];
		for (const button of await pages.all()) {
			await button.click();
			await expect(button).toHaveAttribute("aria-current", "step");
			const sources = await preview.locator("source").evaluateAll((nodes) =>
				nodes.map((source) => source.getAttribute("srcset")),
			);
			expect(sources.length).toBeGreaterThan(0);
			const count = Number(await preview.locator("[data-placement-count]").getAttribute("data-placement-count"));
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
			counts.push(count);
			if (folder === "flicker" && sources.length > 1) {
				const unique = new Set(sources).size;
				expect(unique).toBeGreaterThan(1);
				expect(unique).toBeLessThan(sources.length);
			}
		}
		expect(counts).toEqual(expected);
	}
});

test("mobile Features previews play native images and keep the launch pads interactive", async ({ browser, baseURL }) => {
	const context = await browser.newContext({
		baseURL,
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 },
	});
	try {
		const page = await context.newPage();
		const requests: string[] = [];
		context.on("request", (request) => requests.push(new URL(request.url()).pathname));
		await page.goto("/features/");
		const mediaUrl = (path: string) => new URL(`/_site/media/${path}`, page.url()).href;
		const live = page.locator('[data-feature-demo="live-sets"]');
		await live.scrollIntoViewIfNeeded();
		await expect(live.locator(".feature-demo__set-preview img")).toHaveJSProperty(
			"currentSrc",
			mediaUrl("gifs/glitch/glitchytransition.webp"),
		);
		const positions = await live.evaluate((element) => ({
			copyBottom: element.previousElementSibling!.getBoundingClientRect().bottom,
			viewerTop: element.getBoundingClientRect().top,
		}));
		expect(positions.viewerTop).toBeGreaterThanOrEqual(positions.copyBottom);
		const mobilePreview = (await live.locator(".feature-demo__set-preview").boundingBox())!;
		const launchPads = page.locator("#live-sets-launch-pads");
		await expect(launchPads.getByRole("region", { name: "Page Launcher" })).toBeVisible();
		await expect(launchPads.locator(".page-launcher__column-header")).toBeVisible();
		const mobilePads = (await launchPads.boundingBox())!;
		expect(mobilePreview.height).toBeCloseTo(mobilePreview.width * 0.75, 0);
		expect(mobilePreview.y).toBeGreaterThanOrEqual(mobilePads.y + mobilePads.height);
		const pagePad = launchPads.getByRole("button", { name: "Launch 3D, Page 2", exact: true });
		await pagePad.tap();
		await expect(pagePad).toHaveClass(/page-launcher__button--live/);
		await expect(live.getByRole("tab", { name: "3D", exact: true })).toHaveAttribute("aria-selected", "true");
		const pages = live.getByRole("navigation", { name: "3D Pages" });
		await expect(pages.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute("aria-current", "step");
		await expect(pages.getByRole("button")).toHaveCount(5);
		await expect(live.locator('[data-placement-count="7"] img')).toHaveJSProperty(
			"currentSrc",
			mediaUrl("scenes/porcelain-fault.webp"),
		);
		const glitchGrid = launchPads.getByRole("button", { name: "Launch Glitch, Page 2", exact: true });
		await glitchGrid.tap();
		await expect(glitchGrid).toHaveClass(/page-launcher__button--live/);
		const pulse = live.locator('[data-placement-count="16"] img');
		await expect(pulse).toHaveJSProperty("currentSrc", mediaUrl("scenes/glitch-pulse.webp"));
		const speed = page.locator('[data-feature-demo="speed"]');
		await speed.scrollIntoViewIfNeeded();
		const footer = speed.getByRole("region", { name: "Playback Control demo" });
		const speedLauncher = footer.getByRole("region", { name: "Page Launcher" });
		await expect(speedLauncher.locator(".page-launcher__column-header")).toBeVisible();
		await speedLauncher.getByRole("button", { name: "Launch Animated, Page 1", exact: true }).tap();
		await expect(speed.locator(".speed-demo__image img").first()).toHaveJSProperty(
			"currentSrc",
			mediaUrl("gifs/animations/batman2.webp"),
		);
		expect(await footer.evaluate((element) => element.scrollWidth === element.clientWidth)).toBe(true);
		await expect(speed.getByRole("form", { name: "Beat clock" })).toHaveCount(0);
		await expect(speed.getByRole("group", { name: "Playback controls" })).toHaveCount(0);

		const beatSync = page.locator('[data-feature-demo="beat-sync"]');
		await beatSync.scrollIntoViewIfNeeded();
		const beatSyncImage = beatSync.locator(".feature-demo__sync-media img");
		const beatOptions = beatSync.getByRole("group", { name: "Beats per GIF loop" });
		await expect(beatOptions.getByRole("button")).toHaveText(["1/4", "1/2", "1"]);
		await expect(beatOptions.getByRole("button", { name: "1/2", exact: true })).toHaveAttribute("aria-pressed", "true");
		await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl("samples/marsupilami-normal.webp"));
		await expect(beatSyncImage).toHaveJSProperty("naturalWidth", 320);
		expect(requests).not.toContain("/_site/media/samples/marsupilami-half.webp");
		expect(requests).not.toContain("/_site/media/samples/marsupilami-double.webp");
		for (const [label, variant] of [["1/4", "double"], ["1", "half"], ["1/2", "normal"]]) {
			const option = beatOptions.getByRole("button", { name: label, exact: true });
			await option.tap();
			await expect(option).toHaveAttribute("aria-pressed", "true");
			await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl(`samples/marsupilami-${variant}.webp`));
		}
		expect(requests).not.toContain("/_site/media/samples/marsupilami-full.webp");
		await page.emulateMedia({ reducedMotion: "reduce" });
		await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl("samples/posters/marsupilami-normal.webp"));
		await beatOptions.getByRole("button", { name: "1", exact: true }).tap();
		await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl("samples/posters/marsupilami-half.webp"));
		await page.emulateMedia({ reducedMotion: "no-preference" });

		const library = page.locator('[data-feature-demo="library"]');
		await library.scrollIntoViewIfNeeded();
		await library.getByRole("button", { name: "Open Animations" }).tap();
		const tile = library.getByRole("button", { name: "Preview adventure time 2" });
		const thumbnail = tile.locator("img");
		await expect(tile).toHaveAttribute("aria-pressed", "false");
		await tile.tap();
		await expect(tile).toHaveAttribute("aria-pressed", "true");
		await expect(thumbnail).toHaveJSProperty("currentSrc", mediaUrl("gifs/animations/adventuretime2.webp"));
		await tile.tap();
		await expect(tile).toHaveAttribute("aria-pressed", "false");
		await expect(thumbnail).toHaveJSProperty("currentSrc", mediaUrl("gif-posters/animations/adventuretime2.webp.webp"));

		const effects = page.locator('[data-feature-demo="effects"]');
		await effects.scrollIntoViewIfNeeded();
		await expect(effects.locator(".feature-demo__effect-media img")).toHaveJSProperty(
			"currentSrc",
			mediaUrl("samples/A-AP-page-2.webp"),
		);
		await expect(effects.getByRole("group", { name: "Effect presets" })).toHaveCount(0);

		const frames = page.locator('[data-feature-demo="frames"]');
		await frames.scrollIntoViewIfNeeded();
		const preview = frames.locator(".feature-demo__frame-preview");
		const previewImage = preview.locator("img");
		const loopUrl = mediaUrl("gifs/animations/adventuretime2.webp");
		await expect(previewImage).toHaveJSProperty("currentSrc", loopUrl);
		expect(requests.filter((path) => path.includes("/frames/adventuretime2/"))).toEqual([]);
		const inspector = frames.getByRole("region", { name: "Item Inspector" });
		const strip = inspector.getByRole("group", { name: "Included GIF frames" });
		await expect(strip.getByRole("button")).toHaveCount(16);
		const first = strip.getByRole("button", { name: "Frames 1–1", exact: true });
		const second = strip.getByRole("button", { name: "Frames 2–2", exact: true });
		await first.tap();
		await expect(first).toHaveAttribute("aria-pressed", "false");
		await expect(previewImage).toHaveJSProperty("currentSrc", mediaUrl("frames/adventuretime2/frame-00.webp"));
		await second.tap();
		await expect(second).toHaveAttribute("aria-pressed", "false");
		await expect(previewImage).toHaveJSProperty("currentSrc", mediaUrl("frames/adventuretime2/frame-01.webp"));
		await preview.tap();
		await expect(previewImage).toHaveJSProperty("currentSrc", loopUrl);
		await expect(inspector.locator(".panel__header-value")).toHaveText("14 / 16");
		await first.tap();
		await expect(first).toHaveAttribute("aria-pressed", "true");
		await expect(previewImage).toHaveJSProperty("currentSrc", mediaUrl("frames/adventuretime2/frame-00.webp"));
		await expect(page.locator(".played-viewer-monitor")).toHaveCount(0);
		expect(requests.filter((path) => rendererAsset.test(path))).toEqual([]);
	} finally {
		await context.close();
	}
});

async function controlDemoTime(page: Page) {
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
	// Half a bar lasts one second at the demo's 120 BPM.
	await setTime(1_000);
	await expect.poll(() => readRenderedFrame(canvas)).toBe(firstFrame);
	await setTime(1_170);
	await expect.poll(() => readRenderedFrame(canvas)).toBe(shortLoopFrame);

	await select("4");
	await setTime(170);
	await expect.poll(() => readRenderedFrame(canvas)).toBe(firstFrame);
});

test("Effects follows Tempo estimation and applies Flash to one looping animation", async ({ page }) => {
	const setTime = await controlDemoTime(page);
	const clip = page.waitForResponse((response) => response.url().endsWith("/samples/A-AP-page-2.webp"));
	await page.goto("/features/");
	const effects = page.locator('[data-feature-demo="effects"]');
	await expect(
		page.locator(
			'.landing-feature[aria-labelledby="feature-audio"] + .landing-feature [data-feature-demo="effects"]',
		),
	).toHaveCount(1);
	await effects.scrollIntoViewIfNeeded();
	const canvas = effects.locator("canvas");
	const panel = effects.locator(".feature-demo__effects");
	const preview = effects.locator(".feature-demo__effect-media");
	await expect(panel).toHaveCSS("width", "408px");
	const panelBounds = (await panel.boundingBox())!;
	const previewBounds = (await preview.boundingBox())!;
	expect(panelBounds.x).toBeGreaterThanOrEqual(previewBounds.x + previewBounds.width);
	expect(previewBounds.y).toBeCloseTo(panelBounds.y);
	expect(previewBounds.height).toBeCloseTo(panelBounds.height);
	await expect(canvas).toHaveCount(1);
	await expect(preview).toHaveCSS("overflow", "hidden");
	await expect
		.poll(async () => {
			const rendered = await canvas.boundingBox();
			return (
				!!rendered && rendered.width >= previewBounds.width - 1 && rendered.height >= previewBounds.height - 1
			);
		})
		.toBe(true);
	expect((await clip).ok()).toBe(true);
	await expect(canvas).toHaveCSS("filter", "none");
	await effects
		.getByRole("group", { name: "Effect presets" })
		.getByRole("button", { name: "FX2", exact: true })
		.click();
	await expect(effects.locator(".feature-demo__timeline-step--saved")).toHaveCount(4);
	await setTime(525);
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await setTime(600);
	await expect(canvas).toHaveCSS("filter", "none");
	const timeline = effects.getByRole("group", { name: "Effect keyframes" });
	await expect(timeline.getByRole("button", { name: "flash, step 1", exact: true })).toHaveCSS(
		"background-color",
		"rgb(223, 106, 104)",
	);
	const markerLabels = timeline.locator(".feature-demo__timeline-markers span").filter({ hasText: /\d/ });
	await expect(markerLabels).toHaveText(["1", "5", "9", "13"]);
	await expect(timeline.locator(".feature-demo__timeline-playhead")).toHaveCSS("height", "6px");
	await expect(effects.getByRole("button", { name: /clear/i })).toHaveCount(0);
	for (const effect of ["flash", "freeze", "stutter", "brake", "mosh"]) {
		await expect(timeline.getByRole("button", { name: `Fire ${effect}` })).toBeEnabled();
	}
	const presets = effects.getByRole("group", { name: "Effect presets" });
	await presets.getByRole("button", { name: "FX1", exact: true }).click();
	await timeline.getByRole("button", { name: "Fire flash" }).click();
	await setTime(650);
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await setTime(1_100);
	await expect(canvas).toHaveCSS("filter", "none");
	const flashTrigger = timeline.getByRole("button", { name: "Fire flash" });
	await flashTrigger.hover();
	await page.mouse.down();
	await expect(flashTrigger).toHaveAttribute("aria-pressed", "true");
	await setTime(1_150);
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await setTime(1_200);
	await expect(canvas).toHaveCSS("filter", "none");
	for (const time of [1_275, 1_400, 1_525, 1_650, 1_775, 1_900, 2_025]) {
		await setTime(time);
		await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	}
	await page.mouse.move(0, 0);
	await page.mouse.up();
	await expect(flashTrigger).toHaveAttribute("aria-pressed", "false");
	await setTime(2_150);
	await expect(canvas).toHaveCSS("filter", "none");
	await setTime(2_525);
	await expect(canvas).toHaveCSS("filter", "none");

	await flashTrigger.focus();
	await page.keyboard.down("Space");
	await expect(flashTrigger).toHaveAttribute("aria-pressed", "true");
	await setTime(2_650);
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await page.keyboard.up("Space");
	await expect(flashTrigger).toHaveAttribute("aria-pressed", "false");
	await setTime(3_525);
	await expect(canvas).toHaveCSS("filter", "none");

	const flashStep = (step: number) => timeline.getByRole("button", { name: `flash, step ${step}`, exact: true });
	await flashStep(2).click();
	await expect(flashStep(2)).toHaveAttribute("aria-pressed", "true");
	await setTime(4_140);
	await expect(canvas).toHaveCSS("filter", "contrast(0.25) brightness(1.6)");
	await setTime(4_180);
	await expect(canvas).toHaveCSS("filter", "none");
	await flashStep(2).press("Space");
	await expect(flashStep(2)).toHaveAttribute("aria-pressed", "false");

	const dragFlash = async (from: number, to: number, pressed: boolean) => {
		await flashStep(from).hover();
		const target = (await flashStep(to).boundingBox())!;
		await page.mouse.down();
		await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
		await expect(flashStep(4)).toHaveAttribute("aria-pressed", String(pressed));
		await page.mouse.up();
		for (let step = 2; step <= 6; step += 1) {
			await expect(flashStep(step)).toHaveAttribute("aria-pressed", String(pressed));
		}
	};
	await dragFlash(2, 6, true);
	await dragFlash(6, 2, false);

	const moshStep = timeline.getByRole("button", { name: "mosh, step 2", exact: true });
	await moshStep.click();
	await expect(moshStep).toHaveAttribute("aria-pressed", "true");
	await presets.getByRole("button", { name: "FX4", exact: true }).click();
	await expect(effects.locator(".feature-demo__timeline-step--saved")).toHaveCount(17);
	await presets.getByRole("button", { name: "FX1", exact: true }).click();
	await expect(moshStep).toHaveAttribute("aria-pressed", "true");

	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: "reduce" });
	await effects.scrollIntoViewIfNeeded();
	await expect(preview.locator("img")).toBeVisible();
	await expect(canvas).toHaveCount(0);
	await expect(panel).toHaveCount(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("Export GIF walks through the context menu, settings, and simulated rendering", async ({ page }) => {
	await page.goto("/features/");
	const demo = page.locator('[data-feature-demo="export"]');
	await demo.scrollIntoViewIfNeeded();
	await expect(page.getByRole("heading", { name: "Export GIF" })).toBeVisible();

	await demo.getByRole("button", { name: "Export Set" }).click();
	await expect(demo.getByRole("heading", { name: "Export Settings" })).toBeVisible();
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
