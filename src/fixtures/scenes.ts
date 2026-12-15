import type { GifPlaybackBeats, GifPlaybackType } from "../studio-ui/beat-sync";
import { animations, flicker, glitch, threeD, tv } from "./collections";
import type { DemoMedia } from "./demo-media";
import type { DemoPage } from "./page-advance";
import { DEFAULT_DEMO_LOOP_BEATS } from "./playback";

export interface TileTiming {
	beats: GifPlaybackBeats;
	type: GifPlaybackType;
}

function clip(media: DemoMedia, beats: GifPlaybackBeats, type: GifPlaybackType = "normal") {
	return { media, beats, type };
}

type Clip = ReturnType<typeof clip>;
type Area = [x: number, y: number, width: number, height: number, clip: Clip];
type Pattern = (x: number, y: number, ring: number) => Clip;

function scene(number: number, name: string, columns: number, rows: number, areas: Area[]): DemoPage {
	const slug = name.toLowerCase().replaceAll(" ", "-");
	const base = `/_site/media/scenes/${slug}`;
	const items = areas.map((area) => area[4].media);
	const [first, ...rest] = items;
	if (!first) throw new Error(`Empty scene: ${name}`);
	return {
		id: `page-${number}`,
		number,
		items: [first, ...rest],
		timing: areas.map(([, , , , { beats, type }]) => ({ beats, type })),
		preview: {
			id: slug,
			url: `${base}.webp`,
			poster: `${base}-poster.webp`,
			width: 480,
			height: 360,
			alt: `${name} — ${[...new Set(items.map(({ alt }) => alt))].join(", ")}`,
		},
		layout: {
			id: `live-${slug}`,
			name,
			ownerDocumentId: "website-layouts",
			createdAt: "",
			updatedAt: "",
			mode: areas.length === columns * rows ? "grid" : "custom",
			aspectRatio: "4:3",
			columns,
			rows,
			placements: areas.map(([x, y, width, height], order) => ({
				id: `${slug}-${order}`,
				x,
				y,
				width,
				height,
				order,
				zIndex: order,
			})),
		},
	};
}

// Ring zero is the perimeter. Emit merged centers in reading order, just like the Studio viewer.
function grid(
	number: number,
	name: string,
	columns: number,
	rows: number,
	pattern: Pattern,
	center?: { inset: number; clip: Clip },
): DemoPage {
	const areas: Area[] = [];
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < columns; x++) {
			const ring = Math.min(x, y, columns - x - 1, rows - y - 1);
			if (center && ring >= center.inset) {
				const { inset } = center;
				if (x === inset && y === inset) areas.push([x, y, columns - 2 * inset, rows - 2 * inset, center.clip]);
			} else {
				areas.push([x, y, 1, 1, pattern(x, y, ring)]);
			}
		}
	}
	return scene(number, name, columns, rows, areas);
}

// A strip shows its own part of one large image. On a shared downbeat the strips
// line up again, even when neighboring strips run at different speeds.
function shutters(
	number: number,
	name: string,
	media: DemoMedia,
	beats: readonly GifPlaybackBeats[],
	horizontal = false,
) {
	const n = beats.length;
	const scale = horizontal ? (media.width / media.height) * 0.75 : ((4 / 3) * media.height) / media.width;
	return grid(number, name, horizontal ? 1 : n, horizontal ? n : 1, (x, y) => {
		const index = x + y;
		const focus = 0.5 + ((index + 0.5) / n - 0.5) * scale;
		const focalPoint = horizontal ? { x: 0.5, y: focus } : { x: focus, y: 0.5 };
		return clip({ ...media, focalPoint }, beats[index]!);
	});
}

// Each row has a height in grid units and a sequence of equally wide panels.
function tiers(number: number, name: string, ...rows: [height: number, ...clips: Clip[]][]) {
	const areas: Area[] = [];
	let y = 0;
	for (const [height, ...clips] of rows) {
		const width = 12 / clips.length;
		clips.forEach((panel, index) => areas.push([index * width, y, width, height, panel]));
		y += height;
	}
	return scene(number, name, 12, y, areas);
}

