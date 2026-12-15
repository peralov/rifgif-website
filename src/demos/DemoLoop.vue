<script setup lang="ts">
import { useTemplateRef, watch } from "vue";

const props = withDefaults(defineProps<{
	src: string;
	poster: string;
	label: string;
	playing: boolean;
	rate?: number;
}>(), { rate: 1 });

const video = useTemplateRef("video");

function syncPlayback(): void {
	const element = video.value;
	if (!element) return;
	element.playbackRate = props.rate;
	if (props.playing) {
		void element.play().catch(() => {
			// Changing sources or pausing can interrupt a pending play request.
		});
	} else {
		element.pause();
	}
}

watch([video, () => props.src, () => props.playing, () => props.rate], syncPlayback, { flush: "post" });
</script>

<template>
	<video
		ref="video"
		class="feature-demo__loop"
		:src="src"
		:poster="poster"
		:aria-label="label"
		role="img"
		preload="none"
		loop
		muted
		playsinline
		disablepictureinpicture
		@loadedmetadata="syncPlayback"
	/>
</template>
