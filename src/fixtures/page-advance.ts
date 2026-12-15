import { animations, flicker, glitch, threeD, tv } from "./collections";
import type { DemoMedia } from "./demo-media";
import { livePageLayouts } from "./layouts";
import { animatedScenes, flickerScenes, glitchScenes, threeDScenes, tvScenes, type TileTiming } from "./scenes";
import type { Layout, LayoutAspectRatio } from "../studio-ui/layouts";
import type { PageLauncherRow } from "../studio-ui/page-advance";

export interface DemoPage {
	id: string;
	number: number;
	items: readonly [DemoMedia, ...DemoMedia[]];
	layout: Layout;
	timing?: readonly TileTiming[];
	preview?: DemoMedia;
}

export interface DemoSet {
	id: string;
	label: string;
	pages: readonly [DemoPage, ...DemoPage[]];
}

export function createDemoLauncherRows(sets: readonly DemoSet[]): PageLauncherRow[] {
	return sets.map(({ id, label, pages }) => ({
		id,
		label,
		pageIds: Array.from(
			{ length: Math.max(...pages.map(({ number }) => number)) },
			(_, index) => pages.find(({ number }) => number === index + 1)?.id ?? null,
		),
	}));
}

function page(number: number, layout: Layout, ...items: DemoPage["items"]): DemoPage {
	if (items.length !== layout.placements.length) {
		throw new Error(`Page ${number} needs ${layout.placements.length} clips for ${layout.name}`);
	}
	return { id: `page-${number}`, number, layout, items };
}

const { full, stack, quad, six, nine, left, top, center, frame } = livePageLayouts;
const { burst, profile, figures, violet, waves } = glitch.media;
const { fluid, water, prism, head, hand, runner } = threeD.media;
const { tunnel, pyramid, bars, vertical, horizontal, stripes, blocks } = flicker.media;
const cartoons = animations.media;
const { friends, dance, grimace, hands, wedding, crew } = tv.media;

function doubleSpeed(media: DemoMedia): DemoMedia {
	return { ...media, id: media.id.replace(".webp", "-2x.webp"), url: media.url.replace(".webp", "-2x.webp") };
}

// Keep the source page numbers here so the selections can be traced back to the full sets.
const selectedPageNumbers = {
	glitch: [1, 2, 3, 9, 17, 20],
	"3d": [1, 7, 10, 3, 4, 11, 5, 16],
	animations: [2, 1, 8, 3],
	flicker: [1, 2, 7, 9, 11, 13, 18],
	tv: [6, 2, 4, 8],
} as const;

const sourceSets = [
	{
		id: glitch.id,
		label: glitch.label,
		pages: [
			page(1, full, burst),
			page(3, full, figures),
			page(4, center, waves, violet, waves),
			page(5, nine, burst, waves, burst, waves, profile, waves, burst, waves, burst),
			...glitchScenes,
		],
	},
	{
		id: threeD.id,
		label: threeD.label,
		pages: [
			page(1, full, water),
			page(2, left, runner, prism, hand),
			page(3, full, head),
			page(4, frame, prism, water, prism, fluid, head, fluid, prism, water, prism),
			...threeDScenes,
		],
	},
	{
		id: animations.id,
		label: "Animated",
		pages: [
			page(1, top, doubleSpeed(cartoons.group), cartoons.donatello, doubleSpeed(cartoons.shades)),
			page(2, stack, cartoons.rooftop, cartoons.duel),
			page(3, quad, cartoons.aku, cartoons.sword, cartoons.shadow, cartoons.showdown),
			page(
				4, nine,
				cartoons.finn, cartoons.jake, cartoons.finn,
				cartoons.jake, cartoons.finn, cartoons.jake,
				cartoons.finn, cartoons.jake, cartoons.finn,
			),
			...animatedScenes,
		],
	},
	{
		id: flicker.id,
		label: flicker.label,
		pages: [
			page(1, frame, tunnel, stripes, tunnel, bars, pyramid, bars, tunnel, stripes, tunnel),
			page(2, quad, bars, stripes, stripes, bars),
			page(3, top, stripes, tunnel, tunnel),
			page(4, six, horizontal, bars, horizontal, bars, horizontal, bars),
			page(5, frame, pyramid, blocks, pyramid, vertical, tunnel, vertical, pyramid, blocks, pyramid),
			...flickerScenes,
		],
	},
	{
		id: tv.id,
		label: tv.label,
		pages: [
			page(1, quad, dance, wedding, wedding, dance),
			page(2, full, grimace),
			page(3, nine, friends, hands, friends, dance, crew, dance, friends, hands, friends),
			...tvScenes,
		],
	},
] as const satisfies readonly DemoSet[];

function selectSet(set: (typeof sourceSets)[number]) {
	const selectPage = (sourceNumber: number, index: number): DemoPage => {
		const source = set.pages.find(({ number }) => number === sourceNumber);
		if (!source) throw new Error(`Missing page ${sourceNumber} in ${set.label}`);
		const number = index + 1;
		return { ...source, number, id: `page-${number}` };
	};
	const [first, ...rest] = selectedPageNumbers[set.id];
	return { ...set, pages: [selectPage(first, 0), ...rest.map((number, index) => selectPage(number, index + 1))] } satisfies DemoSet;
}

export const demoSets = [
	selectSet(sourceSets[0]),
	selectSet(sourceSets[1]),
	selectSet(sourceSets[2]),
	selectSet(sourceSets[3]),
	selectSet(sourceSets[4]),
] as const;

type SampleDimensions = Pick<DemoMedia, "width" | "height"> & { aspectRatio: LayoutAspectRatio };

function sample(file: string, alt: string, dimensions: SampleDimensions): DemoMedia & SampleDimensions {
	const name = encodeURIComponent(file);
	return {
		id: file,
		alt,
		url: `/_site/media/samples/${name}`,
		poster: `/_site/media/samples/posters/${name.replace(/\.[^.]+$/, ".webp")}`,
		...dimensions,
	};
}

const beatSyncAlt = "Dancer in a courtyard";
export const beatSyncMedia = sample("marsupilami-full.webp", beatSyncAlt, {
	width: 480,
	height: 360,
	aspectRatio: "4:3",
});

const mobileBeatSyncDimensions = { width: 320, height: 240, aspectRatio: "4:3" } as const;
export const beatSyncMobilePreviews = [
	{ value: 1, media: sample("marsupilami-double.webp", beatSyncAlt, mobileBeatSyncDimensions) },
	{ value: 2, media: sample("marsupilami-normal.webp", beatSyncAlt, mobileBeatSyncDimensions) },
	{ value: 4, media: sample("marsupilami-half.webp", beatSyncAlt, mobileBeatSyncDimensions) },
] as const;

export const effectsMedia = sample("A-AP-page-2.webp", "Performer in white beneath an overpass", {
	width: 480,
	height: 360,
	aspectRatio: "4:3",
});