// Subdivide selected quadrants, keeping a full-size tile everywhere else.
function mosaic(number: number, name: string, pattern: (x: number, y: number, size: number) => Clip | null) {
	const areas: Area[] = [];
	function divide(x: number, y: number, size: number) {
		const panel = pattern(x, y, size);
		if (panel) {
			areas.push([x, y, size, size, panel]);
			return;
		}
		if (size === 1) throw new Error(`Missing tile in ${name}`);
		const half = size / 2;
		for (const dy of [0, half]) for (const dx of [0, half]) divide(x + dx, y + dy, half);
	}
	divide(0, 0, 16);
	areas.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
	return scene(number, name, 16, 16, areas);
}

const ripple: GifPlaybackBeats[] = [4, 2, 4, 2, 4, 2, 4, 2, 4, 2, 4, 2];

const alternate = (index: number) => (index % 2 ? "reverse" : "normal");
const gravity = [2, 1, 0.5, 0.25, 0.25] as const;
const wave = [4, 2, 1, 0.5, 1, 2, 4] as const;
const inward = [4, 2, 1, 0.5] as const;
const g = glitch.media;
const d = threeD.media;
const a = animations.media;
const f = flicker.media;
const t = tv.media;

export const glitchScenes = [
	grid(2, "Glitch Pulse", 4, 4, (x, y) => {
		if (x === 0 || x === 3) return clip(g.burst, 16);
		return clip(g.burst, y === 0 || y === 3 ? 8 : DEFAULT_DEMO_LOOP_BEATS);
	}),
	grid(6, "Surveillance", 7, 7, (x, y) => clip(g.eyes, (x + y) % 2 ? 4 : 8, alternate(x + y)), {
		inset: 1,
		clip: clip(g.eyes, 2),
	}),
	grid(7, "Signal Lost", 5, 7, (_, y) => clip(g.waves, wave[y]!)),
	grid(8, "Identity Crisis", 3, 3, (x, y) => ((x + y) % 2 ? clip(g.red, 2, "reverse") : clip(g.violet, 4)), {
		inset: 1,
		clip: clip(g.profile, 2),
	}),
	grid(9, "Ghost Army", 8, 6, (x) => clip(g.figures, 4, alternate(x))),
	grid(10, "Digital Meltdown", 9, 9, (x, y) => ((x + y) % 2 ? clip(g.waves, 1) : clip(g.red, 2, "reverse")), {
		inset: 1,
		clip: clip(g.burst, 4),
	}),
	shutters(11, "Split Personality", g.profile, wave),
	tiers(
		12,
		"Pirate Broadcast",
		[1, clip(g.waves, 1), clip(g.waves, 1, "reverse"), clip(g.waves, 1)],
		[4, clip(g.violet, 4), clip(g.profile, 2), clip(g.violet, 4, "reverse")],
		[2, clip(g.eyes, 4)],
	),
	mosaic(13, "Signal Decay", (x, y, size) => {
		if (size === 8 && x === 0 && y === 0) return clip(g.profile, 4);
		if (size === 4 && x + y < 16) return clip(g.red, 2);
		if (size === 2 && x + y < 22) return clip(g.figures, 1);
		return size === 1 ? clip(g.waves, 0.5, alternate(x + y)) : null;
	}),
	grid(14, "Cross Traffic", 11, 9, (x, y) =>
		x === 5 || y === 4 ? clip(g.profile, 2) : clip(g.figures, x < 5 ? 4 : 2, y < 4 ? "normal" : "reverse"),
	),
	shutters(15, "Broken Mirror", g.figures, ripple),
	scene(16, "Night Vision", 8, 6, [
		[0, 0, 2, 6, clip(g.red, 2)],
		[2, 0, 4, 2, clip(g.eyes, 4)],
		[6, 0, 2, 6, clip(g.red, 2, "reverse")],
		[2, 2, 4, 4, clip(g.violet, 4, "boomerang")],
	]),
	grid(17, "Voltage", 12, 8, (x, y) =>
		(x + Math.floor(y / 2)) % 4 === 0 ? clip(g.red, 2, alternate(y)) : clip(g.waves, inward[(x + y) % 4]!),
	),
	tiers(
		18,
		"Afterimage",
		[1, clip(g.violet, 4, "reverse"), clip(g.violet, 2), clip(g.violet, 4, "reverse")],
		[2, clip(g.figures, 4)],
		[1, clip(g.violet, 4), clip(g.violet, 2, "reverse"), clip(g.violet, 4)],
	),
	shutters(19, "Chromatic Tear", g.red, [4, 4, 2, 2, 1, 1, 2, 2, 4, 4]),
	grid(20, "The Watchtower", 13, 9, (x, y) => {
		const distance = Math.abs(x - 6) + Math.abs(y - 4);
		if (distance === 4) return clip(g.profile, 2);
		if (distance < 4) return clip(g.eyes, 4, alternate(distance));
		return clip(g.violet, 2, alternate(x));
	}),
];

