<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from "vue";

import { collectionMedia } from "../fixtures/collections";
import {
	AnimationExportProgress,
	ExportSettingsPanel,
	getAnimationExportFrameCount,
	getMediaPlaybackRateValue,
	MEDIA_PLAYBACK_RATES,
	type AnimationExportFormat,
	type AnimationExportFrameRate,
	type AnimationExportProgressState,
	type AnimationExportSize,
	type MediaPlaybackRate,
} from "../studio-ui/export";
import DemoImage from "./DemoImage.vue";

type ExportScope = "Page" | "Set";

const sample = collectionMedia("3d", "3dfluid.webp");
const scope = shallowRef<ExportScope>();
const format = shallowRef<AnimationExportFormat>("gif");
const size = shallowRef<AnimationExportSize>(360);
const frameRate = shallowRef<AnimationExportFrameRate>(24);
const speed = shallowRef<MediaPlaybackRate>("normal");
const progress = shallowRef<AnimationExportProgressState>();
const rendering = computed(() => progress.value?.phase === "rendering");
const actions = useTemplateRef("actions");

async function focusControl(selector: string): Promise<void> {
	await nextTick();
	actions.value?.querySelector<HTMLElement>(selector)?.focus();
}

function showMenu(): void {
	if (!rendering.value) {
		progress.value = undefined;
		scope.value = undefined;
		void focusControl(".feature-demo__export-menu-item");
	}
}

function showSettings(nextScope: ExportScope): void {
	scope.value = nextScope;
	progress.value = undefined;
	void focusControl("select");
}

function startRender(): void {
	const durationMs = scope.value === "Page" ? 1_000 : 4_000;
	const total = getAnimationExportFrameCount(durationMs / getMediaPlaybackRateValue(speed.value), 1, frameRate.value);
	progress.value = { phase: "rendering", format: format.value, completed: 0, total };
	void focusControl(".animation-export-progress button");
}

function cancelRender(): void {
	if (progress.value?.phase === "rendering") {
		progress.value = { ...progress.value, phase: "cancelled" };
		void focusControl(".animation-export-progress button");
	}
}

watch(rendering, (active, _previous, onCleanup) => {
	if (!active) {
		return;
	}
	const startedAt = performance.now();
	const demoDurationMs = 1_800;
	const timer = window.setInterval(() => {
		const current = progress.value;
		if (current?.phase !== "rendering" || current.total === null) {
			return;
		}
		const elapsed = Math.min(demoDurationMs, performance.now() - startedAt);
		const completed = Math.floor((elapsed / demoDurationMs) * current.total);
		const phase = elapsed === demoDurationMs ? "complete" : "rendering";
		const restoreFocus = phase === "complete" && actions.value?.contains(document.activeElement);
		progress.value = { ...current, completed, phase };
		if (restoreFocus) {
			void focusControl(".animation-export-progress button");
		}
	}, 120);
	onCleanup(() => window.clearInterval(timer));
});
</script>

<template>
	<div class="feature-demo__panel feature-demo__export">
		<button
			class="feature-demo__export-preview"
			type="button"
			aria-label="Open sample Page context menu"
			:disabled="rendering"
			@click="showMenu"
			@contextmenu.prevent="showMenu"
		>
			<DemoImage
				alt=""
				:media="sample"
				animated
			/>
		</button>
		<div
			ref="actions"
			class="export-demo__actions"
			@keydown.esc.stop="showMenu"
		>
			<section
				v-if="!scope"
				class="feature-demo__export-menu"
				aria-label="Export context menu"
			>
				<div class="feature-demo__export-menu-group">
					<span>Page</span>
					<button
						class="feature-demo__export-menu-item"
						type="button"
						@click="showSettings('Page')"
					>
						Export Page
					</button>
				</div>
				<div class="feature-demo__export-menu-group">
					<span>Set</span>
					<button
						class="feature-demo__export-menu-item"
						type="button"
						@click="showSettings('Set')"
					>
						Export Set
					</button>
				</div>
			</section>
			<div
				v-else-if="!progress"
				class="export-demo__settings"
			>
				<ExportSettingsPanel
					aspect-ratio="4:3"
					:format="format"
					:size="size"
					:frame-rate="frameRate"
					:disabled="false"
					@update-format="format = $event"
					@update-size="size = $event"
					@update-frame-rate="frameRate = $event"
				/>
				<label class="control-label">
					<span>Playback speed</span>
					<select
						v-model="speed"
						class="fluid-field"
					>
						<option
							v-for="rate in MEDIA_PLAYBACK_RATES"
							:key="rate"
							:value="rate"
						>
							{{ getMediaPlaybackRateValue(rate) }}×
						</option>
					</select>
				</label>
				<div class="export-demo__buttons">
					<button
						class="feature-demo__action"
						type="button"
						@click="showMenu"
					>
						Back
					</button>
					<button
						class="feature-demo__action"
						type="button"
						@click="startRender"
					>
						Simulate export
					</button>
				</div>
			</div>
			<AnimationExportProgress
				v-else
				class="export-demo__progress"
				completion-label="Render preview complete"
				:progress="progress"
				@cancel="cancelRender"
				@dismiss="showSettings(scope)"
			/>
		</div>
	</div>
</template>

<style scoped>
.export-demo__actions {
	min-width: 0;
}

.export-demo__settings,
.export-demo__progress {
	border: var(--line);
	background: var(--color-surface-raised);
	padding: 0.75rem;
}

.export-demo__settings :deep(.control-label),
.export-demo__settings > .control-label {
	display: grid;
	grid-template-columns: minmax(6rem, 1fr) minmax(0, 1.2fr);
	align-items: center;
	gap: 0.5rem;
	color: var(--color-text-secondary);
	font-size: var(--text-meta);
}

.export-demo__settings :deep(select) {
	width: 100%;
	min-width: 0;
	min-height: 1.8rem;
	border: var(--line);
	border-radius: 0;
	padding: 0.2rem 0.25rem;
	background: var(--color-surface-inset);
	color: var(--color-text-highlight);
	font: inherit;
}

.export-demo__settings > .control-label {
	margin-top: 0.2rem;
}

.export-demo__buttons {
	display: flex;
	flex-wrap: wrap;
	justify-content: flex-end;
	gap: 0.35rem;
	margin-top: 0.75rem;
}

@media (prefers-reduced-motion: reduce) {
	.export-demo__progress :deep(.animation-export-progress__bar) {
		transition: none;
	}
}
</style>
