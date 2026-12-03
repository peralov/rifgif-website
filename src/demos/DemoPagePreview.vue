<script setup lang="ts">
import type { DemoPage } from "../fixtures/page-advance";
import DemoImage from "./DemoImage.vue";

defineProps<{ page: DemoPage; animated: boolean }>();
</script>

<template>
	<div
		class="feature-demo__page-composition"
		:data-placement-count="page.items.length"
		:style="
			page.layout && {
				gridTemplateColumns: `repeat(${page.layout.columns}, minmax(0, 1fr))`,
				gridTemplateRows: `repeat(${page.layout.rows}, minmax(0, 1fr))`,
			}
		"
	>
		<DemoImage
			v-for="(item, index) in page.items"
			:key="`${item.id}-${index}`"
			:media="item"
			:alt="index > 0 && item.id === page.items[0].id ? '' : undefined"
			:animated="animated"
		/>
	</div>
</template>