export const threeDScenes = [
	grid(5, "Infinite Prism", 7, 7, (_, __, ring) => clip(d.prism, ([8, 4, 2, 1] as const)[ring]!, alternate(ring))),
	scene(6, "The Offering", 4, 3, [
		[0, 0, 1, 1, clip(d.prism, 2, "reverse")],
		[1, 0, 1, 1, clip(d.prism, 4)],
		[2, 0, 1, 1, clip(d.prism, 4)],
		[3, 0, 1, 1, clip(d.prism, 2, "reverse")],
		[0, 1, 4, 2, clip(d.hand, 4)],
	]),
	grid(7, "Liquid Universe", 7, 7, () => clip(d.fluid, 2), { inset: 1, clip: clip(d.water, 4) }),
	grid(8, "Olympics 3000", 5, 3, (_, y) => clip(d.runner, inward[y]!)),
	grid(9, "Android Dreams", 4, 4, (x, y) => clip(d.head, 4, (x + y) % 2 ? "boomerang" : "normal"), {
		inset: 1,
		clip: clip(d.head, 8),
	}),
	shutters(10, "Porcelain Fault", d.head, wave, true),
	mosaic(11, "Crystal Growth", (x, y, size) => {
		if (size === 8 && x !== y) return clip(d.prism, 4, x === 0 ? "normal" : "reverse");
		if (size === 4 && x === y) return clip(d.prism, 2);
		return size === 2 ? clip(d.prism, 1) : null;
	}),
	tiers(
		12,
		"Waterline",
		[2, clip(d.head, 4), clip(d.head, 4, "reverse")],
		[1, clip(d.water, 2)],
		[2, clip(d.fluid, 2, "reverse"), clip(d.fluid, 2)],
	),
	grid(13, "Starting Blocks", 7, 5, (x) =>
		clip(d.runner, inward[3 - Math.abs(x - 3)]!, alternate(3 - Math.abs(x - 3))),
	),
	scene(14, "Reactor", 8, 6, [
		[0, 0, 2, 2, clip(d.prism, 2)],
		[2, 0, 4, 4, clip(d.water, 4)],
		[6, 0, 2, 2, clip(d.prism, 2, "reverse")],
		[0, 2, 2, 2, clip(d.prism, 1)],
		[6, 2, 2, 2, clip(d.prism, 1, "reverse")],
		[0, 4, 4, 2, clip(d.hand, 4)],
		[4, 4, 4, 2, clip(d.hand, 4, "reverse")],
	]),
	shutters(15, "Liquid Scanner", d.fluid, ripple, true),
	grid(16, "Constellation", 15, 11, (x, y) => {
		const radius = Math.hypot(x - 7, y - 5);
		return radius > 4.5
			? clip(d.prism, 4, "reverse")
			: radius > 3.5
				? clip(d.water, 2)
				: radius > 1.5
					? clip(d.prism, 2)
					: clip(d.fluid, 1);
	}),
	tiers(
		17,
		"Relay",
		[1, clip(d.runner, 4), clip(d.runner, 2), clip(d.runner, 1), clip(d.runner, 4, "reverse")],
		[3, clip(d.runner, 4), clip(d.runner, 4, "reverse")],
		[1, clip(d.runner, 4, "reverse"), clip(d.runner, 1), clip(d.runner, 2), clip(d.runner, 4)],
	),
	mosaic(18, "Phase Change", (x, y, size) => {
		if (size === 8 && x === 8 && y === 0) return clip(d.water, 4);
		if (size === 4 && y <= x) return clip(d.fluid, 2);
		if (size === 2 && y - x < 8) return clip(d.water, 2, "reverse");
		return size === 1 ? clip(d.prism, 1, alternate(x)) : null;
	}),
	shutters(19, "Suspended Energy", d.hand, [4, 4, 4, 2, 1, 2, 4, 4, 4], true),
];

