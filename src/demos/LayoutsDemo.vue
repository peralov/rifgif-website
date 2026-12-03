<script setup lang="ts">
import { shallowRef, useTemplateRef } from "vue";

import { collectionMedia } from "../fixtures/collections";
import DemoImage from "./DemoImage.vue";
import { demoLayouts } from "../fixtures/layouts";
import { getAspectRatioValue, LayoutPickerPanel, type Layout } from "../studio-ui/layouts";

import { useDemoVisibility } from "./useDemoVisibility";

const preview = useTemplateRef("preview");
const inView = useDemoVisibility(preview);

const fluid = collectionMedia("3d", "3dfluid.webp");
const balls = collectionMedia("3d", "3dballs.webp");
const bodies = collectionMedia("3d", "3dbodies.webp");
const placementMedia = [fluid, balls, bodies, fluid] as const;

const active = shallowRef<Layout>(demoLayouts[0]);

function selectLayout(id: string): void {
	const layout = demoLayouts.find((choice) => choice.id === id);
	if (layout) {
		active.value = layout;
	}
}
</script>

<template>
	<figure
		ref="preview"
		class="feature-demo__layout"
	>
		<div class="feature-demo__layout-viewer">
			<div
				class="feature-demo__layout-frame"
				aria-hidden="true"
				:style="{
					'--layout-ratio': getAspectRatioValue(active.aspectRatio),
					gridTemplateColumns: `repeat(${active.columns}, minmax(0, 1fr))`,
					gridTemplateRows: `repeat(${active.rows}, minmax(0, 1fr))`,
				}"
			>
				<span
					v-for="(placement, index) in active.placements"
					:key="placement.id"
					:style="{
						gridColumn: `${placement.x + 1} / span ${placement.width}`,
						gridRow: `${placement.y + 1} / span ${placement.height}`,
						zIndex: placement.zIndex,
					}"
				>
					<DemoImage
						alt=""
						:media="placementMedia[index] ?? placementMedia[0]"
						:animated="inView"
					/>
				</span>
			</div>
		</div>
		<figcaption aria-live="polite">
			{{ active.name }} · {{ active.aspectRatio }} · {{ active.placements.length }}
			{{ active.placements.length === 1 ? "placement" : "placements" }}
		</figcaption>
	</figure>
	<LayoutPickerPanel
		class="feature-demo__layout-picker"
		project-set-label="Sample Set"
		:layouts="demoLayouts"
		:selected-layout-id="active.id"
		:editing="false"
		:disabled="false"
		@select="selectLayout"
	/>
</template>
