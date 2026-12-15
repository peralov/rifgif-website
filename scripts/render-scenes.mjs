// Rebuild native scene previews or run with --playback to bake 90 BPM mobile loops.
// Requires ImageMagick 7 and FFmpeg with libwebp_anim and libx264.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runnerImport } from "vite";

const src = resolve(process.env.RIFGIF_APP_ROOT ?? "../rifgif", "src");
async function studioModule(name) {
	return (
		await runnerImport(resolve(src, name + ".ts"), {
			resolve: { alias: { "@": src } },
		})
	).module;
}
const { parseWebpMetadata } = await studioModule("shared/lib/animated-image/webp-metadata");
const { createFrameTimeline, getFrameIndexAtTime, getPlaybackTypeTimeMs } = await studioModule(
	"shared/lib/animated-image/frame-timeline",
);
const { createLayoutViewportDrawCells } = await studioModule("entities/layout/viewport-geometry");
const { PIXI_ACTIVE_PLAYBACK_PROFILE_LIMIT } = await studioModule("viewer/config/pixi.config");
const fps = 24;
const playback = process.argv.includes("--playback");
const framesPerBeat = playback ? fps * 60 / 90 : fps / 2;
const directory = playback ? "/_site/media/previews" : "/_site/media/scenes";
mkdirSync("public" + directory, { recursive: true });

function decode(url, width, height) {
	const file = "public" + decodeURIComponent(url);
	const bytes = readFileSync(file);
	const { frameDurationsMs } = parseWebpMetadata(
		bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
	);
	const size = width + "x" + height;
	const pixels = execFileSync(
		"magick",
		[file, "-coalesce", "-resize", size + "^", "-gravity", "center", "-extent", size, "-depth", "8", "rgb:-"],
		{ maxBuffer: 128 * 1024 * 1024 },
	);
	if (pixels.length !== width * height * 3 * frameDurationsMs.length) throw new Error(file);
	return { pixels, timeline: createFrameTimeline(frameDurationsMs) };
}

function render({ preview, layout, items, timing }) {
	const { width, height } = preview;
	const size = width + "x" + height;
	const frameCount = Math.round(Math.max(...timing.map((t) => t.beats)) * framesPerBeat);
	const output = Buffer.alloc(width * height * 3 * frameCount);
	const cache = new Map();
	const cells = createLayoutViewportDrawCells(width, height, layout);
	for (const { frameIndex: index, x, y, width: w, height: h } of cells) {
		const { url, focalPoint } = items[index];
		// For shutters, crop from one decoded full-frame image to keep the seams exact.
		const frameWidth = focalPoint ? width : w;
		const frameHeight = focalPoint ? height : h;
		const key = [url, frameWidth, frameHeight].join(":");
		if (!cache.has(key)) cache.set(key, decode(url, frameWidth, frameHeight));
		const { pixels, timeline } = cache.get(key);
		const { beats, type } = timing[index];
		for (let frame = 0; frame < frameCount; frame++) {
			const time = (frame / (beats * framesPerBeat)) * timeline.durationMs;
			const source = getFrameIndexAtTime(timeline, getPlaybackTypeTimeMs(time, timeline.durationMs, type));
			for (let row = 0; row < h; row++) {
				const start = ((source * frameHeight + row) * frameWidth + (focalPoint ? y * width + x : 0)) * 3;
				pixels.copy(output, ((frame * height + y + row) * width + x) * 3, start, start + w * 3);
			}
		}
	}
	execFileSync(
		"ffmpeg",
		[
			"-loglevel",
			"error",
			"-y",
			"-f",
			"rawvideo",
			"-pix_fmt",
			"rgb24",
			"-s",
			size,
			"-r",
			String(fps),
			"-i",
			"-",
			...(playback
				? ["-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
				: ["-c:v", "libwebp_anim", "-quality", "70", "-loop", "0"]),
			"public" + preview.url,
		],
		{ input: output },
	);
	const length = width * height * 3;
	// Avoid the lightning flash and keep the dancer recognizable in the static posters.
	const posterPhase = { batman: 0.72, "the-shuffle": 0 };
	const poster = Math.floor(frameCount * (posterPhase[preview.id] ?? 0.4)) * length;
	execFileSync("magick", ["-size", size, "-depth", "8", "rgb:-", "public" + preview.poster], {
		input: output.subarray(poster, poster + length),
	});
	console.log(preview.id, layout.placements.length);
}

// Check the live viewer budget even when only regenerating a subset of previews.
function validateProfiles({ items, timing, layout }) {
	const profiles = new Map();
	for (const [index, { url }] of items.entries()) {
		if (!profiles.has(url)) profiles.set(url, new Set());
		const { beats, type } = timing[index];
		const active = profiles.get(url);
		active.add(`${beats}:${type}`);
		if (active.size > PIXI_ACTIVE_PLAYBACK_PROFILE_LIMIT) {
			throw new Error(`${layout.name} exceeds the viewer playback profile limit for ${url}`);
		}
	}
}

const selected = process.argv.slice(2).filter((argument) => argument !== "--playback");
if (playback) {
	const { module: { demoSets } } = await runnerImport("./src/fixtures/page-advance.ts", {
		resolve: { alias: { "@": src } },
	});
	const { module: { DEFAULT_DEMO_LOOP_BEATS } } = await runnerImport("./src/fixtures/playback.ts");
	for (const set of demoSets) {
		for (const page of set.pages) {
			const id = `${set.id}-${page.number}`;
			if (selected.length && !selected.includes(id)) continue;
			render({
				...page,
				preview: { id, width: 320, height: 240, url: `${directory}/${id}.mp4`, poster: `${directory}/${id}.webp` },
				timing: page.timing ?? page.items.map(() => ({ beats: DEFAULT_DEMO_LOOP_BEATS, type: "normal" })),
			});
		}
	}
} else {
	const { module: scenes } = await runnerImport("./src/fixtures/scenes.ts");
	for (const scene of Object.values(scenes).flat()) {
		validateProfiles(scene);
		if (!selected.length || selected.includes(scene.preview.id)) render(scene);
	}
}
