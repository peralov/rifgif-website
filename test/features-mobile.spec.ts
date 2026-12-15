import { expect, test as base, type Page } from "@playwright/test";

const rendererAsset = /\/(?:ViewerPreview-|effects-renderer-|pixi-gif-scene-|image-decoder\.worker-)/;

const test = base.extend<{ requests: string[] }>({
	requests: [async ({ page }, use) => {
		const requests: string[] = [];
		page.on("request", (request) => requests.push(new URL(request.url()).pathname));
		await use(requests);
	}, { auto: true }],
});

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
	await page.goto("/features/");
});

test.afterEach(async ({ page, requests }) => {
	await expect(page.locator(".played-viewer-monitor")).toHaveCount(0);
	expect(requests.filter((path) => rendererAsset.test(path))).toEqual([]);
});

function mediaUrl(page: Page, path: string) {
	return new URL(`/_site/media/${path}`, page.url()).href;
}

test("Mobile Live Sets switches sets and pages with touch", async ({ page }) => {
	const live = page.locator('[data-feature-demo="live-sets"]');
	await live.scrollIntoViewIfNeeded();
	await expect(live.locator(".feature-demo__set-preview img")).toHaveJSProperty(
		"currentSrc",
		mediaUrl(page, "gifs/glitch/glitchytransition.webp"),
	);
	const positions = await live.evaluate((element) => ({
		copyBottom: element.previousElementSibling!.getBoundingClientRect().bottom,
		viewerTop: element.getBoundingClientRect().top,
	}));
	expect(positions.viewerTop).toBeGreaterThanOrEqual(positions.copyBottom);
	const mobilePreview = (await live.locator(".feature-demo__set-preview").boundingBox())!;
	await expect(page.locator('[aria-labelledby="feature-live-sets"]').getByRole("region", { name: "Page Launcher" })).toHaveCount(0);
	expect(mobilePreview.height).toBeCloseTo(mobilePreview.width * 9 / 16, 0);
	await live.getByRole("tab", { name: "3D", exact: true }).tap();
	const pages = live.getByRole("navigation", { name: "3D Pages" });
	await pages.getByRole("button", { name: "Page 2", exact: true }).tap();
	await expect(pages.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute("aria-current", "step");
	await expect(live.locator('[data-placement-count="7"] img')).toHaveJSProperty(
		"currentSrc",
		mediaUrl(page, "scenes/porcelain-fault.webp"),
	);
	await live.getByRole("tab", { name: "Glitch" }).tap();
	await live.getByRole("button", { name: "Page 2", exact: true }).tap();
	const pulse = live.locator('[data-placement-count="16"] img');
	await expect(pulse).toHaveJSProperty("currentSrc", mediaUrl(page, "scenes/glitch-pulse.webp"));
});

test("Mobile Playback Control launches and plays a pre-rendered page", async ({ page }) => {
	const speed = page.locator('[data-feature-demo="speed"]');
	await speed.scrollIntoViewIfNeeded();
	const footer = speed.getByRole("region", { name: "Playback Control demo" });
	const speedLauncher = footer.getByRole("region", { name: "Page Launcher" });
	await expect(speedLauncher.locator(".page-launcher__column-header")).toBeVisible();
	await speedLauncher.getByRole("button", { name: "Launch Cartoons, Page 1", exact: true }).tap();
	const video = speed.locator("video");
	await expect(video).toHaveJSProperty("src", mediaUrl(page, "previews/animations-1.mp4"));
	await expect(video).toHaveJSProperty("paused", false);
	await expect.poll(() => video.evaluate((element) => (element as HTMLVideoElement).currentTime)).toBeGreaterThan(0);
});

test("Mobile Playback Control applies tempo presets and transport speeds", async ({ page }) => {
	const speed = page.locator('[data-feature-demo="speed"]');
	await speed.scrollIntoViewIfNeeded();
	const footer = speed.getByRole("region", { name: "Playback Control demo" });
	const video = speed.locator("video");
	const transport = speed.getByRole("group", { name: "Playback controls" });
	const tempo = speed.getByRole("group", { name: "Tempo" });
	await expect(tempo.getByRole("button")).toHaveText(["60 BPM", "90 BPM", "120 BPM"]);
	await expect(tempo.getByRole("button", { name: "90 BPM" })).toHaveAttribute("aria-pressed", "true");
	await expect(transport.getByRole("button", { name: "Half speed" })).toHaveText("1/2");
	await expect(transport.getByRole("button", { name: "Play", exact: true })).toHaveText("▶");
	await expect(transport.getByRole("button", { name: "Double speed" })).toHaveText("×2");
	await transport.getByRole("button", { name: "Stop", exact: true }).tap();
	await expect(video).toHaveJSProperty("paused", true);
	await tempo.getByRole("button", { name: "120 BPM" }).tap();
	await transport.getByRole("button", { name: "Double speed" }).tap();
	await expect(video).toHaveJSProperty("playbackRate", 8 / 3);
	await tempo.getByRole("button", { name: "60 BPM" }).tap();
	await transport.getByRole("button", { name: "Half speed" }).tap();
	await expect(video).toHaveJSProperty("playbackRate", 1 / 3);
	await tempo.getByRole("button", { name: "90 BPM" }).tap();
	await transport.getByRole("button", { name: "Play", exact: true }).tap();
	await expect(video).toHaveJSProperty("playbackRate", 1);
	expect(await footer.evaluate((element) => element.scrollWidth === element.clientWidth)).toBe(true);
	await expect(speed.getByRole("form", { name: "Beat clock" })).toHaveCount(0);
});

test("Mobile Beat Sync loads the selected clip and respects reduced motion", async ({ page, requests }) => {
	const beatSync = page.locator('[data-feature-demo="beat-sync"]');
	await beatSync.scrollIntoViewIfNeeded();
	const beatSyncImage = beatSync.locator(".feature-demo__sync-media img");
	const beatOptions = beatSync.getByRole("group", { name: "Beats per GIF loop" });
	await expect(beatOptions.getByRole("button")).toHaveText(["1/4", "1/2", "1"]);
	await expect(beatOptions.getByRole("button", { name: "1/2", exact: true })).toHaveAttribute("aria-pressed", "true");
	await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl(page, "samples/marsupilami-normal.webp"));
	await expect(beatSyncImage).toHaveJSProperty("naturalWidth", 320);
	expect(requests).not.toContain("/_site/media/samples/marsupilami-half.webp");
	expect(requests).not.toContain("/_site/media/samples/marsupilami-double.webp");
	for (const [label, variant] of [["1/4", "double"], ["1", "half"], ["1/2", "normal"]]) {
		const option = beatOptions.getByRole("button", { name: label, exact: true });
		await option.tap();
		await expect(option).toHaveAttribute("aria-pressed", "true");
		await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl(page, `samples/marsupilami-${variant}.webp`));
	}
	expect(requests).not.toContain("/_site/media/samples/marsupilami-full.webp");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl(page, "samples/posters/marsupilami-normal.webp"));
	await beatOptions.getByRole("button", { name: "1", exact: true }).tap();
	await expect(beatSyncImage).toHaveJSProperty("currentSrc", mediaUrl(page, "samples/posters/marsupilami-half.webp"));
});

