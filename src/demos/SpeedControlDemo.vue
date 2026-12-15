<script setup lang="ts">
import { defineAsyncComponent, useTemplateRef } from "vue";

import { demoSets } from "../fixtures/page-advance";
import { BeatClockControls, ControlPanelHeader, PageLauncherPanel, PlaybackPanel } from "../studio-ui/page-advance";
import DemoPagePreview from "./DemoPagePreview.vue";
import MobilePlaybackDemo from "./MobilePlaybackDemo.vue";
import { useDemoPlayback } from "./useDemoPlayback";
import { usePerformanceDemo } from "./usePerformanceDemo";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const maxLauncherPages = 4;
const footer = useTemplateRef("footer");
const { canAnimate, canUseViewer, running } = useDemoPlayback(footer);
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
} = usePerformanceDemo(demoSets, { set: demoSets[1] }, running);
</script>

<template>
	<div>
		<section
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
		</section>
		<div
			ref="footer"
			class="feature-demo__speed-footer"
			:class="{ 'feature-demo__speed-footer--native': !canUseViewer }"
			role="region"
			aria-label="Playback Control demo"
			tabindex="0"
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
			<div class="speed-demo__launcher">
				<PageLauncherPanel
					gesture-scope="website-speed-control"
					active
					:minimum-columns="maxLauncherPages"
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
			<MobilePlaybackDemo v-if="!canUseViewer" :set="set" :page="page" />
			<section
				v-else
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
							:timing="page.timing"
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