export const animatedScenes = [
	scene(5, "The Final Battle", 8, 6, [
		[0, 0, 6, 1, clip(a.showdown, 4)],
		[6, 0, 2, 5, clip(a.aku, 2)],
		[0, 1, 2, 5, clip(a.aku, 2, "reverse")],
		[2, 1, 4, 4, clip(a.jack, 8)],
		[2, 5, 6, 1, clip(a.shadow, 2)],
	]),
	scene(6, "Batman", 2, 5, [
		[0, 0, 1, 2, clip(a.duel, 2)],
		[1, 0, 1, 2, clip(a.duel, 2, "reverse")],
		[0, 2, 2, 3, clip(a.rooftop, 4)],
	]),
	grid(7, "Clippy Army", 8, 6, (x, y) => clip(a.clippy, inward[(x + y) % 4]!)),
	grid(8, "Adventure Time Rave", 5, 5, (_, __, ring) => clip(a.finn, inward[ring]!)),
	grid(9, "Turtle Power", 5, 5, (x, y) => ((x + y) % 2 ? clip(a.group, 1) : clip(a.donatello, 2)), {
		inset: 1,
		clip: clip(a.shades, 4),
	}),
	tiers(
		10,
		"Draw",
		[2, clip(a.aku, 4)],
		[1, clip(a.sword, 2), clip(a.sword, 2, "reverse")],
		[3, clip(a.showdown, 4)],
	),
	shutters(11, "Rubber Legs", a.jake, ripple),
	scene(12, "Scare Floor", 6, 6, [
		[0, 0, 4, 4, clip(a.monsters, 4)],
		[4, 0, 2, 2, clip(a.clippy, 2)],
		[4, 2, 2, 2, clip(a.clippy, 1, "boomerang")],
		[0, 4, 2, 2, clip(a.clippy, 2, "reverse")],
		[2, 4, 2, 2, clip(a.clippy, 1)],
		[4, 4, 2, 2, clip(a.clippy, 2)],
	]),
	tiers(
		13,
		"Stampede",
		[1, clip(a.jessie, 1), clip(a.jessie, 1, "reverse"), clip(a.jessie, 1), clip(a.jessie, 1, "reverse")],
		[3, clip(a.jessie, 2)],
		[1, clip(a.jessie, 1, "reverse"), clip(a.jessie, 1), clip(a.jessie, 1, "reverse"), clip(a.jessie, 1)],
	),
	grid(14, "Pocket Arcade", 9, 7, (x, y) =>
		Math.abs(x - 4) + Math.abs(y - 3) <= 3 ? clip(a.finn, 2, alternate(x + y)) : clip(a.clippy, 1, alternate(x)),
	),
	tiers(
		15,
		"City of Shadows",
		[3, clip(a.rooftop, 4)],
		[1, clip(a.shadow, 2)],
		[3, clip(a.aku, 4), clip(a.showdown, 4)],
	),
	mosaic(16, "Clone Attack", (x, y, size) => {
		if (size === 8 && x === y) return clip(a.shades, 4, alternate(x / 8));
		if (size === 4 && (x + y) % 8 === 0) return clip(a.donatello, 2);
		return size === 2 ? clip(a.group, 1, alternate(x / 2)) : null;
	}),
	shutters(17, "Time Warp", a.finn, [4, 2, 1, 2, 4, 2, 1, 2, 4]),
	tiers(
		18,
		"Two Left Feet",
		[1, clip(a.finn, 2), clip(a.finn, 2, "reverse")],
		[2, clip(a.jake, 4)],
		[1, clip(a.finn, 2, "reverse"), clip(a.finn, 2)],
	),
	scene(19, "Still Point", 10, 8, [
		[0, 0, 2, 8, clip(a.showdown, 4)],
		[2, 0, 6, 2, clip(a.shadow, 2)],
		[8, 0, 2, 8, clip(a.showdown, 4, "reverse")],
		[2, 2, 6, 4, clip(a.jack, 4, "boomerang")],
		[2, 6, 6, 2, clip(a.sword, 2)],
	]),
];

