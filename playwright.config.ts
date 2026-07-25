import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "brave",
      use: {
        ...devices["Desktop Chrome"],
        channel: undefined, // Don't use channel when using executablePath
        launchOptions: {
          executablePath:
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        },
      },
    },
  ],

  // webServer config commented out - connect to existing dev server
  // webServer: {
  //   command: 'npm run dev',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
