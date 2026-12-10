import { expect, test, type Page } from "@playwright/test";

// Layout rules every screen must pass on every device (see the Phase 2 plan,
// "Works on every phone and laptop").

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page scrolls sideways").toBeLessThanOrEqual(0);
}

async function expectTapTargets(page: Page) {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("a, button, select, input:not([type=hidden]):not(.sr-only), textarea")]
      .filter((el) => !el.closest("dialog:not([open])"))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ el, r }) => r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && r.height < 44)
      .map(({ el, r }) => `${(el as HTMLElement).innerText || el.getAttribute("aria-label") || el.tagName} (${Math.round(r.height)}px)`),
  );
  expect(small, "tap targets under 44px").toEqual([]);
}

async function expectNoTinyText(page: Page) {
  const tiny = await page.evaluate(() =>
    [...document.querySelectorAll("body *")]
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
      .filter((el) => !el.closest("dialog:not([open])") && el.getBoundingClientRect().width > 0)
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12.5)
      .map((el) => el.textContent?.trim().slice(0, 30)),
  );
  expect(tiny, "text under 12.5px").toEqual([]);
}

async function expectInputsDontZoom(page: Page) {
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]), select, textarea")].map((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    ),
  );
  for (const size of sizes) expect(size, "iPhone zooms into fields under 16px").toBeGreaterThanOrEqual(16);
}

async function expectNavFitsScreen(page: Page) {
  const width = page.viewportSize()!.width;
  if (width < 768) {
    const bar = page.locator("nav.fixed");
    await expect(bar).toBeVisible();
    const box = (await bar.boundingBox())!;
    expect(box.y + box.height, "tab bar runs off the bottom").toBeLessThanOrEqual(page.viewportSize()!.height + 1);
  } else {
    await expect(page.locator("aside")).toBeVisible();
  }
}

test("login page", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Doubt sessions" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectTapTargets(page);
  await expectNoTinyText(page);
  await expectInputsDontZoom(page);
  await expect(page).toHaveScreenshot("login.png");
});

test.describe("design preview (sample data)", () => {
  test.beforeEach(async ({ page }) => {
    const res = await page.goto("/design-preview");
    test.skip(res?.status() === 404, "start the app with DESIGN_PREVIEW=1 to include these");
  });

  test("open sessions screen", async ({ page }) => {
    await expectNoSidewaysScroll(page);
    await expectTapTargets(page);
    await expectNoTinyText(page);
    await expectNavFitsScreen(page);
    await expect(page).toHaveScreenshot("design-preview.png", { fullPage: true });
  });

  test("subject filter collapses to All subjects", async ({ page }) => {
    await page.getByRole("button", { name: "All subjects" }).click();
    const dialog = page.getByRole("dialog", { name: "Filter by subject" });
    await expect(dialog).toBeVisible();
    for (const name of ["Physics", "Chemistry", "Mathematics", "Biology"]) {
      await dialog.getByText(name, { exact: true }).click();
    }
    await expect(dialog.getByLabel("All subjects")).toBeChecked();
    await expect(dialog.getByLabel("Physics")).not.toBeChecked();
    await dialog.getByRole("button", { name: "Show sessions" }).click();
    await expect(page.getByRole("button", { name: "All subjects" })).toBeVisible();
  });
});

test.describe("signed in as a demo student", () => {
  test.skip(!process.env.E2E_LOGIN, "set E2E_LOGIN=1 (needs the demo test numbers in Supabase)");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Phone number").fill("9900000001");
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel(/Code sent to/).fill("123456"); // demo test code from supabase/config.jsonc
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/sessions");
  });

  for (const path of ["/sessions", "/sessions/new", "/my", "/profile"]) {
    test(`layout of ${path}`, async ({ page }) => {
      await page.goto(path);
      await expectNoSidewaysScroll(page);
      await expectTapTargets(page);
      await expectNoTinyText(page);
      await expectInputsDontZoom(page);
      await expectNavFitsScreen(page);
    });
  }
});
