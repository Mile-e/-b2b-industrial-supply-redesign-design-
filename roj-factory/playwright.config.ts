import { defineConfig, devices } from "@playwright/test";

const SITE_DIR = process.env.SITE_DIR;
if (!SITE_DIR) throw new Error("Set SITE_DIR=sites/<name> (the site must be built first)");
const PORT = Number(process.env.QA_PORT ?? 4321);

export default defineConfig({
  testDir: "qa/tests",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: process.env.QA_JSON ?? "test-results/results.json" }]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "off" },
  webServer: {
    command: `node qa/lib/serve.mjs ${SITE_DIR}/dist ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
