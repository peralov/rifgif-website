import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:4175";

export default defineConfig({
	testDir: "./test",
	outputDir: "./test-results",
	use: {
		baseURL: url,
		launchOptions: {
			args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
		},
	},
	webServer: {
		command: "npm run preview -- --host 127.0.0.1",
		url: `${url}/features/`,
	},
});
