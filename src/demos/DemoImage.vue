<script setup lang="ts">
import { ref, watch } from "vue";

import type { DemoMedia } from "../fixtures/demo-media";

const props = defineProps<{ media: DemoMedia; alt?: string; animated?: boolean }>();
const showPoster = ref(false);
const unavailable = ref(false);

watch(
	() => props.media.id,
	() => {
		showPoster.value = false;
		unavailable.value = false;
	},
);

function fallback(event: Event): void {
	const image = event.currentTarget as HTMLImageElement;
	if (!props.animated || showPoster.value || image.currentSrc === image.src) {
		unavailable.value = true;
	} else {
		showPoster.value = true;
	}
}
</script>

<template>
	<picture
		v-if="!unavailable"
		class="feature-demo__image"
	>
		<source
			v-if="animated && !showPoster"
			media="(prefers-reduced-motion: no-preference)"
			:srcset="media.url"
		/>
		<img
			loading="lazy"
			decoding="async"
			:width="media.width"
			:height="media.height"
			:src="media.poster"
			:alt="alt ?? media.alt"
			@error="fallback"
		/>
	</picture>
	<span
		v-else
		class="feature-demo__image feature-demo__image--unavailable"
		:aria-label="alt ?? media.alt"
		>Preview unavailable</span
	>
</template>
