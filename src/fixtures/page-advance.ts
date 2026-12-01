import { collectionMedia } from "./collections";
import type { DemoMedia } from "./demo-media";
import { glitchGridLayout } from "./layouts";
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

const glitchGridClips = [
	collectionMedia("glitch", "psglitchy.webp"),
	collectionMedia("glitch", "glitchybody.webp"),
] as const;

const glitchGridPage: DemoPage = {
	id: "page-6",
	number: 6,
	layout: glitchGridLayout,
	items: [
		glitchGridClips[0],
		...glitchGridLayout.placements
			.slice(1)
			.map(({ x, y }) => ((x + y) % 2 === 0 ? glitchGridClips[0] : glitchGridClips[1])),
	],
};

export const demoSets = [
	{
		id: "glitch",
		label: "Glitch",
		pages: [
			page(1, collectionMedia("glitch", "glitchytransition.webp")),
			page(2, collectionMedia("glitch", "glitchyface.webp"), collectionMedia("glitch", "glitchyeyes.webp")),
			page(4, collectionMedia("glitch", "glitch skeleton.webp")),
			page(
				5,
				collectionMedia("glitch", "glitchybodies.webp"),
				collectionMedia("glitch", "glitchy2.webp"),
				collectionMedia("glitch", "glitchybg.webp"),
			),
			glitchGridPage,
		],
	},
	{
		id: "3d",
		label: "3D",
		pages: [
			page(1, collectionMedia("3d", "3dmechanic.webp")),
			page(2, collectionMedia("3d", "3dfluid.webp"), collectionMedia("3d", "hand.webp")),
			page(
				3,
				collectionMedia("3d", "running.webp"),
				collectionMedia("3d", "3dbodies.webp"),
				collectionMedia("3d", "3drope.webp"),
			),
			page(
				4,
				collectionMedia("3d", "3dprism.webp"),
				collectionMedia("3d", "3dballs.webp"),
				collectionMedia("3d", "3dfluid.webp"),
				collectionMedia("3d", "hand.webp"),
			),
			page(5, collectionMedia("3d", "3dwater.webp")),
		],
	},
	{
		id: "tv",
		label: "TV",
		pages: [
			page(1, collectionMedia("tv", "friends.webp")),
			page(
				2,
				collectionMedia("tv", "office.webp"),
				collectionMedia("tv", "office2.webp"),
				collectionMedia("tv", "office3.gif"),
			),
			page(3, collectionMedia("tv", "sunny.gif"), collectionMedia("tv", "giphy.gif")),
			page(
				4,
				collectionMedia("tv", "office3.gif"),
				collectionMedia("tv", "office4.gif"),
				collectionMedia("tv", "office5.gif"),
				collectionMedia("tv", "office6.gif"),
			),
			page(5, collectionMedia("tv", "friends.webp"), collectionMedia("tv", "office.webp")),
		],
	},
	{
		id: "animated",
		label: "Animated",
		pages: [
			page(1, collectionMedia("animations", "adventuretime.webp")),
			page(2, collectionMedia("animations", "batman2.gif"), collectionMedia("animations", "samurai1.gif")),
			page(
				4,
				collectionMedia("animations", "turtle1.webp"),
				collectionMedia("animations", "monsters1.webp"),
				collectionMedia("animations", "toystory1.gif"),
				collectionMedia("animations", "adventuretime2.gif"),
			),
			page(
				5,
				collectionMedia("animations", "samurai3.webp"),
				collectionMedia("animations", "yugioh3.webp"),
				collectionMedia("animations", "turtle3.webp"),
			),
			page(6, collectionMedia("animations", "toystory2.gif")),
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

export const beatSyncMedia = sample("marsupilami-flow.gif", "Dancer in a courtyard", {
	width: 640,
	height: 360,
	aspectRatio: "4:3",
});
// The opening shot keeps the dancer in one continuous view.
export const beatSyncFrames = [{ start: 0, end: 14 }] as const;

export const effectsMedia = sample("A-AP-page-2.webp", "Performer in white beneath an overpass", {
	width: 480,
	height: 360,
	aspectRatio: "4:3",
});
