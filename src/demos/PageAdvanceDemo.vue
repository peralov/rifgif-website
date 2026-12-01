<script setup lang="ts">
import { computed, defineAsyncComponent, shallowRef, useTemplateRef } from "vue";

import { livePageLayouts } from "../fixtures/layouts";
import { createDemoLauncherRows, demoSets, type DemoSet } from "../fixtures/page-advance";
import { PageLauncherPanel } from "../studio-ui/page-advance";

import DemoPagePreview from "./DemoPagePreview.vue";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const ViewerPreview = defineAsyncComponent(() => import("./ViewerPreview.vue"));
const clock = { bpm: 120, originAt: Date.now() };
const rows = createDemoLauncherRows(demoSets);

type DemoPage = DemoSet["pages"][number];

const surface = useTemplateRef<HTMLElement>("surface");
const inView = useDemoVisibility(surface);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const running = computed(() => inView.value && canAnimate.value);
const active = shallowRef<{ set: DemoSet; page: DemoPage }>({ set: demoSets[0], page: demoSets[0].pages[0] });
const target = computed(() => ({ projectSetId: active.value.set.id, pageId: active.value.page.id }));

const layout = computed(() => active.value.page.layout ?? livePageLayouts[active.value.page.items.length - 1]);

function launch({ projectSetId, pageId }: { projectSetId: string; pageId: string }): void {
	const set = demoSets.find(({ id }) => id === projectSetId);
	const page = set?.pages.find(({ id }) => id === pageId);
	if (set && page && active.value.page !== page) {
		active.value = { set, page };
	}
}
</script>

<template>
	<div
		ref="surface"
		class="page-advance-demo__surface"
	>
		<div class="page-advance-demo__image">
			<Suspense v-if="running">
				<ViewerPreview
					aspect-ratio="4:3"
					:media="active.page.items"
					:layout="layout"
					:clock="clock"
				/>
				<template #fallback>
					<DemoPagePreview
						:page="active.page"
						:animated="false"
					/>
				</template>
			</Suspense>
			<DemoPagePreview
				v-else
				:page="active.page"
				:animated="false"
			/>
		</div>
	</div>
	<Teleport to="#live-visuals-launch-pads">
		<div class="page-advance-demo__launcher">
			<PageLauncherPanel
				gesture-scope="website-page-advance"
				active
				:minimum-columns="1"
				:rows="rows"
				:active-target="target"
				:editor-target="null"
				@launch="launch"
				@open-for-editing="launch"
			/>
		</div>
	</Teleport>
</template>
