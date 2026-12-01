import { cp, lstat } from "node:fs/promises";
import { basename, resolve } from "node:path";
import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv } from "vite";

const websiteRoot = import.meta.dirname;
const appRoot = resolve(process.env.RIFGIF_APP_ROOT ?? resolve(websiteRoot, "../rifgif"));
const publicDir = resolve(websiteRoot, "public");

export default defineConfig(({ command, mode }) => {
	const { VITE_WEBSITE_STUDIO_URL } = loadEnv(mode, websiteRoot, "VITE_WEBSITE_STUDIO_URL");
	const studioUrl = VITE_WEBSITE_STUDIO_URL || (command === "serve" ? "http://localhost:8000/studio/" : "/studio/");

	return {
		root: websiteRoot,
		appType: "mpa",
		envPrefix: [],
		define: { "import.meta.env.VITE_WEBSITE_STUDIO_URL": JSON.stringify(studioUrl) },
		publicDir,
		plugins: [
			vue(),
			{
				name: "copy-public-assets",
				apply: "build",
				async writeBundle({ dir }) {
					if (!dir) return;

					await cp(publicDir, resolve(websiteRoot, dir), {
						recursive: true,
						filter: async (source) => !basename(source).startsWith(".") && !(await lstat(source)).isSymbolicLink(),
					});
				},
			},
		],
		resolve: { alias: { "@": resolve(appRoot, "src") }, dedupe: ["vue"] },
		server: { port: 8001, strictPort: true },
		preview: { port: 4175, strictPort: true },
		build: {
			assetsDir: "_site/assets",
			copyPublicDir: false,
			rolldownOptions: {
				input: {
					home: resolve(websiteRoot, "index.html"),
					features: resolve(websiteRoot, "features/index.html"),
					about: resolve(websiteRoot, "about/index.html"),
				},
				output: {
					codeSplitting: {
						groups: [
							{
								// Keep Pixi out of Vue's shared runtime chunk and the demo preload helper.
								name: "effects-renderer",
								test: /[\\/]node_modules[\\/]pixi\.js[\\/]/,
								includeDependenciesRecursively: false,
							},
						],
					},
				},
			},
		},
	};
});
