<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, useTemplateRef } from "vue";

import { collectionMedia } from "../fixtures/collections";
import { FrameSelectionPanel, type FrameRange } from "../studio-ui/frame-selection";
import DemoImage from "./DemoImage.vue";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const sample = collectionMedia("animations", "adventuretime2.gif");
const media = [sample];
const frameCount = 16;
const clock = { bpm: 120, originAt: Date.now() };
const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");

const includedFrames = shallowRef<readonly FrameRange[]>();
const inspectedFrame = shallowRef<number | null>(null);
const stillFrame = computed(
	() => inspectedFrame.value ?? (canAnimate.value ? null : (includedFrames.value?.[0]?.start ?? null)),
);
const previewFrames = computed(() => {
	const frame = stillFrame.value;
	return frame === null ? includedFrames.value : [{ start: frame, end: frame + 1 }];
});
const showViewer = computed(() => inView.value && (canAnimate.value || stillFrame.value !== null));

function updateFrames(frames: readonly FrameRange[] | undefined): void {
	includedFrames.value = frames;
	inspectedFrame.value = null;
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__panel feature-demo__frame-editor"
	>
		<div
			class="feature-demo__frame-preview"
			role="img"
			aria-label="Adventure Time frame selection preview"
		>
			<Suspense v-if="showViewer">
				<ViewerPreview
					aspect-ratio="16:9"
					:media="media"
					:frames="previewFrames"
					:clock="clock"
				/>
				<template #fallback>
					<DemoImage
						alt=""
						:media="sample"
					/>
				</template>
			</Suspense>
			<DemoImage
				v-else
				alt=""
				:media="sample"
			/>
		</div>
		<section
			class="inspector-panel feature-demo__item-inspector"
			aria-label="Item Inspector"
		>
			<div class="inspector-panel__summary">
				<div class="feature-demo__inspector-thumbnail">
					<DemoImage
						alt=""
						:media="sample"
					/>
				</div>
				<div class="feature-demo__inspector-details">
					<h3>Adventure Time</h3>
					<p>Page 4 · Placement 4</p>
					<p>{{ sample.width }} × {{ sample.height }} · GIF</p>
				</div>
			</div>
			<FrameSelectionPanel
				:frame-count="frameCount"
				:included-frame-ranges="includedFrames"
				:disabled="false"
				@change="updateFrames"
				@preview="inspectedFrame = $event"
			/>
		</section>
	</div>
</template>
