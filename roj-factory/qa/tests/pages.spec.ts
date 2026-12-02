/**
 * Generic page contract: runs on every route, desktop + mobile.
 * Thresholds and hooks are defined in specs/dental-demo/ACCEPTANCE.md.
 */
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { ROUTES, site } from "../lib/content";

const abs = (path: string) => new URL(path, site.seo.siteUrl).toString();

async function open(page: Page, route: string) {
  const external: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (!["127.0.0.1", "localhost"].includes(u.hostname) && u.protocol.startsWith("http")) external.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const res = await page.goto(route, { waitUntil: "networkidle" });
  return { res, external, errors };
}

for (const route of ROUTES) {
  test.describe(`route ${route}`, () => {
    test("loads without errors or third-party requests", async ({ page }) => {
      const { res, external, errors } = await open(page, route);
      expect(res?.status(), "HTTP status").toBe(200);
      expect(external, "third-party requests (privacy/GDPR)").toEqual([]);
      expect(errors, "console/page errors").toEqual([]);
    });

    test("SEO head", async ({ page }) => {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("lang", site.lang);
      const title = await page.title();
      expect(title).toContain(site.business.name);
      expect(title.length).toBeLessThanOrEqual(70);
      const desc = await page.locator('meta[name="description"]').getAttribute("content");
      expect(desc?.length ?? 0).toBeGreaterThanOrEqual(50);
      expect(desc?.length ?? 0).toBeLessThanOrEqual(160);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", abs(route));
      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
      const og = await page.locator('meta[property="og:image"]').getAttribute("content");
      expect(og ?? "").toMatch(/^https:\/\//);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator('meta[name="viewport"]')).toHaveCount(1);
    });

    test("layout: header, demo notice, phone, nav", async ({ page }) => {
      await page.goto(route);
      await expect(page.locator("header").first()).toContainText(site.business.name);
      if (site.demo) await expect(page.locator("[data-demo-notice]").first()).toBeVisible();
      expect(await page.locator(`a[href="tel:${site.contact.phone}"]`).count()).toBeGreaterThan(0);
      for (const item of site.nav) {
        expect(await page.locator(`header a[href="${item.href}"]`).count(), `nav ${item.href}`).toBeGreaterThan(0);
      }
      await expect(page.locator("footer").first()).toContainText(site.contact.address.street);
      expect(await page.locator(`footer a[href="${site.legal.privacyPath}"]`).count()).toBeGreaterThan(0);
    });

    test("no horizontal overflow", async ({ page }) => {
      await page.goto(route);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw);
    });

    test("images have alt and intrinsic size", async ({ page }) => {
      await page.goto(route);
      const bad = await page.locator("img").evaluateAll((imgs) =>
        imgs.filter((i) => !i.hasAttribute("alt") || !i.getAttribute("width") || !i.getAttribute("height"))
            .map((i) => i.getAttribute("src")));
      expect(bad).toEqual([]);
    });

    test("accessibility (axe, WCAG 2.2 AA): no serious/critical", async ({ page }) => {
      await page.goto(route, { waitUntil: "networkidle" });
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const blocking = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(blocking.map((v) => `${v.id}: ${v.nodes.length} nodes`)).toEqual([]);
    });
  });
}

test("titles are unique across pages", async ({ page }) => {
  const titles = new Set<string>();
  for (const r of ROUTES) { await page.goto(r); titles.add(await page.title()); }
  expect(titles.size).toBe(ROUTES.length);
});

test("404 page", async ({ page }) => {
  const res = await page.goto("/ova-stranica-ne-postoji/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveCount(1);
  expect(await page.locator('a[href="/"]').count()).toBeGreaterThan(0);
});

test("mobile menu toggles and exposes all nav links", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  const toggle = page.locator("[data-menu-toggle]");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  for (const item of site.nav) {
    await expect(page.locator(`header a[href="${item.href}"]`).filter({ visible: true }).first()).toBeVisible();
  }
});

test("theme tokens come from config", async ({ page }) => {
  await page.goto("/");
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim());
  expect(primary.toLowerCase()).toBe(site.theme.colors.primary.toLowerCase());
  const h1Font = await page.locator("h1").evaluate((e) => getComputedStyle(e).fontFamily);
  const bodyFont = await page.locator("body").evaluate((e) => getComputedStyle(e).fontFamily);
  expect(h1Font).toContain(site.theme.fonts.heading);
  expect(bodyFont).toContain(site.theme.fonts.body);
});
