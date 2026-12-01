const demos = {
	"home-studio": () => import("./HomeStudioDemo.vue"),
	library: () => import("./LibraryDemo.vue"),
	layouts: () => import("./LayoutsDemo.vue"),
	"custom-layouts": () => import("./CustomLayoutsDemo.vue"),
	sets: () => import("./SetTabsDemo.vue"),
	"page-advance": () => import("./PageAdvanceDemo.vue"),
	speed: () => import("./SpeedControlDemo.vue"),
	"beat-sync": () => import("./BeatSyncDemo.vue"),
	audio: () => import("./AudioDemo.vue"),
	effects: () => import("./EffectsDemo.vue"),
	export: () => import("./ExportDemo.vue"),
	frames: () => import("./FrameSelectionDemo.vue"),
};

function loadDemo(host: HTMLElement): void {
	const id = host.dataset.featureDemo;
	if (!id || !Object.hasOwn(demos, id)) {
		return;
	}
	const load = demos[id as keyof typeof demos];
	void Promise.all([import("vue"), load()])
		.then(([{ createApp }, { default: demo }]) => createApp(demo).mount(host))
		.catch((error: unknown) => console.error(`Could not load the ${id} demo`, error));
}

const hosts = document.querySelectorAll<HTMLElement>("[data-feature-demo]");
if ("IntersectionObserver" in window) {
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting && entry.target instanceof HTMLElement) {
					observer.unobserve(entry.target);
					loadDemo(entry.target);
				}
			}
		},
		{ rootMargin: "320px" },
	);
	hosts.forEach((host) => observer.observe(host));
} else {
	hosts.forEach(loadDemo);
}
