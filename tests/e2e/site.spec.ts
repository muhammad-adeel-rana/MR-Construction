import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import "dotenv/config";
test("public experience", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/en");
  await expect(page.locator("h1")).toContainText("Building Today");
  console.log(
    "DOMContentLoaded ms",
    await page.evaluate(
      () =>
        (
          performance.getEntriesByType(
            "navigation",
          )[0] as PerformanceNavigationTiming
        ).domContentLoadedEventEnd,
    ),
  );
  await page.screenshot({ path: "test-results/home.png" });
  const axe = await new AxeBuilder({ page }).analyze();
  console.log(
    axe.violations.map((x) => [
      x.id,
      x.nodes.map((n) => n.target.join()).join(),
    ]),
  );
  await page.getByLabel("Services menu").click();
  await page.locator("aside a").first().click();
  await expect(page.locator("h1")).toHaveText("Residential Construction");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await page.screenshot({ path: "test-results/mobile.png" });
  await page.getByLabel("Menu", { exact: true }).click();
  await page.locator("nav").getByText("Projects").click();
  await page.getByPlaceholder("Search").fill("test");
  await page.getByText("Filter", { exact: true }).click();
  await expect(page).toHaveURL(/q=test/);
  await page.locator("[lang=ur]").first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(errors).toEqual([]);
  expect(axe.violations.filter((x) => x.impact === "critical")).toEqual([]);
});
async function fill(page: Page, data: Record<string, string>) {
  for (const [key, value] of Object.entries(data))
    await page
      .locator('[name="' + key + '"]:visible')
      .first()
      .fill(value);
}
test("submit both forms", async ({ page }) => {
  for (const route of ["contact", "request-quote"]) {
    await page.goto("/en/" + route);
    await fill(page, {
      name: "Integration test",
      email: "test@example.test",
      phone: "03001234567",
    });
    if (route === "contact") await fill(page, { subject: "Test" });
    else {
      await page.getByText("Continue").click();
      await fill(page, {
        type: "House",
        location: "Islamabad",
        plot: "10 marla",
      });
      await page.getByText("Continue").click();
      await fill(page, { budget: "Undecided" });
    }
    await fill(page, { message: "Integration check" });
    if (route !== "contact") await page.getByText("Continue").click();
    await page.locator("[name=consent]").check();
    await page.getByText("Submit request").click();
    await expect(page.getByRole("status")).toContainText("Request received");
  }
});
async function login(page: Page, email: string) {
  await page.goto("/en/login");
  await fill(page, { email });
  const dir = ".local/mail/";
  const before = new Set(existsSync(dir) ? readdirSync(dir) : []);
  await page.getByText("Request sign-in link").click();
  await expect(page.getByRole("status")).toContainText("check your email");
  const link = readdirSync(dir)
    .filter((f) => !before.has(f))
    .map((f) => JSON.parse(readFileSync(dir + f, "utf8")))
    .find((x) => x.to === email)
    .text.split("\n")[0];
  await page.goto("/en");
  await page.goto(link);
  await page.getByText("Sign in", { exact: true }).click();
  await page.waitForURL(/admin|dashboard/);
}
test("admin, client and file isolation", async ({ page, browser }) => {
  test.skip(process.env.LOCAL_ADAPTERS !== "true");
  const key = Date.now();
  const a = key + "a@example.test",
    b = key + "b@example.test";
  await login(page, process.env.ADMIN_EMAIL!);
  await page.goto("/admin/clients");
  for (const email of [a, b]) {
    const invite = page.locator("details").first();
    if (!(await invite.locator("input[name=email]").isVisible()))
      await invite.locator("summary").click();
    await fill(page, { email });
    await invite.getByRole("button").click();
    await expect(
      page.locator("summary").filter({ hasText: email }),
    ).toBeVisible();
  }
  await page.goto("/admin/projects");
  const name = "Test project " + key;
  await fill(page, { name });
  await page.getByText("Create project").click();
  const project = page.locator("details").filter({ hasText: name }).first();
  await project.locator("summary").first().click();
  await project
    .locator("select[name=userId]")
    .selectOption({ label: a + " · CLIENT" });
  await project.getByText("Assign", { exact: true }).click();
  await expect(project.getByText("Revoke")).toBeVisible();
  await project.getByText("Add milestone").click();
  const m = project.locator("details").last();
  await m.locator("[name=name]").fill("Foundation");
  await m.locator("[name=weight]").fill("100");
  await m.locator("[name=progress]").fill("45");
  await m.getByRole("button").click();
  await expect(project.getByText("Foundation · 45%").first()).toBeVisible();
  const upload = project
    .locator("form")
    .filter({ hasText: "Share with assigned" });
  await upload.locator("[name=name]").fill("Drawing");
  await upload.locator("[type=file]").setInputFiles("public/villa.webp");
  await upload
    .getByRole("button", { name: "Share with assigned clients" })
    .click();
  await expect(project.getByText("Withdraw")).toBeVisible();
  const one = await browser.newPage(),
    two = await browser.newPage();
  await login(one, a);
  await one.getByText(name).click();
  await expect(one.locator("article")).toContainText("45%");
  const file = await one
    .getByRole("link", { name: /Drawing/ })
    .getAttribute("href");
  expect((await one.request.get(file!)).status()).toBe(200);
  await login(two, b);
  expect((await two.request.get(file!)).status()).toBe(404);
  await two.goto(one.url());
  await expect(two.locator("body")).not.toContainText(name);
  await one.close();
  await two.close();
});
test("publish portfolio and activate test pricing in disposable database", async ({
  page,
}) => {
  test.skip(
    process.env.MR_DISPOSABLE !== "true" ||
      process.env.LOCAL_ADAPTERS !== "true",
  );
  await login(page, process.env.ADMIN_EMAIL!);
  await page.goto("/admin/portfolio");
  const slug = "qa-" + Date.now();
  await page.getByText("New entry").click();
  await fill(page, {
    slug,
    title: "Development sample",
    titleUr: "نمونہ",
    body: "QA concept",
  });
  await page.locator("[name=published]:visible").check();
  await page.getByText("Save", { exact: true }).first().click();
  await expect(page.getByText("Development sample · " + slug)).toBeVisible();
  await page.goto("/ur/projects/" + slug);
  await expect(page.locator("h1")).toHaveText("نمونہ");
  await page.goto("/admin/estimator");
  await fill(page, {
    label: "Development test only",
    effective: "2020-01-01",
    low: "1",
    high: "2",
    design: "0",
    interior: "1",
    marla: "225",
    contingency: "10",
    assumptions: "Synthetic inputs",
  });
  await page.locator("[name=active]:visible").check();
  await page.getByText("Create version").click();
  await expect(page.locator("summary").first()).toContainText(
    "Development test only",
  );
  await page.goto("/en/cost-estimator");
  await fill(page, {
    type: "Test",
    location: "Test",
    plot: "500",
    floors: "2",
    area: "100",
  });
  await page.getByText("Calculate estimate").click();
  await expect(page.getByRole("status")).toContainText("110");
});

