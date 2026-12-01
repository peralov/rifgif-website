export { default as PageLauncherPanel, type PageLauncherRow } from "@/features/set/ui/PageLauncherPanel.vue";
export type { PageAdvanceBeatSync } from "@/entities/set/set-timing";
export { type BeatClock, type MediaPlaybackRate } from "@/shared/config";
export {
	createMediaPlaybackClock,
	getBeatIntervalMs,
	reanchorMediaPlaybackClock,
	transitionMediaPlaybackClock,
} from "@/shared/lib/playback";
export { default as PlaybackPanel } from "@/widgets/control-dock/ui/PlaybackPanel.vue";

export { default as BeatClockControls } from "@/features/playback-controls/ui/BeatClockControls.vue";
export { studioShortcutRegistryKey, type StudioShortcutHandlers } from "@/shared/lib/keyboard/useStudioShortcut";
export { default as ControlPanelHeader } from "@/shared/ui/ControlPanelHeader.vue";
