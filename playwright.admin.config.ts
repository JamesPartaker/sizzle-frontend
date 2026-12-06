import { defineConfig, devices } from "@playwright/test";
const port = Number(process.env.SIZZLE_ADMIN_E2E_PORT) || 4174;
export default defineConfig({
  outputDir: "test-results/admin",
  testDir: "./tests/admin-e2e",
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1100 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: {
    command: `pnpm --filter @sizzle/admin dev --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
  },
});