test("public routes, sitemap and private redirects", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const paths = [
    ...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((m) => new URL(m[1]).pathname);
  expect(paths.length).toBeGreaterThanOrEqual(40);
  expect(paths.some((p) => /admin|client|login/.test(p))).toBe(false);
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toContain("<h1");
  }
  const admin = await request.get("/admin", { maxRedirects: 0 });
  expect([303, 307]).toContain(admin.status());
  expect((await request.get("/api/export")).status()).toBe(403);
  expect((await request.get("/api/files/missing")).status()).toBe(404);
});
test("structure and concept toggle", async ({ page }) => {
  await page.goto("/en");
  const webgl = await page.evaluate(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );
  await page.getByRole("button", { name: "Structure" }).click();
  if (webgl)
    await expect(page.locator(".model canvas")).toBeVisible({ timeout: 20000 });
  await expect(page.locator(".hero h1")).toBeVisible();
  await page.getByRole("button", { name: "Concept" }).click();
  await expect(page.locator(".model")).toHaveCount(0);
});

test("malformed phone and spoofed image are rejected", async ({ page }) => {
  await page.goto("/en/contact");
  await fill(page, {
    name: "QA",
    email: "invalid@example.test",
    phone: "       ",
    subject: "QA",
    message: "Invalid phone",
  });
  await page.locator("[name=consent]").check();
  await page.getByText("Submit request").click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Check the details" }),
  ).toBeVisible();
  await fill(page, { phone: "03001234567" });
  await page.evaluate(() => {
    const file = document.createElement("input");
    file.type = "file";
    file.name = "file";
    document.querySelector("form.panel")!.append(file);
  });
  await page.locator("[name=file]").setInputFiles({
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await page.getByText("Submit request").click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Check image" }),
  ).toBeVisible();
});

test("design concepts and room controls", async ({ page }) => {
  await page.goto("/en");
  await page.locator(".feature a").click();
  await expect(page).toHaveURL(/#designs$/);
  await page.getByRole("button", { name: "Interiors", exact: true }).click();
  await expect(page.locator(".mosaic a")).toHaveAttribute(
    "href",
    "/en/services/interior-design",
  );
  await page.getByRole("button", { name: "Turnkey", exact: true }).click();
  await expect(page.locator(".mosaic a")).toHaveAttribute(
    "href",
    "/en/services/turnkey-construction",
  );
  await page.locator(".previews a.thumbnail").click();
  await expect(page).toHaveURL(/#interior$/);
  const view = page.getByRole("slider");
  await view.press("ArrowRight");
  await expect(view).toHaveAttribute("aria-valuenow", "60");
  await page.getByRole("button", { name: "Look left" }).click();
  await expect(view).toHaveAttribute("aria-valuenow", "35");
  await view.scrollIntoViewIfNeeded();
  const box = await view.boundingBox();
  if (!box) throw Error("No panorama");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 4, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect(view).toHaveAttribute("aria-valuenow", "60");
});

test("work gallery and process navigation", async ({ page }) => {
  await page.goto("/en/projects");
  await page.getByRole("button", { name: "Next image" }).click();
  await expect(page.locator(".work-info h2")).toHaveText("The Arcade");
  await page.getByRole("button", { name: "Expand image" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "The Lightwell" }).click();
  await expect(page.locator(".work-info h2")).toHaveText("The Lightwell");
  await page.goto("/en/our-process");
  await page.getByRole("button", { name: /Final handover/ }).click();
  await expect(page.locator(".stages figcaption")).toHaveText("Stage 08 / 08");
  await expect(page.locator(".phase p:visible")).toHaveCount(1);
});

test("homepage introduces the guide without repeating its stages", async ({
  page,
}) => {
  for (const locale of ["en", "ur"]) {
    await page.goto("/" + locale);
    await expect(page.locator(".process-preview h2")).toBeVisible();
    await expect(
      page.getByText(
        locale === "en" ? "Initial consultation" : "ابتدائی مشاورت",
        { exact: false },
      ),
    ).toHaveCount(0);
    await page.locator(".process-preview a").click();
    await expect(page).toHaveURL(new RegExp("/" + locale + "/our-process$"));
    await expect(page.locator(".phase")).toHaveCount(8);
    await page.waitForLoadState("load");
    await expect(page.locator(".phase p:visible")).toHaveCount(1);
    await page.locator(".phase button").last().click();
    await expect(page.locator(".phase p").last()).toBeVisible();
  }
});
