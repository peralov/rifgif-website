<script setup lang="ts">
import { computed, defineAsyncComponent, useTemplateRef } from "vue";

import { demoSets, type DemoSet } from "../fixtures/page-advance";
import { BeatClockControls, ControlPanelHeader, PageLauncherPanel, PlaybackPanel } from "../studio-ui/page-advance";
import DemoPagePreview from "./DemoPagePreview.vue";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";
import { usePerformanceDemo } from "./usePerformanceDemo";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const maxLauncherPages = 4;
const speedSets = demoSets
	.filter(({ id }) => id !== "animated")
	.map((set): DemoSet => ({
		...set,
		pages: [set.pages[0], ...set.pages.slice(1).filter(({ number }) => number <= maxLauncherPages)],
	}));
const initialSet = speedSets.find(({ id }) => id === "3d") ?? demoSets[1];
const footer = useTemplateRef("footer");
const inView = useDemoVisibility(footer);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const running = computed(() => inView.value && canAnimate.value);
const {
	rows,
	set,
	page,
	target,
	layout,
	clock,
	mediaPlayback,
	playing,
	allowedPageAdvanceBeats,
	advanceBeats,
	updateTempo,
	updatePlayback,
	updatePageAdvance,
	launch,
	handleTempoKey,
} = usePerformanceDemo(speedSets, initialSet, running);
</script>

<template>
	<div>
		<section
			class="speed-demo__tempo"
			@keydown="handleTempoKey"
		>
			<BeatClockControls
				show-action-status
				hide-tempo-multipliers
				:speed="clock.bpm"
				:beat-origin-at="clock.originAt"
				:disabled="false"
				@update-beat-clock="updateTempo"
				@update-speed="updateTempo({ ...clock, bpm: $event })"
			/>
		</section>
		<div
			ref="footer"
			class="feature-demo__speed-footer"
			role="region"
			aria-label="Playback Control demo"
			tabindex="0"
		>
			<PlaybackPanel
				class="speed-demo__playback"
				:media-playback-enabled="playing"
				:media-playback-rate="mediaPlayback.rate"
				:page-advance-beat-sync="advanceBeats ?? allowedPageAdvanceBeats[1]"
				:allowed-page-advance-beats="allowedPageAdvanceBeats"
				:page-autoplay-enabled="advanceBeats !== null"
				:disabled="!canAnimate"
				:page-advance-disabled="!canAnimate"
				@stop-media-playback="updatePlayback(false)"
				@update-media-playback-rate="updatePlayback(true, $event)"
				@update-page-advance="updatePageAdvance"
				@stop-page-autoplay="advanceBeats = null"
			/>
			<div class="speed-demo__launcher">
				<PageLauncherPanel
					gesture-scope="website-speed-control"
					active
					:minimum-columns="maxLauncherPages"
					:rows="rows"
					:active-target="target"
					:editor-target="null"
					@launch="launch"
					@open-for-editing="launch"
				/>
			</div>
			<section
				class="speed-demo__monitor"
				aria-label="Playback Control preview"
			>
				<ControlPanelHeader
					title="Preview"
					:value="`${set.label} · Page ${page.number}`"
				/>
				<div class="speed-demo__image">
					<Suspense v-if="running">
						<ViewerPreview
							aspect-ratio="4:3"
							:media="page.items"
							:layout="layout"
							:clock="clock"
							:media-playback="mediaPlayback"
						/>
						<template #fallback>
							<DemoPagePreview
								:page="page"
								:animated="false"
							/>
						</template>
					</Suspense>
					<DemoPagePreview
						v-else
						:page="page"
						:animated="false"
					/>
				</div>
			</section>
		</div>
	</div>
</template>
