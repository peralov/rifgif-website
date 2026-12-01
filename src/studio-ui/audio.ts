export {
	AUDIO_BANDS,
	DEFAULT_SELECTED_BAND_IDS,
	type AudioBandId,
} from "@/features/audio-analysis/model/audio-analysis.config";
export type { DetectedBeat } from "@/features/audio-analysis/model/useAudioAnalyser";
export { default as AudioFrequencyPanel } from "@/features/audio-analysis/ui/AudioFrequencyPanel.vue";
export { default as AudioHitPattern } from "@/features/audio-analysis/ui/AudioHitPattern.vue";
export { default as ControlPanelHeader } from "@/shared/ui/ControlPanelHeader.vue";
