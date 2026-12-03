import { collectionMedia } from "./collections";
import type { DemoMedia } from "./demo-media";
import { tiledDemoLayout } from "./layouts";
import type { Layout, LayoutAspectRatio } from "../studio-ui/layouts";
import type { PageLauncherRow } from "../studio-ui/page-advance";

export interface DemoPage {
	id: string;
	number: number;
	items: readonly [DemoMedia, ...DemoMedia[]];
	layout?: Layout;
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

function page(number: number, ...items: DemoPage["items"]): DemoPage {
	return { id: `page-${number}`, number, items };
}

function tiledPage(number: number, item: DemoMedia): DemoPage {
	return {
		...page(number, item, ...tiledDemoLayout.placements.slice(1).map(() => item)),
		layout: tiledDemoLayout,
	};
}

const glitch = collectionMedia("glitch", "glitchytransition.webp");
const fluid = collectionMedia("3d", "3dfluid.webp");
const balls = collectionMedia("3d", "3dballs.webp");

export const demoSets = [
	{
		id: "glitch",
		label: "Glitch",
		pages: [
			page(1, glitch),
			page(2, collectionMedia("glitch", "glitchyface.webp"), collectionMedia("glitch", "glitchyeyes.webp")),
			tiledPage(3, glitch),
		],
	},
	{
		id: "3d",
		label: "3D",
		pages: [
			page(1, fluid),
			page(2, fluid, balls),
			page(3, collectionMedia("3d", "3dbodies.webp")),
		],
	},
	{
		id: "animated",
		label: "Animated",
		pages: [
			page(1, collectionMedia("animations", "adventuretime.webp")),
			page(2, collectionMedia("animations", "turtle1.webp")),
		],
	},
] as const satisfies readonly DemoSet[];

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
