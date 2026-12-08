import { defineConfig } from "@playwright/test";
import fs from "fs";

function resolveChromiumExecutable(): string | undefined {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    "/home/jalalkamali/.cache/puppeteer/chrome-headless-shell/linux-156.0.8078.47/chrome-headless-shell-linux64/chrome-headless-shell",
    "/home/jalalkamali/.cache/puppeteer/chrome/linux-156.0.8078.47/chrome-linux64/chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean) as string[];
  return candidates.find((p) => fs.existsSync(p));
}

const executablePath = resolveChromiumExecutable();

export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: ".mission/reports/playwright-results.json" }]],
  use: {
    baseURL: process.env.IMMERSIVEMART_URL || "http://127.0.0.1:4173",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    launchOptions: {
      executablePath,
      env: {
        ...process.env,
        XDG_CONFIG_HOME: "/tmp/pw-xdg-config",
        XDG_CACHE_HOME: "/tmp/pw-xdg-cache",
      },
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-crash-reporter",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--window-size=1440,900",
      ],
    },
  },
});
