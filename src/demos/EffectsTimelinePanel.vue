<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from "vue";

import { effectPresets } from "../fixtures/effects";
import {
	EffectPresetPanel,
	getEffectTick,
	getViewerEffectStepIndex,
	paintViewerEffectSteps,
	setViewerEffectCues,
	useEffectHold,
	VIEWER_EFFECT_PRESET_IDS,
	VIEWER_EFFECT_STEP_COUNT,
	VIEWER_EFFECTS,
	type BeatClock,
	type ProjectViewerEffectPatterns,
	type ViewerEffectPresetId,
	type ViewerEffectsPlayback,
	type ViewerEffectType,
} from "../studio-ui/effects";

const props = defineProps<{ clock: BeatClock; running: boolean }>();
const emit = defineEmits<{ playback: [value: ViewerEffectsPlayback] }>();
const timeline = useTemplateRef("timeline");
const preset = shallowRef<ViewerEffectPresetId>(1);
const playhead = shallowRef(0);
const edits = shallowRef<Partial<Record<ViewerEffectPresetId, ProjectViewerEffectPatterns>>>({});
const patterns = computed<ProjectViewerEffectPatterns>(
	() => edits.value[preset.value] ?? effectPresets[preset.value].patterns,
);
type LiveTrigger = {
	startedAt: number;
	releasedAt?: number;
	completed?: boolean;
};

const live = shallowRef<Partial<Record<ViewerEffectType, LiveTrigger>>>({});
// Keep Flash at no more than one pulse per beat, including live triggers.
const stepsPerBeat = 4;
const flashBeatSteps = [0, 4, 8, 12];

function triggerTick(effect: ViewerEffectType, now: number): number {
	const nextTick = getEffectTick(props.clock, now) + 1;
	return effect === "flashEffect" ? Math.ceil(nextTick / stepsPerBeat) * stepsPerBeat : nextTick;
}

const effectsPlayback = computed<ViewerEffectsPlayback>(() => {
	const { clock } = props;
	const next: { -readonly [Effect in keyof ViewerEffectsPlayback]: ViewerEffectsPlayback[Effect] } = {};
	for (const { type } of VIEWER_EFFECTS) {
		const pattern = patterns.value[type];
		const trigger = live.value[type];
		if (type === "brakeEffect") {
			if (pattern?.steps.length || trigger) {
				next.brakeEffect = {
					clock,
					programmed: pattern?.steps.length ? [{ tick: 0, steps: pattern.steps }] : undefined,
					override: trigger && {
						startedAt: trigger.startedAt,
						mediaAtStart: trigger.startedAt,
						startRate: 1,
						releasedAt: trigger.releasedAt,
					},
				};
			}
			continue;
		}

		const schedule = pattern?.steps.length ? setViewerEffectCues(undefined, clock, 0, { pattern }) : undefined;
		if (!trigger) {
			next[type] = schedule;
			continue;
		}

		const startTick = triggerTick(type, trigger.startedAt);
		const endTick = trigger.releasedAt === undefined ? undefined : triggerTick(type, trigger.releasedAt);
		if (endTick === startTick) {
			if (trigger.completed) {
				const started = setViewerEffectCues(schedule, clock, startTick, { held: true });
				next[type] = setViewerEffectCues(started, clock, startTick, { held: false, completed: true });
			} else {
				next[type] = schedule;
			}
			continue;
		}

		const started =
			type === "flashEffect"
				? setViewerEffectCues(schedule, clock, startTick, { pattern: { ...pattern, steps: flashBeatSteps } })
				: setViewerEffectCues(schedule, clock, startTick, { held: true });
		next[type] =
			endTick === undefined
				? started
				: setViewerEffectCues(started, clock, endTick, { held: false, pattern: pattern ?? null });
	}
	return next;
});

function updateTrigger(effect: ViewerEffectType, held: boolean, completed: boolean): void {
	const previous = live.value[effect];
	if (held) {
		live.value = { ...live.value, [effect]: { startedAt: Date.now() } };
	} else if (previous && previous.releasedAt === undefined) {
		live.value = { ...live.value, [effect]: { ...previous, releasedAt: Date.now(), completed } };
	}
}

