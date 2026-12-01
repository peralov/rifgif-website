import type { DemoMedia } from "./demo-media";

const folderLabels = { "3d": "3D", animations: "Animations", glitch: "Glitch", tv: "TV" } as const;

const files = {
	"3d": [
		["3dballs.webp", 480, 480],
		["3dbodies.webp", 500, 500],
		["3dfluid.webp", 500, 500],
		["3dmechanic.webp", 360, 360],
		["3dprism.webp", 480, 480],
		["3drope.webp", 500, 500],
		["3dspin.webp", 500, 500],
		["3dwater.webp", 500, 500],
		["giphy.webp", 420, 420],
		["hand.webp", 400, 400],
		["running.webp", 400, 400],
	],
	animations: [
		["adventuretime.webp", 400, 226],
		["adventuretime2.gif", 480, 260],
		["batman1.gif", 480, 328],
		["batman2.gif", 480, 314],
		["bojack.gif", 480, 270],
		["lego.gif", 480, 364],
		["lego2.gif", 500, 500],
		["monsters1.webp", 500, 278],
		["rickandmorty.webp", 480, 270],
		["samurai1.gif", 480, 270],
		["samurai2.gif", 480, 326],
		["samurai3.webp", 480, 270],
		["toystory1.gif", 480, 268],
		["toystory2.gif", 480, 270],
		["turtle1.webp", 360, 240],
		["turtle2.gif", 500, 278],
		["turtle3.webp", 400, 303],
		["yugioh 2.webp", 480, 480],
		["yugioh.webp", 266, 200],
		["yugioh3.webp", 480, 480],
	],
	glitch: [
		["glitch skeleton.webp", 500, 500],
		["glitch1.gif", 480, 360],
		["glitchy2.webp", 272, 200],
		["glitchybg.webp", 356, 200],
		["glitchybodies.webp", 272, 200],
		["glitchybody.webp", 500, 500],
		["glitchyeyes.webp", 266, 200],
		["glitchyface.webp", 428, 480],
		["glitchytransition.webp", 356, 200],
		["psglitchy.webp", 480, 480],
	],
	tv: [
		["friends.webp", 264, 200],
		["giphy.gif", 480, 400],
		["office.webp", 254, 200],
		["office2.webp", 480, 400],
		["office3.gif", 480, 270],
		["office4.gif", 480, 400],
		["office5.gif", 480, 400],
		["office6.gif", 370, 208],
		["sunny.gif", 480, 304],
	],
} as const;

type FolderId = keyof typeof files;
type FileName<Folder extends FolderId> = (typeof files)[Folder][number][0];

function collection(id: FolderId) {
	const items: DemoMedia[] = files[id].map(([name, width, height]) => {
		const path = `${id}/${encodeURIComponent(name)}`;
		return {
			id: `${id}/${name}`,
			alt: name.replace(/\.[^.]+$/, "").replace(/([a-z])(\d)/g, "$1 $2"),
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
