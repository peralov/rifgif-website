<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, useTemplateRef } from "vue";

import { demoSets } from "../fixtures/page-advance";
import type { ViewerEffectsPlayback } from "../studio-ui/effects";
import { BeatClockControls, PageLauncherPanel, PlaybackPanel } from "../studio-ui/page-advance";
import DemoPagePreview from "./DemoPagePreview.vue";
import MobilePlaybackDemo from "./MobilePlaybackDemo.vue";
import EffectsTimelinePanel from "./EffectsTimelinePanel.vue";
import { useDemoPlayback } from "./useDemoPlayback";
import { usePerformanceDemo } from "./usePerformanceDemo";
import { useSetImagePreload } from "./useSetImagePreload";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const studio = useTemplateRef("studio");
const { canAnimate, canUseViewer, running } = useDemoPlayback(studio);
const effectsPlayback = shallowRef<ViewerEffectsPlayback>();
const viewerReady = shallowRef(false);
const openingPages = demoSets
	.flatMap((set) => set.pages.map((page) => ({ set, page })));
const opening = openingPages[Math.floor(Math.random() * openingPages.length)]!;
const openingIndex = opening.set.pages.indexOf(opening.page);
const preloadPages = [
	...opening.set.pages.slice(openingIndex + 1),
	...opening.set.pages.slice(0, openingIndex + 1),
	...demoSets.filter((set) => set !== opening.set).flatMap((set) => set.pages),
];
useSetImagePreload(preloadPages, canUseViewer, canAnimate);

const {
	rows,
	set,
	page,
	target,
	pendingTarget,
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
	releaseLaunch,
	handleTempoKey,
} = usePerformanceDemo(demoSets, { ...opening, advanceBeats: 2 }, computed(() => running.value && viewerReady.value));
</script>

<template>
	<div
		ref="studio"
		class="home-studio"
	>
		<MobilePlaybackDemo v-if="!canUseViewer" :set="set" :page="page" />
		<div v-else class="home-studio__preview">
			<Suspense
				v-if="running"
				@pending="viewerReady = false"
				@resolve="viewerReady = true"
			>
				<ViewerPreview
					aspect-ratio="4:3"
					:media="page.items"
					:timing="page.timing"
					:layout="layout"
					:clock="clock"
					:media-playback="mediaPlayback"
					:effects-playback="effectsPlayback"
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
		<div
			v-if="canUseViewer"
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
		</div>
		<section
			class="home-studio__deck"
			aria-label="Control deck"
		>
			<PlaybackPanel
				v-if="canUseViewer"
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
			<div class="home-studio__launcher">
				<PageLauncherPanel
					gesture-scope="website-home-studio"
					active
					:minimum-columns="1"
					:rows="rows"
					:active-target="target"
					:pending-target="pendingTarget"
					pulse-pending
					:editor-target="null"
					@launch="launch"
					@release="releaseLaunch"
					@open-for-editing="launch"
				/>
			</div>
			<EffectsTimelinePanel
				v-if="canUseViewer"
				odd-steps-only
				:clock="clock"
				:running="running"
				@playback="effectsPlayback = $event"
			/>
		</section>
	</div>
</template>
