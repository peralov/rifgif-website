import { computed, onMounted, onUnmounted, ref, type Ref } from "vue";

export function useDemoVisibility(host: Readonly<Ref<HTMLElement | null>>) {
	const inView = ref(false);
	const visibleTab = ref(false);
	let observer: IntersectionObserver | undefined;

	function updateTab(): void {
		visibleTab.value = !document.hidden;
	}

	onMounted(() => {
		updateTab();
		document.addEventListener("visibilitychange", updateTab);
		if (host.value && "IntersectionObserver" in window) {
			observer = new IntersectionObserver(([entry]) => {
				inView.value = entry?.isIntersecting ?? false;
			});
			observer.observe(host.value);
		} else {
			inView.value = true;
		}
	});

	onUnmounted(() => {
		document.removeEventListener("visibilitychange", updateTab);
		observer?.disconnect();
	});

	return computed(() => inView.value && visibleTab.value);
}

export function useDemoMediaQuery(query: string) {
	const matches = ref(false);
	let media: MediaQueryList | undefined;

	function update(): void {
		matches.value = media?.matches ?? false;
	}

	onMounted(() => {
		media = window.matchMedia?.(query);
		update();
		media?.addEventListener("change", update);
	});

	onUnmounted(() => media?.removeEventListener("change", update));
	return matches;
}
