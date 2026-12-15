<script setup lang="ts">
import { watch } from "vue";

import type { DemoMedia } from "../fixtures/demo-media";
import type { TileTiming } from "../fixtures/scenes";
import { DEFAULT_DEMO_LOOP_BEATS } from "../fixtures/playback";
import { getAspectRatioValue, type LayoutAspectRatio } from "../studio-ui/layouts";

import {
	PlayedViewerMonitor,
	type StudioViewerFeed,
	type StudioViewerFeedHandlers,
	type ViewerSnapshot,
} from "../studio-ui/effects-preview";
import type { BeatClock, ViewerEffectsPlayback } from "../studio-ui/effects";

const props = defineProps<{
	clock: BeatClock;
	media: readonly DemoMedia[];
	aspectRatio: LayoutAspectRatio;
	layout?: ViewerSnapshot["layout"];
	timing?: readonly TileTiming[];
	beats?: ViewerSnapshot["playbackBeatsByImageIndex"][number];
	frames?: NonNullable<ViewerSnapshot["frameSelectionsByImageIndex"]>[number];
	effectsPlayback?: ViewerEffectsPlayback;
	mediaPlayback?: ViewerSnapshot["mediaPlaybackClock"];
}>();

function projection() {
	const { media, beats = DEFAULT_DEMO_LOOP_BEATS, layout } = props;
	return {
		images: media.map(({ url }) => url),
		mediaSources: media.map(({ url, width, height, focalPoint }) => ({ url, width, height, focalPoint })),
		imageOffset: 0,
		grid: layout?.columns ?? 1,
		layout: layout ?? null,
		playbackBeatsByImageIndex: media.map((_, index) => props.timing?.[index]?.beats ?? beats),
		playbackTypesByImageIndex: media.map((_, index) => props.timing?.[index]?.type ?? null),
		frameSelectionsByImageIndex: media.map((_, index) => (index === 0 ? (props.frames ?? null) : null)),
	} satisfies Pick<
		ViewerSnapshot,
		| "images"
		| "mediaSources"
		| "imageOffset"
		| "grid"
		| "layout"
		| "playbackBeatsByImageIndex"
		| "playbackTypesByImageIndex"
		| "frameSelectionsByImageIndex"
	>;
}

function snapshot(): ViewerSnapshot {
	return {
		...projection(),
		revision: 1,
		speed: props.clock.bpm,
		beatOriginAt: props.clock.originAt,
		projectSetBeatSync: 0.25,
		projectAspectRatio: props.aspectRatio,
		viewportAdaptation: "preserve",
		audioResponseMode: "off",
		playbackTransition: "instant",
		viewerEffectsPlayback: props.effectsPlayback,
		mediaPlaybackClock: props.mediaPlayback,
	};
}

let subscriber: StudioViewerFeedHandlers | undefined;
const feed: StudioViewerFeed = {
	subscribe(handlers) {
		subscriber = handlers;
		const resync = () => handlers.initialize(snapshot());
		resync();
		return {
			resync,
			unsubscribe() {
				subscriber = undefined;
			},
		};
	},
};

watch([() => props.media, () => props.layout, () => props.beats, () => props.timing, () => props.frames], () =>
	subscriber?.update({ type: "currentSet", data: projection() }),
);

watch(
	() => props.clock,
	(clock) =>
		subscriber?.update({
			type: "beatClock",
			data: { speed: clock.bpm, beatOriginAt: clock.originAt, projectSetBeatSync: 0.25 },
		}),
);

watch(
	() => props.mediaPlayback,
	(mediaPlaybackClock) => {
		subscriber?.update({ type: "mediaPlayback", data: { mediaPlaybackClock } });
	},
);

watch(
	() => props.effectsPlayback,
	(data) => subscriber?.update({ type: "viewerEffectsPlayback", data: data ?? {} }),
);
</script>

<template>
	<div
		class="feature-demo__viewer-preview"
		:style="{ aspectRatio: getAspectRatioValue(aspectRatio) }"
	>
		<PlayedViewerMonitor
			:feed="feed"
			:show-header="false"
		/>
	</div>
</template>
