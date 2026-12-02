/** Content contract: everything in content/*.json is actually rendered. */
import { test, expect } from "@playwright/test";
import { digits, pages, pricing, services, site } from "../lib/content";

test.describe("content", () => {
  test("home: hero, highlights, FAQ, CTA to booking", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText(pages.home.hero.title);
    for (const h of pages.home.highlights) await expect(page.getByText(h.title, { exact: true }).first()).toBeVisible();
    for (const f of pages.faq) await expect(page.locator("[data-faq]").getByText(f.q, { exact: true })).toBeAttached();
    expect(await page.locator('a[href="/kontakt/"]').count()).toBeGreaterThan(1);
  });

  test("services: one card and one detail page per service", async ({ page }) => {
    await page.goto("/usluge/");
    await expect(page.locator("[data-service]")).toHaveCount(services.length);
    for (const s of services) {
      const card = page.locator(`[data-service="${s.slug}"]`);
      await expect(card).toContainText(s.name);
      expect(await card.locator(`a[href="/usluge/${s.slug}/"]`).count()).toBeGreaterThan(0);
    }
    const s = services[0];
    await page.goto(`/usluge/${s.slug}/`);
    await expect(page.locator("h1")).toContainText(s.name);
    for (const p of s.body) await expect(page.getByText(p, { exact: true })).toBeVisible();
  });

  test("pricing: every item with its price, plus disclaimer", async ({ page }) => {
    await page.goto("/cenovnik/");
    const items = pricing.categories.flatMap((c: any) => c.items);
    await expect(page.locator("[data-price-item]")).toHaveCount(items.length);
    for (const it of items) {
      const row = page.locator("[data-price-item]").filter({ hasText: it.name }).first();
      await expect(row).toBeVisible();
      expect(digits(await row.innerText())).toContain(String(it.price));
    }
    await expect(page.getByText(pricing.note, { exact: true })).toBeVisible();
  });

  test("about: sections and gallery", async ({ page }) => {
    await page.goto("/o-ordinaciji/");
    for (const s of pages.about.sections) await expect(page.getByRole("heading", { name: s.title })).toBeVisible();
    for (const g of pages.about.gallery) await expect(page.locator(`img[alt="${g.alt}"]`)).toHaveCount(1);
  });

  test("contact: address, hours, e-mail, phone", async ({ page }) => {
    await page.goto("/kontakt/");
    await expect(page.locator("main")).toContainText(site.contact.address.street);
    const hours = page.locator("[data-opening-hours]").first();
    for (const h of site.hours) { await expect(hours).toContainText(h.opens); await expect(hours).toContainText(h.closes); }
    expect(await page.locator(`main a[href="mailto:${site.contact.email}"]`).count()).toBeGreaterThan(0);
    expect(await page.locator(`main a[href="tel:${site.contact.phone}"]`).count()).toBeGreaterThan(0);
  });

  test("structured data: correct business type, no fake reviews", async ({ page }) => {
    await page.goto("/");
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(blocks.length).toBeGreaterThan(0);
    const all = blocks.map((b) => JSON.parse(b));
    const flat = JSON.stringify(all);
    const biz = all.flatMap((b: any) => b["@graph"] ?? [b]).find((n: any) => n["@type"] === site.business.schemaType);
    expect(biz, `JSON-LD node with @type ${site.business.schemaType}`).toBeTruthy();
    expect(biz.name).toBe(site.business.name);
    expect(biz.telephone).toBe(site.contact.phone);
    expect(biz.address?.streetAddress).toBe(site.contact.address.street);
    expect(flat).not.toMatch(/aggregateRating|"Review"/i);
  });
});

test.describe("booking form (demo mode)", () => {
  test("fields, labels, validation and demo result without sending data", async ({ page }) => {
    test.skip(site.booking.mode !== "demo", "only for demo mode");
    const posts: string[] = [];
    page.on("request", (r) => { if (r.method() !== "GET") posts.push(`${r.method()} ${r.url()}`); });
    await page.goto("/kontakt/");
    const form = page.locator("form[data-booking-form]");
    await expect(form).toBeVisible();
    await expect(form.getByLabel(/ime/i).first()).toBeVisible();
    await expect(form.locator('input[type="tel"]')).toHaveCount(1);
    const select = form.locator("select").first();
    for (const s of services) await expect(select.locator("option", { hasText: s.name })).toHaveCount(1);
    const consent = form.locator('input[type="checkbox"][required]');
    await expect(consent).toHaveCount(1);

    await form.locator('[type="submit"]').click();
    expect(await form.evaluate((f: HTMLFormElement) => f.checkValidity())).toBe(false);
    await expect(page.locator("[data-booking-result]")).toBeHidden();

    await form.getByLabel(/ime/i).first().fill("Test Pacijent");
    await form.locator('input[type="tel"]').fill("+381601234567");
    await select.selectOption({ index: 1 });
    const date = form.locator('input[type="date"]');
    if (await date.count()) await date.fill("2030-01-15");
    await consent.check();
    await form.locator('[type="submit"]').click();
    const result = page.locator("[data-booking-result]");
    await expect(result).toBeVisible();
    await expect(result).toContainText(pages.contact.form.demoSuccess);
    expect(posts, "demo form must not send data").toEqual([]);
  });
});
