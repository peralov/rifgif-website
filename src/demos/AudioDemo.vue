<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";

import {
	AUDIO_BANDS,
	AudioFrequencyPanel,
	AudioHitPattern,
	ControlPanelHeader,
	DEFAULT_SELECTED_BAND_IDS,
	type AudioBandId,
	type DetectedBeat,
} from "../studio-ui/audio";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const bpm = 120;
const stepMs = 60_000 / bpm / 2;
const pattern: Readonly<Record<AudioBandId, readonly number[]>> = {
	0: [],
	1: [0, 4],
	2: [2, 5],
	3: [2, 6],
	4: [0, 1, 2, 3, 4, 5, 6, 7],
};
const thresholds = new Float32Array([0, 0.62, 0.47, 0.56, 0.35]);
const hits: DetectedBeat[] = Array.from({ length: 4 }, (_, bar) =>
	AUDIO_BANDS.flatMap(({ id }) => pattern[id].map((step) => ({ bandId: id, time: (bar * 8 + step) * stepMs }))),
)
	.flat()
	.map((hit, id) => ({ ...hit, id }));

const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const running = ref(true);
const time = ref(1_500);
const selectedBands = ref<readonly AudioBandId[]>(DEFAULT_SELECTED_BAND_IDS);
const activeHits = computed(() =>
	hits.filter((hit) => hit.time <= time.value && selectedBands.value.includes(hit.bandId)),
);
const phases = computed(() =>
	AUDIO_BANDS.map(({ id }) => {
		const barMs = stepMs * 8;
		const phase = time.value % barMs;
		return Math.min(barMs, ...pattern[id].map((step) => (phase - step * stepMs + barMs) % barMs));
	}),
);
const levels = computed(() =>
	Float32Array.from(phases.value, (phase, index) => {
		const peak = (thresholds[index] ?? 0) + 0.25;
		return 0.08 + peak * Math.exp(-phase / (index === 4 ? 65 : 135));
	}),
);
const activeBands = computed(() => phases.value.map((phase) => phase < 100));
const playing = computed(() => inView.value && canAnimate.value && running.value);

watch(playing, (animate, _old, onCleanup) => {
	if (!animate) {
		return;
	}
	const start = Date.now() - time.value;
	const interval = window.setInterval(() => {
		time.value = (Date.now() - start) % (32 * stepMs);
	}, 80);
	onCleanup(() => window.clearInterval(interval));
});

function toggleBand(id: AudioBandId): void {
	selectedBands.value = selectedBands.value.includes(id)
		? selectedBands.value.filter((band) => band !== id)
		: [...selectedBands.value, id];
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__analyser"
	>
		<div class="feature-demo__panel">
			<AudioFrequencyPanel
				:bands="AUDIO_BANDS"
				:active-bands="activeBands"
				:is-running="playing"
				:levels="levels"
				:thresholds="thresholds"
				:selected-band-ids="selectedBands"
				@toggle-band="toggleBand"
			/>
		</div>
		<div class="feature-demo__panel">
			<ControlPanelHeader
				title="Tempo estimation"
				:value="`${selectedBands.length} bands`"
			>
				<template
					v-if="canAnimate"
					#action
				>
					<button
						class="feature-demo__action"
						type="button"
						@click="running = !running"
					>
						{{ running ? "Pause sample" : "Play sample" }}
					</button>
				</template>
			</ControlPanelHeader>
			<p class="feature-demo__estimate">{{ selectedBands.length ? bpm : "—" }} <small>BPM</small></p>
			<AudioHitPattern
				:beats="activeHits"
				:bpm="bpm"
				:origin-at="0"
			/>
		</div>
	</div>
</template>