const { held, startPointer, movePointer, finishPointer, startButtonKey, stopButtonKey, releaseButtonKeys } =
	useEffectHold({
		container: () => timeline.value,
		active: () => props.running,
		disabled: () => !props.running,
		presetId: () => preset.value,
		clock: () => props.clock,
		change: updateTrigger,
		shortcuts: false,
	});

function toggleStep(effect: ViewerEffectType, step: number): void {
	const enabled = !patterns.value[effect]?.steps.includes(step);
	edits.value = {
		...edits.value,
		[preset.value]: paintViewerEffectSteps(patterns.value, { type: "paintSteps", effect, steps: [step], enabled }),
	};
}

function activateFromAssistiveTechnology(event: MouseEvent, effect: ViewerEffectType): void {
	if (event.detail === 0 && props.running && !held.value.has(effect)) {
		const now = Date.now();
		live.value = { ...live.value, [effect]: { startedAt: now, releasedAt: now, completed: true } };
	}
}

watch(
	() => props.clock,
	() => {
		live.value = {};
	},
);
watch(effectsPlayback, (playback) => emit("playback", playback), { immediate: true });

watch(
	[() => props.running, () => props.clock],
	([animate, clock], _old, onCleanup) => {
		if (!animate) {
			return;
		}
		const tick = () => {
			playhead.value = getViewerEffectStepIndex(clock, Date.now());
		};
		tick();
		const timer = window.setInterval(tick, 60);
		onCleanup(() => window.clearInterval(timer));
	},
	{ immediate: true },
);
</script>

<template>
	<div class="feature-demo__effects effect-controls">
		<p
			class="feature-demo__preset-status"
			aria-live="polite"
		>
			Preset {{ preset }} · {{ effectPresets[preset].label }}
		</p>
		<EffectPresetPanel
			:active-preset-id="preset"
			:populated-preset-ids="VIEWER_EFFECT_PRESET_IDS"
			:disabled="false"
			@select="preset = $event"
		/>
		<div
			ref="timeline"
			class="feature-demo__timeline"
			role="group"
			aria-label="Effect keyframes"
			@pointermove="movePointer"
			@lostpointercapture="finishPointer"
		>
			<div
				class="feature-demo__timeline-row feature-demo__timeline-markers"
				aria-hidden="true"
			>
				<span
					v-for="step in VIEWER_EFFECT_STEP_COUNT"
					:key="step"
				>
					{{ (step - 1) % stepsPerBeat === 0 ? step : "" }}
				</span>
			</div>
			<div
				v-for="row in VIEWER_EFFECTS"
				:key="row.type"
				class="feature-demo__timeline-row"
				:data-effect="row.type"
			>
				<span class="effect-controls__label">{{ row.label }}</span>
				<button
					class="feature-demo__effect-trigger"
					type="button"
					:disabled="!running"
					:aria-label="`Fire ${row.label}`"
					:title="`Hold to fire ${row.label}`"
					:data-hold-effect="row.type"
					:aria-pressed="held.has(row.type)"
					:data-has-content="Boolean(patterns[row.type]?.steps.length)"
					:aria-description="row.type === 'flashEffect' ? 'Flash fires on whole beats.' : undefined"
					@pointerdown="startPointer($event, row.type)"
					@contextmenu.prevent
					@keydown.enter="startButtonKey($event, row.type)"
					@keydown.space="startButtonKey($event, row.type)"
					@keyup.enter="stopButtonKey"
					@keyup.space="stopButtonKey"
					@blur="releaseButtonKeys"
					@click="activateFromAssistiveTechnology($event, row.type)"
				></button>
				<button
					v-for="step in VIEWER_EFFECT_STEP_COUNT"
					:key="step"
					class="feature-demo__timeline-step"
					type="button"
					:aria-label="`${row.label}, step ${step}`"
					:aria-pressed="patterns[row.type]?.steps.includes(step - 1) ?? false"
					:disabled="row.type === 'flashEffect' && (step - 1) % stepsPerBeat !== 0"
					:class="{
						'feature-demo__timeline-step--saved': patterns[row.type]?.steps.includes(step - 1),
					}"
					@click="toggleStep(row.type, step - 1)"
				></button>
			</div>
			<div
				class="feature-demo__timeline-row feature-demo__timeline-playhead-row"
				aria-hidden="true"
			>
				<span
					v-if="running"
					class="feature-demo__timeline-playhead"
					:style="{ gridColumn: playhead + 3 }"
				></span>
			</div>
		</div>
	</div>
</template>
