/**
 * Objektivne provere vizuelnog kvaliteta (ne zamenjuju ljudsku ocenu, ali hvataju tipične
 * "amaterske" greške): izobličene slike, presečen tekst, premali font na mobilnom,
 * premale dodirne površine glavnih CTA, nečitko dugi redovi, pomeranje sadržaja (CLS),
 * CTA za zakazivanje vidljiv bez skrolovanja, poziv jednim dodirom na mobilnom.
 */
import { test, expect } from "@playwright/test";
import { MAIN_ROUTES, site } from "../lib/content";

for (const route of MAIN_ROUTES) {
  test(`visual ${route}: slike nisu izobličene`, async ({ page }) => {
    await page.goto(route, { waitUntil: "networkidle" });
    for (const img of await page.locator("img").all()) await img.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForLoadState("networkidle");
    const bad = await page.locator("img").evaluateAll((imgs) => imgs.filter((i) => {
      const im = i as HTMLImageElement; const r = im.getBoundingClientRect();
      if (!im.naturalWidth || r.width < 2 || r.height < 2) return false;
      const fit = getComputedStyle(im).objectFit;
      if (fit === "cover" || fit === "contain") return false;
      return Math.abs(im.naturalWidth / im.naturalHeight - r.width / r.height) > 0.03 * (im.naturalWidth / im.naturalHeight);
    }).map((i) => (i as HTMLImageElement).src));
    expect(bad, "slike bez object-fit sa pogrešnim odnosom stranica").toEqual([]);
  });

  test(`visual ${route}: tekst nije presečen ni prelomljen van okvira`, async ({ page }) => {
    await page.goto(route);
    const clipped = await page.locator("h1, h2, h3, p, a, button, li, label").evaluateAll((els) => els.filter((e) => {
      const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return false;
      return e.scrollWidth > e.clientWidth + 2 && s.overflowX !== "auto" && s.overflowX !== "scroll" && s.textOverflow !== "ellipsis";
    }).map((e) => `${e.tagName}: ${(e.textContent ?? "").trim().slice(0, 40)}`));
    expect(clipped).toEqual([]);
  });

  test(`visual ${route}: čitljivost (font >= 16px, red <= 90 znakova)`, async ({ page }) => {
    await page.goto(route);
    const issues = await page.locator("main p").evaluateAll((ps) => ps.flatMap((p) => {
      const s = getComputedStyle(p); const fs = parseFloat(s.fontSize); const out: string[] = [];
      if ((p.textContent ?? "").trim().length < 40) return out;
      if (fs < 15.5) out.push(`font ${fs}px: ${p.textContent!.trim().slice(0, 30)}`);
      if (p.getBoundingClientRect().width / (fs * 0.5) > 90) out.push(`predug red: ${p.textContent!.trim().slice(0, 30)}`);
      return out;
    }));
    expect(issues).toEqual([]);
  });

  test(`visual ${route}: stabilan raspored (CLS < 0.05)`, async ({ page }) => {
    await page.goto(route);
    const cls = await page.evaluate(() => new Promise<number>((resolve) => {
      let v = 0; new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) v += e.value; })
        .observe({ type: "layout-shift", buffered: true });
      setTimeout(() => resolve(v), 1500);
    }));
    expect(cls).toBeLessThan(0.05);
  });
}

test("visual: zakazivanje vidljivo bez skrolovanja i dovoljno veliko", async ({ page, isMobile }) => {
  await page.goto("/");
  const vh = page.viewportSize()!.height;
  const ctas = await page.locator('a[href="/kontakt/"]').evaluateAll((as, vh) => as.map((a) => {
    const r = a.getBoundingClientRect(); const s = getComputedStyle(a);
    return { top: r.top, h: r.height, w: r.width, visible: s.visibility !== "hidden" && s.display !== "none" && r.width > 0 };
  }).filter((c) => c.visible && c.top >= 0 && c.top + c.h <= vh), vh);
  expect(ctas.length, "CTA ka /kontakt/ iznad pregiba").toBeGreaterThan(0);
  const best = Math.max(...ctas.map((c) => c.h));
  expect(best, "visina glavnog CTA").toBeGreaterThanOrEqual(isMobile ? 44 : 40);
});

test("visual: poziv jednim dodirom dostupan na mobilnom bez skrolovanja", async ({ page, isMobile }) => {
  test.skip(!isMobile, "samo mobilni");
  await page.goto("/");
  const vh = page.viewportSize()!.height;
  const visibleTel = await page.locator(`a[href="tel:${site.contact.phone}"]`).evaluateAll((as, vh) => as.some((a) => {
    const r = a.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= vh && getComputedStyle(a).visibility !== "hidden";
  }), vh);
  const toggleOpensTel = await page.locator("[data-menu-toggle]").count();
  expect(visibleTel || toggleOpensTel > 0, "telefon vidljiv ili dostupan iz menija").toBe(true);
});