export const flickerScenes = [
	grid(6, "Gravity Well", 9, 9, (_, __, ring) => clip(f.tunnel, gravity[ring]!)),
	grid(7, "Interference", 12, 10, (x, y) =>
		(x + y) % 2 ? clip(f.horizontal, 4, alternate(y)) : clip(f.vertical, 8, alternate(x)),
	),
	grid(8, "Pyramid Scheme", 6, 6, (x, y) => clip(f.pyramid, inward[(x + y) % 3]!)),
	grid(9, "Equalizer", 8, 7, (x, y) => {
		const column = Math.min(x, 7 - x);
		const row = Math.min(y, 6 - y);
		return clip(f.stripes, inward[Math.floor((column + row) / 2)]!);
	}),
	grid(
		10,
		"The Machine",
		13,
		13,
		(x, y, ring) => {
			if (ring % 2 === 0) return clip(f.tunnel, ring === 0 ? 4 : 2, alternate(x + y));
			const side = x === ring || x === 12 - ring;
			return clip(side ? f.vertical : f.horizontal, 4, alternate(x + y));
		},
		{ inset: 4, clip: clip(f.pyramid, 4) },
	),
	grid(11, "Event Horizon", 21, 15, (x, y) => {
		const radius = Math.round(Math.hypot(x - 10, y - 7));
		if (radius === 3 || radius === 7) return clip(f.pyramid, 4, alternate(x + y));
		return clip(f.tunnel, radius % 2 ? 2 : radius % 4 ? 1 : 4, alternate(radius));
	}),
	mosaic(12, "Recursive Windows", (x, y, size) => {
		if (size === 8 && x === 0 && y === 8) return clip(f.tunnel, 4);
		if (size === 4 && (x + y) % 8 === 4) return clip(f.tunnel, 2, "reverse");
		if (size === 2 && x % 4 === y % 4) return clip(f.tunnel, 1);
		return size === 1 ? clip(f.pyramid, 2) : null;
	}),
	grid(13, "Herringbone", 16, 12, (x, y) => {
		const offset = (Math.abs(2 * x - 15) + 2 * y) % 8;
		return offset < 4 ? clip(f.vertical, 4) : clip(f.horizontal, 4, "reverse");
	}),
	shutters(14, "Broken Staircase", f.stripes, [4, 2, 1, 0.5, 1, 2, 4, 2, 1, 0.5, 1, 2, 4]),
	grid(15, "Binary Rain", 16, 16, (x, y) => {
		const bit = (x ^ y) % 8;
		return bit < 2
			? clip(f.pyramid, 2)
			: bit < 5
				? clip(f.blocks, 4, alternate(x))
				: clip(f.tunnel, 2, alternate(y));
	}),
	tiers(
		16,
		"Monolith",
		[1, clip(f.stripes, 2), clip(f.stripes, 2, "reverse")],
		[4, clip(f.tunnel, 4), clip(f.pyramid, 4), clip(f.tunnel, 4, "reverse")],
		[1, clip(f.stripes, 2, "reverse"), clip(f.stripes, 2)],
	),
	grid(17, "Folded Paper", 15, 15, (x, y) => {
		const dx = Math.abs(x - 7),
			dy = Math.abs(y - 7);
		if (dx === dy) return clip(f.pyramid, 2);
		return dx > dy ? clip(f.vertical, 4, alternate(dx)) : clip(f.horizontal, 4, alternate(dy));
	}),
	grid(18, "Oscilloscope", 24, 12, (x, y) => {
		const distance = Math.abs(y - 5.5 - 3.5 * Math.sin((Math.PI * x) / 6));
		return distance < 1 ? clip(f.stripes, 1, alternate(x)) : clip(f.tunnel, 4, alternate(y));
	}),
	mosaic(19, "Sierpinski", (x, y, size) => {
		if (size === 16) return null;
		if ((x & y & size) !== 0) return clip(f.pyramid, size === 8 ? 4 : size === 4 ? 2 : 1);
		return size === 1 ? clip(f.tunnel, 2, alternate(x + y)) : null;
	}),
	grid(
		20,
		"Vanishing Point",
		20,
		16,
		(x, y) => {
			const dx = x - 9.5,
				dy = y - 7.5;
			const spoke = Math.floor((Math.atan2(dy, dx) * 8) / Math.PI);
			return spoke % 2 === 0 ? clip(f.tunnel, 2, alternate(x + y)) : clip(f.pyramid, 4, alternate(x + y));
		},
		{ inset: 6, clip: clip(f.tunnel, 4) },
	),
];

