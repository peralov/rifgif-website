<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from "vue";

import { createDemoLauncherRows, demoSets, type DemoSet } from "../fixtures/page-advance";
import { PageLauncherPanel } from "../studio-ui/page-advance";
import { IndicatorLight, TabStripHeader } from "../studio-ui/set-tabs";
import DemoPagePreview from "./DemoPagePreview.vue";
import { useDemoVisibility } from "./useDemoVisibility";

const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const tabStrip = useTemplateRef("tabStrip");
const rows = createDemoLauncherRows(demoSets);
const activeIndex = shallowRef(0);
const selectedPages = shallowRef<Partial<Record<(typeof demoSets)[number]["id"], number>>>({});
const activeSet = computed(() => demoSets[activeIndex.value] ?? demoSets[0]);
const activePage = computed(() => {
	const { id, pages } = activeSet.value;
	return pages.find(({ number }) => number === selectedPages.value[id]) ?? pages[0];
});
const target = computed(() => ({ projectSetId: activeSet.value.id, pageId: activePage.value.id }));

function selectPage(number: number): void {
	selectedPages.value = { ...selectedPages.value, [activeSet.value.id]: number };
}

function launch({ projectSetId, pageId }: { projectSetId: string; pageId: string }): void {
	const setIndex = demoSets.findIndex(({ id }) => id === projectSetId);
	const set: DemoSet | undefined = demoSets[setIndex];
	const page = set?.pages.find(({ id }) => id === pageId);
	if (page) {
		activeIndex.value = setIndex;
		selectPage(page.number);
	}
}

async function handleTabKey(event: KeyboardEvent): Promise<void> {
	const count = demoSets.length;
	const index = activeIndex.value;
	const nextIndex = (
		{
			ArrowLeft: (index + count - 1) % count,
			ArrowRight: (index + 1) % count,
			Home: 0,
			End: count - 1,
		} as Record<string, number>
	)[event.key];
	if (nextIndex === undefined) {
		return;
	}
	event.preventDefault();
	activeIndex.value = nextIndex;
	await nextTick();
	tabStrip.value?.scroller?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__set-editor"
	>
		<TabStripHeader
			ref="tabStrip"
			class="feature-demo__set-tabs"
			label="Sample Sets"
			@keydown="handleTabKey"
		>
			<button
				v-for="(set, index) in demoSets"
				:id="`site-set-tab-${set.id}`"
				:key="set.id"
				class="feature-demo__tab"
				role="tab"
				type="button"
				:aria-selected="activeIndex === index"
				:aria-controls="`site-set-panel-${set.id}`"
				:tabindex="activeIndex === index ? 0 : -1"
				@click="activeIndex = index"
			>
				{{ set.label }}
				<IndicatorLight
					class="feature-demo__set-status"
					aria-hidden="true"
					:state="activeIndex === index ? 'live' : 'inactive'"
				/>
			</button>
		</TabStripHeader>
		<div
			v-for="set in demoSets"
			:id="`site-set-panel-${set.id}`"
			:key="set.id"
			role="tabpanel"
			tabindex="0"
			:aria-labelledby="`site-set-tab-${set.id}`"
			:hidden="activeSet.id !== set.id"
		>
			<template v-if="activeSet.id === set.id">
				<div class="feature-demo__set-preview">
					<DemoPagePreview
						:key="activePage.id"
						:page="activePage"
						:animated="inView"
					/>
				</div>
				<nav
					class="feature-demo__set-pages"
					:aria-label="`${set.label} Pages`"
				>
					<button
						v-for="page in set.pages"
						:key="page.id"
						class="feature-demo__set-page"
						type="button"
						:aria-label="`Page ${page.number}`"
						:aria-current="activePage.number === page.number ? 'step' : undefined"
						@click="selectPage(page.number)"
					>
						{{ page.number }}
					</button>
				</nav>
			</template>
		</div>
	</div>
	<Teleport to="#live-sets-launch-pads">
		<div class="live-sets__launcher">
			<PageLauncherPanel
				gesture-scope="website-live-sets"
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
