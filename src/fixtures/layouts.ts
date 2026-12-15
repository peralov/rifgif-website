import { createUnitGridPlacements, type Layout, type LayoutAspectRatio } from "@/entities/layout/layout";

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

function composition(name: string, columns: number, rows: number, areas: [number, number, number, number][]): Layout {
	return {
		...grid(name, `live-${name}`, "4:3", columns, rows),
		mode: "custom",
		placements: areas.map(([x, y, width, height], order) => ({
			id: `${name}-${order}`, x, y, width, height, order, zIndex: order,
		})),
	};
}

export const livePageLayouts = {
	full: grid("Full", "live-full", "4:3", 1, 1),
	split: grid("Side by Side", "live-split", "4:3", 2, 1),
	stack: grid("Stacked", "live-stack", "4:3", 1, 2),
	quad: grid("4 Items", "live-four", "4:3", 2, 2),
	six: grid("6 Items", "live-six", "4:3", 3, 2),
	nine: grid("9 Items", "live-nine", "4:3", 3, 3),
	sixteen: grid("16 Items", "live-sixteen", "4:3", 4, 4),
	left: composition("Left", 2, 2, [
		[0, 0, 1, 2], [1, 0, 1, 1], [1, 1, 1, 1],
	]),
	top: composition("Top", 2, 2, [
		[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1],
	]),
	center: composition("Center", 5, 2, [
		[0, 0, 1, 2], [1, 0, 3, 2], [4, 0, 1, 2],
	]),
	frame: composition("Frame", 4, 4, [
		[0, 0, 1, 1], [1, 0, 2, 1], [3, 0, 1, 1],
		[0, 1, 1, 2], [1, 1, 2, 2], [3, 1, 1, 2],
		[0, 3, 1, 1], [1, 3, 2, 1], [3, 3, 1, 1],
	]),
};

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