export const tvScenes = [
	grid(4, "Everybody Dance Now", 3, 3, (x, y) => ((x + y) % 2 ? clip(t.wedding, 4) : clip(t.crew, 4)), {
		inset: 1,
		clip: clip(t.dance, 4),
	}),
	grid(5, "Dwight Breakdown", 3, 1, (x) => [clip(t.aisle, 4), clip(t.grimace, 2), clip(t.shout, 1)][x]!),
	grid(6, "The Michael Jackson", 5, 5, (x) => clip(t.dance, x === 2 ? 2 : 4, alternate(x))),
	grid(7, "The Audience", 5, 5, () => clip(t.friends, 2), { inset: 1, clip: clip(t.crew, 4) }),
	grid(8, "Corporate Rave", 6, 6, (_, __, ring) => clip(t.crew, ([8, 4, 2] as const)[ring]!)),
	tiers(
		9,
		"Standing Ovation",
		[1, clip(t.friends, 2), clip(t.friends, 2, "reverse"), clip(t.friends, 2)],
		[3, clip(t.hands, 4)],
		[1, clip(t.friends, 2, "reverse"), clip(t.friends, 2), clip(t.friends, 2, "reverse")],
	),
	shutters(10, "Bad Reception", t.grimace, wave),
	scene(11, "Aisle Five", 6, 6, [
		[0, 0, 2, 6, clip(t.aisle, 4)],
		[2, 0, 4, 3, clip(t.grimace, 2)],
		[2, 3, 4, 3, clip(t.shout, 2, "boomerang")],
	]),
	grid(12, "Dance Battle", 6, 4, (x, y) =>
		x < 3 ? clip(t.dance, x === 2 ? 2 : 4, alternate(y)) : clip(t.wedding, x === 3 ? 2 : 4, alternate(y + 1)),
	),
	tiers(
		13,
		"The Toast",
		[3, clip(t.wedding, 4)],
		[2, clip(t.friends, 2), clip(t.shout, 2), clip(t.friends, 2, "reverse")],
	),
	mosaic(14, "Office Dominoes", (x, y, size) => {
		if (size === 8 && x === 0 && y === 0) return clip(t.hands, 4);
		if (size === 4 && x + y < 16) return clip(t.shout, 2);
		if (size === 2 && x + y < 20) return clip(t.grimace, 2);
		return size === 1 ? clip(t.friends, 1, alternate(x)) : null;
	}),
	shutters(15, "The Shuffle", t.dance, [4, 2, 4, 2, 4, 2, 4]),
	tiers(
		16,
		"Raise Your Hands",
		[2, clip(t.hands, 4), clip(t.shout, 2), clip(t.hands, 4, "reverse")],
		[3, clip(t.crew, 4)],
		[2, clip(t.shout, 2, "reverse"), clip(t.hands, 4), clip(t.shout, 2)],
	),
	grid(17, "Laugh Track", 8, 6, (x, y) => clip(t.friends, inward[(x + 2 * y) % 4]!, alternate(x))),
	scene(18, "Closing Time", 8, 6, [
		[0, 0, 2, 3, clip(t.friends, 2)],
		[2, 0, 4, 2, clip(t.crew, 4)],
		[6, 0, 2, 3, clip(t.friends, 2, "reverse")],
		[2, 2, 4, 4, clip(t.dance, 4)],
		[0, 3, 2, 3, clip(t.wedding, 2)],
		[6, 3, 2, 3, clip(t.wedding, 2, "reverse")],
	]),
];
