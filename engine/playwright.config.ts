import { defineConfig } from "@playwright/test";
import { chromeArgs, chromePath } from "./tools/page.ts";

const executablePath = chromePath();
export default defineConfig({
  testDir: "tests/visual", timeout: 120_000, workers: 2, fullyParallel: true, reporter: [["list"]], outputDir: "../out/playwright",
  use: { actionTimeout: 10_000, browserName: "chromium", launchOptions: { args: chromeArgs, ...(executablePath ? { executablePath } : {}) } },
});
