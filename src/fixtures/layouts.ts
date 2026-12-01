import { createUnitGridPlacements, type Layout, type LayoutAspectRatio } from "../studio-ui/layouts";

// Geometry for development. Replace the examples with saved Layouts chosen by the Author.
function grid(name: string, id: string, aspectRatio: LayoutAspectRatio, columns: number, rows: number): Layout {
	let placementNumber = 0;
	return {
		id,
		name,
		ownerDocumentId: "website-layouts",
		createdAt: "",
		updatedAt: "",
		mode: "grid",
		aspectRatio,
		columns,
		rows,
		placements: createUnitGridPlacements(columns, rows, () => `${id}-${++placementNumber}`),
	};
}

export const demoLayouts = [
	grid("Full", "full", "16:9", 1, 1),
	grid("Side by Side", "split", "16:9", 2, 1),
	grid("Vertical Slice", "portrait", "9:16", 1, 2),
	grid("4 Items", "four", "1:1", 2, 2),
] as const;

const threeUp = grid("Three placements", "three", "4:3", 2, 2);
const threeUpPlacements = [
	{ id: "three-left", x: 0, y: 0, width: 1, height: 2, order: 0, zIndex: 0 },
	{ id: "three-top", x: 1, y: 0, width: 1, height: 1, order: 1, zIndex: 1 },
	{ id: "three-bottom", x: 1, y: 1, width: 1, height: 1, order: 2, zIndex: 2 },
];

export const livePageLayouts: readonly Layout[] = [
	grid("Full", "live-full", "4:3", 1, 1),
	grid("Side by Side", "live-split", "4:3", 2, 1),
	{
		...threeUp,
		mode: "custom",
		placements: threeUpPlacements,
	},
	grid("4 Items", "live-four", "4:3", 2, 2),
];

export const glitchGridLayout = grid("6 × 4", "glitch-grid", "4:3", 6, 4);

const customAreas = [
	[0, 0, 3, 4],
	[3, 0, 2, 2],
	[5, 0, 2, 3],
	[3, 2, 2, 2],
	[5, 3, 2, 2],
	[0, 4, 1, 1],
	[1, 4, 1, 1],
	[2, 4, 3, 3],
	[0, 5, 2, 2],
	[5, 5, 1, 1],
	[6, 5, 1, 1],
	[5, 6, 1, 1],
	[6, 6, 1, 1],
] as const;

export const customLayoutDemo: Layout = {
	...grid("Custom layout", "website-custom-layout", "4:3", 7, 7),
	mode: "custom",
	placements: customAreas.map(([x, y, width, height], order) => ({
		id: `custom-placement-${order + 1}`,
		x,
		y,
		width,
		height,
		order,
		zIndex: order,
	})),
};
