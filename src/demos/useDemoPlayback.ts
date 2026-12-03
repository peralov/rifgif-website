import { computed, type Ref } from "vue";

import { useDemoMediaQuery, useDemoVisibility } from "./useDemoVisibility";

export function useDemoPlayback(host: Readonly<Ref<HTMLElement | null>>) {
	const inView = useDemoVisibility(host);
	const canAnimate = useDemoMediaQuery("(prefers-reduced-motion: no-preference)");
	const canUseViewer = useDemoMediaQuery("(min-width: 48rem) and (hover: hover) and (pointer: fine)");
	const visibleAnimation = computed(() => inView.value && canAnimate.value);

	return {
		inView,
		canAnimate,
		canUseViewer,
		running: computed(() => visibleAnimation.value && canUseViewer.value),
		animateImage: computed(() => visibleAnimation.value && !canUseViewer.value),
	};
}