test("Mobile Media Library starts and stops a tile preview on tap", async ({ page }) => {
	const library = page.locator('[data-feature-demo="library"]');
	await library.scrollIntoViewIfNeeded();
	await library.getByRole("button", { name: "Open Cartoons" }).tap();
	const tile = library.getByRole("button", { name: "Preview adventure time 2" });
	const thumbnail = tile.locator("img");
	await expect(tile).toHaveAttribute("aria-pressed", "false");
	await tile.tap();
	await expect(tile).toHaveAttribute("aria-pressed", "true");
	await expect(thumbnail).toHaveJSProperty("currentSrc", mediaUrl(page, "gifs/animations/adventuretime2.webp"));
	await tile.tap();
	await expect(tile).toHaveAttribute("aria-pressed", "false");
	await expect(thumbnail).toHaveJSProperty("currentSrc", mediaUrl(page, "gif-posters/animations/adventuretime2.webp.webp"));
});

test("Mobile Custom Layouts provides larger resize handles", async ({ page }) => {
	const customLayout = page.locator('[data-feature-demo="custom-layouts"]');
	await customLayout.scrollIntoViewIfNeeded();
	const resizeHandle = customLayout.locator(".layout-editor-canvas__resize-handle").first();
	await expect(resizeHandle).toHaveCSS("width", "24px");
	await expect(resizeHandle).toHaveCSS("height", "24px");
});

test("Mobile Effects switches presets with a read-only timeline", async ({ page }) => {
	const effects = page.locator('[data-feature-demo="effects"]');
	await effects.scrollIntoViewIfNeeded();
	const presets = effects.getByRole("group", { name: "Effect presets" });
	await presets.getByRole("button", { name: "FX3" }).tap();
	await expect(effects.locator("video")).toHaveJSProperty("src", mediaUrl(page, "previews/fx3.mp4"));
	await expect(effects.locator(".feature-demo__timeline button")).toHaveCount(0);
});

test("Mobile frame inspector loads individual frames on demand", async ({ page, requests }) => {
	const frames = page.locator('[data-feature-demo="frames"]');
	await frames.scrollIntoViewIfNeeded();
	const preview = frames.locator(".feature-demo__frame-preview");
	const previewImage = preview.locator("img");
	const loopUrl = mediaUrl(page, "gifs/animations/adventuretime2.webp");
	await expect(previewImage).toHaveJSProperty("currentSrc", loopUrl);
	expect(requests.filter((path) => path.includes("/frames/adventuretime2/"))).toEqual([]);
	const inspector = frames.getByRole("region", { name: "Item Inspector" });
	const strip = inspector.getByRole("group", { name: "Included GIF frames" });
	await expect(strip.getByRole("button")).toHaveCount(16);
	const first = strip.getByRole("button", { name: "Frames 1–1", exact: true });
	const second = strip.getByRole("button", { name: "Frames 2–2", exact: true });
	await first.tap();
	await expect(first).toHaveAttribute("aria-pressed", "false");
	await expect(previewImage).toHaveJSProperty("currentSrc", mediaUrl(page, "frames/adventuretime2/frame-00.webp"));
	await second.tap();
	await expect(second).toHaveAttribute("aria-pressed", "false");
	await expect(previewImage).toHaveJSProperty("currentSrc", mediaUrl(page, "frames/adventuretime2/frame-01.webp"));
	await preview.tap();
	await expect(previewImage).toHaveJSProperty("currentSrc", loopUrl);
	await expect(inspector.locator(".panel__header-value")).toHaveText("14 / 16");
	await first.tap();
	await expect(first).toHaveAttribute("aria-pressed", "true");
	await expect(previewImage).toHaveJSProperty("currentSrc", mediaUrl(page, "frames/adventuretime2/frame-00.webp"));
});
