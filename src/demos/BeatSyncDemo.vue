<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, useTemplateRef } from "vue";

import {
	ControlPanelHeader,
	formatGifPlaybackBeats,
	GIF_PLAYBACK_BEAT_OPTIONS,
	OptionButtonGroup,
	type GifPlaybackBeats,
} from "../studio-ui/beat-sync";

import { beatSyncMedia, beatSyncMobilePreviews } from "../fixtures/page-advance";
import DemoImage from "./DemoImage.vue";
import { useDemoPlayback } from "./useDemoPlayback";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const host = useTemplateRef("host");
const { canUseViewer, running, animateImage } = useDemoPlayback(host);
const media = [beatSyncMedia];
const clock = { bpm: 120, originAt: Date.now() };
const desktopValue = shallowRef<GifPlaybackBeats | undefined>(8);
const mobilePreview = shallowRef<(typeof beatSyncMobilePreviews)[number]>(beatSyncMobilePreviews[1]);
const value = computed(() => (canUseViewer.value ? desktopValue.value : mobilePreview.value.value));
const desktopOptions = GIF_PLAYBACK_BEAT_OPTIONS.map((beats) => ({ value: beats, label: formatGifPlaybackBeats(beats) }));
const mobileOptions = beatSyncMobilePreviews.map(({ value }) => ({ value, label: formatGifPlaybackBeats(value) }));
const readout = computed(() => (value.value === undefined ? "Auto" : formatGifPlaybackBeats(value.value)));

function select(beats: string | number): void {
	if (canUseViewer.value) {
		desktopValue.value = GIF_PLAYBACK_BEAT_OPTIONS.find((option) => option === beats);
		return;
	}
	const preview = beatSyncMobilePreviews.find(({ value }) => value === beats);
	if (preview) {
		mobilePreview.value = preview;
	}
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__panel feature-demo__beat-sync"
	>
		<div class="feature-demo__sync-media">
			<ViewerPreview
				v-if="running"
				:media="media"
				:aspect-ratio="beatSyncMedia.aspectRatio"
				:beats="desktopValue ?? null"
				:clock="clock"
			/>
			<DemoImage
				v-else
				:media="canUseViewer ? beatSyncMedia : mobilePreview.media"
				:animated="animateImage"
			/>
		</div>
		<div
			class="feature-demo__sync-controls"
			:class="{ 'feature-demo__sync-controls--mobile': !canUseViewer }"
		>
			<div aria-live="polite">
				<ControlPanelHeader
					title="Beat Sync"
					:value="readout"
				/>
			</div>
			<OptionButtonGroup
				group-label="Beats per GIF loop"
				:options="canUseViewer ? desktopOptions : mobileOptions"
				:value="value"
				:disabled="false"
				@select="select"
			/>
			<button
				v-if="canUseViewer"
				class="feature-demo__action"
				type="button"
				aria-label="Reset beat sync to Auto"
				:disabled="desktopValue === undefined"
				@click="desktopValue = undefined"
			>
				Reset
			</button>
		</div>
	</div>
</template>
