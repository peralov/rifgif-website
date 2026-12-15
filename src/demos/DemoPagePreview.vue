<script setup lang="ts">
import type { DemoPage } from "../fixtures/page-advance";
import DemoImage from "./DemoImage.vue";

defineProps<{ page: DemoPage; animated: boolean }>();
</script>

<template>
	<div
		v-if="page.preview"
		class="feature-demo__page-composition"
		:data-placement-count="page.items.length"
	>
		<DemoImage :media="page.preview" :animated="animated" />
	</div>
	<div
		v-else
		class="feature-demo__page-composition"
		:data-placement-count="page.items.length"
		:style="{
			gridTemplateColumns: `repeat(${page.layout.columns}, minmax(0, 1fr))`,
			gridTemplateRows: `repeat(${page.layout.rows}, minmax(0, 1fr))`,
		}"
	>
		<DemoImage
			v-for="(placement, index) in page.layout.placements"
			:key="placement.id"
			:media="page.items[index]!"
			:alt="page.items.indexOf(page.items[index]!) === index ? undefined : ''"
			:animated="animated"
			:style="{
				gridColumn: `${placement.x + 1} / span ${placement.width}`,
				gridRow: `${placement.y + 1} / span ${placement.height}`,
			}"
		/>
	</div>
</template>
