import type { DemoMedia } from "./demo-media";

const folderLabels = { glitch: "Glitch", "3d": "3D", animations: "Animations" } as const;

const files = {
	glitch: [
		["glitchytransition.webp", 356, 200, "Glitchy transition"],
		["glitchyface.webp", 321, 360, "Glitchy face"],
		["glitchyeyes.webp", 266, 200, "Glitchy eyes"],
	],
	"3d": [
		["3dfluid.webp", 360, 360, "3D fluid"],
		["3dballs.webp", 320, 320, "3D balls"],
		["3dbodies.webp", 360, 360, "3D bodies"],
	],
	animations: [
		["adventuretime.webp", 400, 226, "Adventure Time"],
		["turtle1.webp", 360, 240, "Ninja Turtle"],
		["adventuretime2.gif", 480, 260, "Adventure Time 2"],
	],
} as const;

type FolderId = keyof typeof files;
type FileName<Folder extends FolderId> = (typeof files)[Folder][number][0];

function collection(id: FolderId) {
	const items: DemoMedia[] = files[id].map(([name, width, height, alt]) => {
		const path = `${id}/${encodeURIComponent(name)}`;
		return {
			id: `${id}/${name}`,
			alt,
			url: `/_site/media/gifs/${path}`,
			poster: `/_site/media/gif-posters/${path}.webp`,
			width,
			height,
		};
	});
	return { id, label: folderLabels[id], items };
}

export const collections = (Object.keys(files) as FolderId[]).map(collection);
export const allMedia = collections.flatMap(({ items }) => items);

export function collectionMedia<Folder extends FolderId>(folder: Folder, file: FileName<NoInfer<Folder>>): DemoMedia {
	const id = `${folder}/${file}`;
	const media = allMedia.find((item) => item.id === id);
	if (!media) {
		throw new Error(`Unknown demo media: ${id}`);
	}
	return media;
}
