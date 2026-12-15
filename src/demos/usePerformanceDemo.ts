import { computed, provide, shallowRef, watch, type Ref } from "vue";

import { createDemoLauncherRows, type DemoPage, type DemoSet } from "../fixtures/page-advance";
import { DEFAULT_DEMO_LOOP_BEATS } from "../fixtures/playback";
import {
	createMediaPlaybackClock,
	getBeatIntervalMs,
	reanchorMediaPlaybackClock,
	studioShortcutRegistryKey,
	transitionMediaPlaybackClock,
	type BeatClock,
	type MediaPlaybackRate,
	type PageAdvanceBeatSync,
	type StudioShortcutHandlers,
} from "../studio-ui/page-advance";

type AdvanceBeats = Exclude<PageAdvanceBeatSync, "instant">;

export function usePerformanceDemo(
	sets: readonly DemoSet[],
	initial: { set: DemoSet; page?: DemoPage; advanceBeats?: AdvanceBeats },
	running: Readonly<Ref<boolean>>,
) {
	const rows = createDemoLauncherRows(sets);
	const active = shallowRef({ set: initial.set, page: initial.page ?? initial.set.pages[0] });
	const set = computed(() => active.value.set);
	const page = computed(() => active.value.page);
	const target = computed(() => ({ projectSetId: set.value.id, pageId: page.value.id }));
	const layout = computed(() => page.value.layout);
	const clock = shallowRef<BeatClock>({ bpm: 120, originAt: Date.now() });
	const mediaPlayback = shallowRef(createMediaPlaybackClock(clock.value.originAt, clock.value));
	const playing = computed(() => mediaPlayback.value.playing);
	const allowedPageAdvanceBeats = [0.5, 1, 2] as const;
	const advanceBeats = shallowRef<AdvanceBeats | null>(initial.advanceBeats ?? null);
	const heldLaunchId = shallowRef<string>();

	const upcoming = computed(() => {
		if (
			!running.value ||
			heldLaunchId.value !== undefined ||
			advanceBeats.value === null ||
			set.value.pages.length < 2
		) {
			return null;
		}
		const nextPage = set.value.pages[set.value.pages.indexOf(page.value) + 1] ?? set.value.pages[0];
		return { set: set.value, page: nextPage };
	});
	const pendingTarget = computed(() =>
		upcoming.value ? { projectSetId: upcoming.value.set.id, pageId: upcoming.value.page.id } : null,
	);

	let shortcuts: StudioShortcutHandlers | undefined;
	provide(studioShortcutRegistryKey, {
		register(handlers) {
			shortcuts = handlers;
			return () => {
				shortcuts = undefined;
			};
		},
	});

	function updateTempo(next: BeatClock): void {
		mediaPlayback.value = reanchorMediaPlaybackClock(mediaPlayback.value, clock.value, Date.now());
		clock.value = next;
	}

	function updatePlayback(playing: boolean, rate?: MediaPlaybackRate): void {
		mediaPlayback.value = transitionMediaPlaybackClock({
			state: mediaPlayback.value,
			beatClock: clock.value,
			transition: "instant",
			now: Date.now(),
			playing,
			rate,
			syncCycleBeats: DEFAULT_DEMO_LOOP_BEATS,
		});
	}

	function updatePageAdvance(beats: PageAdvanceBeatSync): void {
		advanceBeats.value = beats === "instant" ? null : beats;
	}

	function launch({ projectSetId, pageId, gestureId }: { projectSetId: string; pageId: string; gestureId?: string }): void {
		const set = sets.find(({ id }) => id === projectSetId);
		const page = set?.pages.find(({ id }) => id === pageId);
		if (!set || !page) return;
		if (gestureId !== undefined) heldLaunchId.value = gestureId;
		if (active.value.page !== page) {
			active.value = { set, page };
		}
	}

	function releaseLaunch(gestureId: string): void {
		if (heldLaunchId.value === gestureId) heldLaunchId.value = undefined;
	}

	watch(
		[upcoming, advanceBeats, clock],
		([next, beats, beatClock], _, onCleanup) => {
			if (!next || beats === null) {
				return;
			}
			const timer = window.setTimeout(
				() => {
					active.value = next;
				},
				getBeatIntervalMs(beatClock.bpm, beats),
			);
			onCleanup(() => window.clearTimeout(timer));
		},
		{ immediate: true },
	);

	return {
		rows,
		set,
		page,
		target,
		pendingTarget,
		layout,
		clock,
		mediaPlayback,
		playing,
		allowedPageAdvanceBeats,
		advanceBeats,
		updateTempo,
		updatePlayback,
		updatePageAdvance,
		launch,
		releaseLaunch,
		handleTempoKey: (event: KeyboardEvent) => shortcuts?.keydown?.(event),
	};
}
