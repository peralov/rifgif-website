<script setup lang="ts">
import { defineAsyncComponent, shallowRef, useTemplateRef } from "vue";

import { effectsMedia } from "../fixtures/page-advance";
import type { ViewerEffectsPlayback } from "../studio-ui/effects";
import DemoImage from "./DemoImage.vue";
import EffectsTimelinePanel from "./EffectsTimelinePanel.vue";
import { useDemoPlayback } from "./useDemoPlayback";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const media = [effectsMedia];
const clock = { bpm: 120, originAt: Date.now() };
const host = useTemplateRef("host");
const { canUseViewer, running, animateImage } = useDemoPlayback(host);
const effectsPlayback = shallowRef<ViewerEffectsPlayback>();
</script>

<template>
	<div
		ref="host"
		class="feature-demo__panel feature-demo__effects-demo"
	>
		<div class="feature-demo__effect-media">
			<Suspense v-if="running">
				<ViewerPreview
					:media="media"
					:aspect-ratio="effectsMedia.aspectRatio"
					:clock="clock"
					:effects-playback="effectsPlayback"
				/>
				<template #fallback>
					<DemoImage :media="effectsMedia" />
				</template>
			</Suspense>
			<DemoImage
				v-else
				:media="effectsMedia"
				:animated="animateImage"
			/>
		</div>
		<EffectsTimelinePanel
			v-if="canUseViewer"
			:clock="clock"
			:running="running"
			@playback="effectsPlayback = $event"
		/>
	</div>
</template>
