<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, useTemplateRef } from "vue";

import {
	ControlPanelHeader,
	formatGifPlaybackBeats,
	GIF_PLAYBACK_BEAT_OPTIONS,
	OptionButtonGroup,
	type GifPlaybackBeats,
} from "../studio-ui/beat-sync";

import { beatSyncFrames, beatSyncMedia } from "../fixtures/page-advance";
import DemoImage from "./DemoImage.vue";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const media = [beatSyncMedia];
const clock = { bpm: 120, originAt: Date.now() };
const value = shallowRef<GifPlaybackBeats | undefined>(8);
const options = GIF_PLAYBACK_BEAT_OPTIONS.map((beats) => ({ value: beats, label: formatGifPlaybackBeats(beats) }));
const readout = computed(() => (value.value === undefined ? "Auto" : formatGifPlaybackBeats(value.value)));

function select(beats: string | number): void {
	value.value = GIF_PLAYBACK_BEAT_OPTIONS.find((option) => option === beats);
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__panel feature-demo__beat-sync"
	>
		<div class="feature-demo__sync-media">
			<ViewerPreview
				v-if="inView && canAnimate"
				:media="media"
				:aspect-ratio="beatSyncMedia.aspectRatio"
				:frames="beatSyncFrames"
				:beats="value ?? null"
				:clock="clock"
			/>
			<DemoImage
				v-else
				:media="beatSyncMedia"
			/>
		</div>
		<div class="feature-demo__sync-controls">
			<div aria-live="polite">
				<ControlPanelHeader
					title="Beat Sync"
					:value="readout"
				/>
			</div>
			<OptionButtonGroup
				group-label="Beats per GIF loop"
				:options="options"
				:value="value"
				:disabled="false"
				@select="select"
			/>
			<button
				class="feature-demo__action"
				type="button"
				aria-label="Reset beat sync to Auto"
				:disabled="value === undefined"
				@click="value = undefined"
			>
				Reset
			</button>
		</div>
	</div>
</template>
