import type { DemoMedia } from "./demo-media";

function collection<const Id extends string, const Clips extends Record<string, [string, string]>>(
	id: Id,
	label: string,
	width: number,
	height: number,
	clips: Clips,
) {
	const media = {} as Record<keyof Clips, DemoMedia>;
	for (const key in clips) {
		const [name, alt] = clips[key]!;
		const path = `${id}/${encodeURIComponent(name)}.webp`;
		media[key] = {
			id: `${id}/${name}.webp`,
			alt,
			url: `/_site/media/gifs/${path}`,
			poster: `/_site/media/gif-posters/${path}.webp`,
			width,
			height,
		};
	}
	return { id, label, media, items: Object.values<DemoMedia>(media) };
}

export const glitch = collection("glitch", "Glitch", 420, 252, {
	burst: ["glitchytransition", "Glitchy transition"],
	profile: ["Caitlin Burns", "Neon profile splitting into layers"],
	eyes: ["glitchyeyes", "Glitchy eyes"],
	figures: ["glitchybodies", "Silhouettes in silver static"],
	violet: ["Polygon1993", "Violet figure in video noise"],
	waves: ["hAyDiRoKeT", "Red and blue signal waves"],
	red: ["Ø$iⱤ!$", "Distorted figures in red"],
});

export const threeD = collection("3d", "3D", 360, 360, {
	fluid: ["3dfluid", "3D fluid"],
	water: ["3dwater", "Pink and blue swirling water"],
	prism: ["3dprism", "Glowing geometric prism"],
	head: ["giphy", "Peach sculpture against blue mountains"],
	hand: ["hand", "Glowing hand"],
	runner: ["running", "Iridescent runner"],
});

export const animations = collection("animations", "Animations", 480, 288, {
	finn: ["adventuretime", "Adventure Time"],
	jake: ["adventuretime2", "Adventure Time 2"],
	shades: ["turtle1", "Ninja Turtles in sunglasses"],
	group: ["turtle2", "Ninja Turtles together"],
	donatello: ["turtle3", "Donatello in close-up"],
	duel: ["batman", "Batman in the rain"],
	rooftop: ["batman2", "Batman on a rooftop"],
	aku: ["samurai1", "Aku against a red sky"],
	sword: ["samurai2", "Jack drawing his sword"],
	shadow: ["samurai3", "Jack inside Aku’s shadow"],
	jack: ["samuraijack", "Jack meditating"],
	showdown: ["samuraijack_2", "Jack facing Aku"],
	clippy: ["clippy", "Clippy on yellow"],
	monsters: ["monsters1", "Mike and Sulley"],
	jessie: ["toystory1", "Jessie riding Bullseye"],
});

export const flicker = collection("flicker", "Flicker", 320, 180, {
	tunnel: ["FlicKit3_011", "Nested striped rectangles"],
	pyramid: ["FlicKit3_050", "Segmented triangle"],
	bars: ["FlicKit3_083", "Pulsing white bars"],
	vertical: ["FlicKit3_096", "Vertical lines fading to grey"],
	horizontal: ["FlicKit3_097", "Horizontal lines fading to grey"],
	stripes: ["FlicKit3_099", "Moving horizontal bands"],
	blocks: ["FlicKit3_100", "Alternating blocks of grey"],
});

export const tv = collection("tv", "TV", 360, 216, {
	friends: ["friends", "Friends cheering"],
	dance: ["giphy", "Man dancing in a suit"],
	grimace: ["office", "Dwight grimacing"],
	aisle: ["office2", "Dwight in the store aisle"],
	hands: ["office3", "Hands up in the office"],
	wedding: ["office4", "Dancing at a wedding"],
	shout: ["office5", "Dwight shouting"],
	crew: ["office6", "The office crew dancing"],
});

export const collections = [glitch, threeD, animations, flicker, tv];
export const allMedia = collections.flatMap(({ items }) => items);
