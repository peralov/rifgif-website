<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from "vue";

import type { DemoPage, DemoSet } from "../fixtures/page-advance";
import MetronomeIndicator from "@/features/playback-controls/ui/MetronomeIndicator.vue";
import { OptionButtonGroup } from "../studio-ui/beat-sync";
import DemoLoop from "./DemoLoop.vue";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const props = defineProps<{ set: DemoSet; page: DemoPage }>();
const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const tempo = shallowRef(90);
const beatOriginAt = shallowRef(Date.now());

function selectTempo(value: number): void {
	tempo.value = value;
	beatOriginAt.value = Date.now();
}
const speed = shallowRef<number>();
const transport = computed(() => speed.value ?? (canAnimate.value ? 1 : 0));
const playing = computed(() => inView.value && transport.value > 0);
const clip = computed(() => `/_site/media/previews/${props.set.id}-${props.page.number}`);
const tempos = [60, 90, 120];
const speeds = [
	{ value: 0, label: "Stop", displayLabel: "■" },
	{ value: 0.5, label: "Half speed", displayLabel: "1/2" },
	{ value: 1, label: "Play", displayLabel: "▶" },
	{ value: 2, label: "Double speed", displayLabel: "×2" },
];
</script>

<template>
	<section
		ref="host"
		class="feature-demo__mobile-playback"
		aria-label="Mobile playback preview"
	>
		<DemoLoop
			:src="`${clip}.mp4`"
			:poster="`${clip}.webp`"
			:label="`${set.label} · Page ${page.number}`"
			:playing="playing"
			:rate="(tempo / 90) * (transport || 1)"
		/>
		<div class="speed-demo__tempo">
			<div class="feature-demo__mobile-tempos" role="group" aria-label="Tempo">
				<MetronomeIndicator
					class="feature-demo__mobile-metronome"
					:speed="tempo"
					:beat-origin-at="beatOriginAt"
					:disabled="!inView || !canAnimate"
					:show-label="false"
				/>
				<button
					v-for="preset in tempos"
					:key="preset"
					type="button"
					class="beat-clock-controls__action"
					:aria-pressed="tempo === preset"
					@click="selectTempo(preset)"
				>
					{{ preset }} BPM
				</button>
			</div>
		</div>
		<div class="feature-demo__mobile-transport">
			<OptionButtonGroup
				group-label="Playback controls"
				:options="speeds"
				:value="transport"
				:disabled="false"
				@select="speed = Number($event)"
			/>
		</div>
	</section>
</template>
