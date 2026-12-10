import { defineConfig, devices } from "@playwright/test";

// Device checks: run the app's screens on the Safari engine (WebKit, as on
// every iPhone and iPad), Chrome (Android) and Firefox, at real device sizes.
//
//   npx playwright install                 # once: downloads WebKit, Chromium, Firefox
//   BASE_URL=https://slot-selection-mvp.vercel.app npm run test:devices
//
// Signed-in checks need the demo test numbers set up in Supabase
// (OTP 123456); set E2E_LOGIN=1 to include them.
export default defineConfig({
  testDir: "tests/devices",
  fullyParallel: true,
  retries: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  projects: [
    { name: "iPhone SE", use: { ...devices["iPhone SE"] } },
    { name: "iPhone 15", use: { ...devices["iPhone 15"] } },
    { name: "iPhone 15 Pro Max", use: { ...devices["iPhone 15 Pro Max"] } },
    { name: "iPhone 15 landscape", use: { ...devices["iPhone 15 landscape"] } },
    { name: "Pixel 7", use: { ...devices["Pixel 7"] } },
    { name: "Galaxy S9+", use: { ...devices["Galaxy S9+"] } },
    { name: "iPad", use: { ...devices["iPad (gen 7)"] } },
    { name: "Laptop Chrome", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
    { name: "Laptop Safari", use: { ...devices["Desktop Safari"], viewport: { width: 1366, height: 768 } } },
    { name: "Laptop Firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1366, height: 768 } } },
  ],
});
