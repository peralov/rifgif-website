<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from "vue";

import DemoImage from "./DemoImage.vue";
import { animations, collections } from "../fixtures/collections";
import { LibraryFolderSection } from "../studio-ui/library";

import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const prefix = "project-folder:";
const activeKey = shallowRef(`${prefix}${animations.id}`);
const hoveredMedia = shallowRef<string | undefined>(animations.items[0]?.id);
const selectedMedia = shallowRef<string>();
const playingMedia = computed(() =>
	inView.value && canAnimate.value ? (hoveredMedia.value ?? selectedMedia.value) : undefined,
);
const folders = collections.map(({ id, label, items }) => ({ id, name: label, count: items.length }));
const activeFolder = computed(() => collections.find(({ id }) => `${prefix}${id}` === activeKey.value));

function selectFolder(key: string): void {
	activeKey.value = key;
	hoveredMedia.value = undefined;
	selectedMedia.value = undefined;
}
function previewOnHover(event: PointerEvent, id: string): void {
	if (event.pointerType !== "touch") {
		hoveredMedia.value = id;
	}
}

function stopHoverPreview(id: string): void {
	if (hoveredMedia.value === id) {
		hoveredMedia.value = undefined;
	}
}

function togglePreview(id: string): void {
	hoveredMedia.value = undefined;
	selectedMedia.value = selectedMedia.value === id ? undefined : id;
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__library"
	>
		<LibraryFolderSection
			:folders="folders"
			:active-key="activeKey"
			:key-prefix="prefix"
			:disabled="false"
			@select="selectFolder"
		/>
		<div class="feature-demo__library-content">
			<h3
				class="feature-demo__subheading"
				aria-live="polite"
			>
				{{ activeFolder?.label }}
			</h3>
			<div
				:key="activeKey"
				class="feature-demo__media-grid feature-demo__library-grid"
				tabindex="0"
				role="region"
				aria-label="Media thumbnails"
			>
				<button
					v-for="item in activeFolder?.items"
					:key="item.id"
					class="feature-demo__media-tile"
					type="button"
					:aria-label="`Preview ${item.alt.toLowerCase()}`"
					:aria-pressed="playingMedia === item.id"
					@pointerenter="previewOnHover($event, item.id)"
					@pointerleave="$event.pointerType !== 'touch' && stopHoverPreview(item.id)"
					@click="togglePreview(item.id)"
				>
					<DemoImage
						alt=""
						:media="item"
						:animated="playingMedia === item.id"
					/>
				</button>
			</div>
		</div>
	</div>
</template>
