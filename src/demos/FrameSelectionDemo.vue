<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, shallowRef, useTemplateRef } from "vue";

import { collectionMedia } from "../fixtures/collections";
import { FrameSelectionPanel, type FrameRange } from "../studio-ui/frame-selection";
import DemoImage from "./DemoImage.vue";
import { useDemoPlayback } from "./useDemoPlayback";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const sample = collectionMedia("animations", "adventuretime2.gif");
const media = [sample];
const frameCount = 16;
const clock = { bpm: 120, originAt: Date.now() };
const host = useTemplateRef("host");
const { inView, canAnimate, canUseViewer, animateImage } = useDemoPlayback(host);

const includedFrames = shallowRef<readonly FrameRange[]>();
const inspectedFrame = shallowRef<number | null>(null);
const nativeFrame = shallowRef<number | null>(null);
const nativeFrameUrl = computed(() =>
	nativeFrame.value === null
		? null
		: `/_site/media/frames/adventuretime2/frame-${String(nativeFrame.value).padStart(2, "0")}.webp`,
);
const stillFrame = computed(
	() => inspectedFrame.value ?? (canAnimate.value ? null : (includedFrames.value?.[0]?.start ?? null)),
);
const previewFrames = computed(() => {
	const frame = stillFrame.value;
	return frame === null ? includedFrames.value : [{ start: frame, end: frame + 1 }];
});
const showViewer = computed(() => canUseViewer.value && inView.value && (canAnimate.value || stillFrame.value !== null));

function updateFrames(frames: readonly FrameRange[] | undefined): void {
	includedFrames.value = frames;
	inspectedFrame.value = null;
}

function showNativeFrame(event: MouseEvent): void {
	if (canUseViewer.value || !(event.target instanceof Element)) {
		return;
	}
	const button = event.target.closest(".frame-selection__part");
	if (button?.parentElement) {
		nativeFrame.value = Array.from(button.parentElement.children).indexOf(button);
	}
}

function resumeNativePlayback(event: Event): void {
	if (nativeFrame.value === null) {
		return;
	}
	const strip = host.value?.querySelector(".frame-selection__strip");
	if (!(event.target instanceof Node) || !strip?.contains(event.target)) {
		nativeFrame.value = null;
	}
}

onMounted(() => {
	document.addEventListener("click", resumeNativePlayback, true);
	document.addEventListener("focusin", resumeNativePlayback);
});

onUnmounted(() => {
	document.removeEventListener("click", resumeNativePlayback, true);
	document.removeEventListener("focusin", resumeNativePlayback);
});
</script>

<template>
	<div
		ref="host"
		class="feature-demo__panel feature-demo__frame-editor"
		:class="{ 'feature-demo__frame-editor--native': !canUseViewer }"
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
			<img
				v-else-if="!canUseViewer && nativeFrameUrl"
				:src="nativeFrameUrl"
				:width="sample.width"
				:height="sample.height"
				alt=""
			/>
			<DemoImage
				v-else
				alt=""
				:media="sample"
				:animated="animateImage"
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
					<p>{{ sample.width }} × {{ sample.height }} · GIF</p>
				</div>
			</div>
			<FrameSelectionPanel
				:frame-count="frameCount"
				:included-frame-ranges="includedFrames"
				:disabled="false"
				@change="updateFrames"
				@preview="inspectedFrame = $event"
				@click="showNativeFrame"
			/>
		</section>
	</div>
</template>
