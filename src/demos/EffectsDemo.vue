<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from "vue";

import { effectPresets } from "../fixtures/effects";
import { effectsMedia } from "../fixtures/page-advance";
import {
	isViewerEffectPresetId,
	OptionButtonGroup,
	VIEWER_EFFECTS,
	VIEWER_EFFECT_PRESET_IDS,
	VIEWER_EFFECT_STEP_COUNT,
	type ProjectViewerEffectPatterns,
	type ViewerEffectPresetId,
} from "../studio-ui/effects";
import DemoLoop from "./DemoLoop.vue";
import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

const host = useTemplateRef("host");
const inView = useDemoVisibility(host);
const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
const preset = shallowRef<ViewerEffectPresetId>(1);
const presetOptions = VIEWER_EFFECT_PRESET_IDS.map((id) => ({
	value: id,
	label: `FX${id}`,
	helpDescription: effectPresets[id].label,
}));
const patterns = computed<ProjectViewerEffectPatterns>(() => effectPresets[preset.value].patterns);

function selectPreset(id: string | number): void {
	if (isViewerEffectPresetId(id)) preset.value = id;
}
</script>

<template>
	<div
		ref="host"
		class="feature-demo__panel feature-demo__effects-demo"
	>
		<div class="feature-demo__effect-media">
			<DemoLoop
				:src="`/_site/media/previews/fx${preset}.mp4`"
				:poster="effectsMedia.poster"
				:label="`${effectsMedia.alt} · ${effectPresets[preset].label}`"
				:playing="inView && canAnimate"
			/>
		</div>
		<div class="feature-demo__effects feature-demo__effects--presets effect-controls">
			<OptionButtonGroup
				class="feature-demo__preset-options"
				group-label="Effect presets"
				:options="presetOptions"
				:value="preset"
				:disabled="false"
				@select="selectPreset"
			/>
			<div
				class="feature-demo__timeline feature-demo__timeline--read-only"
				aria-hidden="true"
			>
				<div class="feature-demo__timeline-row feature-demo__timeline-markers">
					<span v-for="step in VIEWER_EFFECT_STEP_COUNT" :key="step">
						{{ (step - 1) % 4 === 0 ? step : "" }}
					</span>
				</div>
				<div
					v-for="effect in VIEWER_EFFECTS"
					:key="effect.type"
					class="feature-demo__timeline-row"
					:data-effect="effect.type"
				>
					<span class="effect-controls__label">{{ effect.label }}</span>
					<span
						v-for="step in VIEWER_EFFECT_STEP_COUNT"
						:key="step"
						class="feature-demo__timeline-cell"
						:class="{ 'feature-demo__timeline-cell--saved': patterns[effect.type]?.steps.includes(step - 1) }"
					/>
				</div>
			</div>
		</div>
	</div>
</template>
