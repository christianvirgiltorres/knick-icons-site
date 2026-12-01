import { defineConfig } from "@playwright/test";

/**
 * Verification suite. Without BASE_URL it boots the production build (`next start`);
 * with BASE_URL it verifies a deployed site, e.g. BASE_URL=https://knick-icons.vercel.app.
 */
const PORT = 4311;
const baseURL = process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  fullyParallel: true,
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  use: {
    baseURL,
    browserName: "chromium",
    permissions: ["clipboard-read", "clipboard-write"],
    acceptDownloads: true,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile-390", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { name: "tablet-820", use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: "desktop-1440", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : { command: `npx next start -p ${PORT}`, url: baseURL, reuseExistingServer: false, timeout: 60_000 },
});
