import { onMounted, onUnmounted, shallowRef, watch, type Ref } from "vue";

import type { DemoPage } from "../fixtures/page-advance";

export function useSetImagePreload(
	pages: readonly DemoPage[],
	canUseViewer: Readonly<Ref<boolean>>,
	canAnimate: Readonly<Ref<boolean>>,
): void {
	const loaded = shallowRef(false);
	const downloaded = new Set<string>();
	const markLoaded = () => {
		loaded.value = true;
	};

	onMounted(() => {
		if (document.readyState === "complete") markLoaded();
		else window.addEventListener("load", markLoaded, { once: true });
	});
	onUnmounted(() => window.removeEventListener("load", markLoaded));

	watch([loaded, canUseViewer, canAnimate], ([ready, viewer, animated], _, onCleanup) => {
		if (!ready) return;
		const controller = new AbortController();
		const useRenderedImages = viewer && animated;
		const urls = new Set(
			pages.flatMap((page) => {
				const media = useRenderedImages || !page.preview ? page.items : [page.preview];
				return media.map((item) => (animated ? item.url : item.poster));
			}),
		);

		async function preload(): Promise<void> {
			for (const url of urls) {
				if (controller.signal.aborted) return;
				if (downloaded.has(url)) continue;
				try {
					const response = await fetch(url, { priority: "low", signal: controller.signal });
					if (!response.ok) continue;
					await response.arrayBuffer();
					downloaded.add(url);
				} catch {
					// Continue warming the remaining images if one download fails.
				}
			}
		}

		const start = () => void preload();
		if (typeof window.requestIdleCallback === "function") {
			const task = window.requestIdleCallback(start, { timeout: 1_000 });
			onCleanup(() => window.cancelIdleCallback(task));
		} else {
			const task = window.setTimeout(start, 0);
			onCleanup(() => window.clearTimeout(task));
		}
		onCleanup(() => controller.abort());
	});
}
