import type { ProjectViewerEffectPatterns, ViewerEffectPresetId } from "../studio-ui/effects";

export const effectPresets = {
	1: { label: "Original", patterns: { flashEffect: {steps: [0], lengthBeats: 0.125}, stutterEffect: {steps: [6], lengthBeats: 0.125}} },
	2: { label: "Flash", patterns: { flashEffect: { steps: [0, 2, 4, 6, 8, 10, 12, 14], lengthBeats: 0.125 } } },
	3: {
		label: "Freeze and Stutter",
		patterns: {
			freezeEffect: { steps: [0, 8], lengthBeats: 0.5 },
			stutterEffect: { steps: [2, 3, 10, 11], lengthBeats: 0.5 },
		},
	},
	4: {
		label: "All effects",
		patterns: {
			flashEffect: { steps: [0, 4, 8, 12], lengthBeats: 0.125 },
			freezeEffect: { steps: [5], lengthBeats: 0.5 },
			stutterEffect: { steps: [6, 7, 14, 15], lengthBeats: 0.5 },
			brakeEffect: { steps: [0, 1, 2, 3] },
			moshEffect: { steps: [9, 10, 11, 12], buildSteps: 4 },
		},
	},
} satisfies Record<ViewerEffectPresetId, { label: string; patterns: ProjectViewerEffectPatterns }>;
