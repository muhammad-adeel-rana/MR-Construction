import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 180000,
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3208",
    reducedMotion: "reduce",
    actionTimeout: 20000,
  },
});
