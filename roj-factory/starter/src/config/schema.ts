/**
 * ROJ site content contract.
 *
 * Every site built by the factory reads ALL business-specific data from
 * `content/*.json` through this schema. Components must never hardcode a
 * business name, phone number, price, colour or image path.
 * Changing the files in `content/` (and `public/images/`) must be enough to
 * produce a site for another client.
 */
import { z } from "astro/zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Expected #RRGGBB");
const day = z.enum(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
const time = z.string().regex(/^\d{2}:\d{2}$/);

export const ImageRef = z.object({
  /** Path under public/, e.g. "/images/hero.jpg" */
  src: z.string().startsWith("/"),
  alt: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const SiteSchema = z.object({
  /** true => every page must show a visible demo notice (data-demo-notice). */
  demo: z.boolean(),
  /** BCP 47 tag used for <html lang>, e.g. "sr-Latn". */
  lang: z.string().min(2),
  business: z.object({
    name: z.string().min(1),
    /** schema.org type: Dentist, HairSalon, NailSalon, LodgingBusiness, LocalBusiness ... */
    schemaType: z.string().min(1),
    tagline: z.string(),
    logo: z.object({
      /** Optional image logo; when null the name is rendered as a text logo. */
      src: z.string().startsWith("/").nullable(),
      alt: z.string(),
    }),
  }),
  contact: z.object({
    /** E.164, used in tel: links */
    phone: z.string().regex(/^\+\d{6,15}$/),
    phoneDisplay: z.string(),
    email: z.string().email(),
    address: z.object({
      street: z.string(),
      city: z.string(),
      postalCode: z.string(),
      country: z.string().length(2),
    }),
    /** Optional map link opened in a new tab (no embedded third-party map by default). */
    mapUrl: z.string().url().nullable(),
  }),
  hours: z.array(
    z.object({ days: z.array(day).min(1), opens: time, closes: time }),
  ),
  hoursNote: z.string().optional(),
  theme: z.object({
    colors: z.object({
      primary: hex,
      primaryContrast: hex,
      accent: hex,
      background: hex,
      surface: hex,
      text: hex,
      muted: hex,
    }),
    fonts: z.object({
      /** Must be one of the self-hosted families installed in package.json. */
      heading: z.enum(["Fraunces Variable", "Manrope Variable", "Inter Variable"]),
      body: z.enum(["Fraunces Variable", "Manrope Variable", "Inter Variable"]),
    }),
    /** Corner radius scale */
    radius: z.enum(["none", "sm", "md", "lg", "xl"]),
  }),
  seo: z.object({
    siteUrl: z.string().url(),
    titleTemplate: z.string().includes("%s"),
    defaultDescription: z.string().min(50).max(160),
    ogImage: z.string().startsWith("/"),
  }),
  booking: z.object({
    /**
     * demo     – form validates and shows a "demo, nothing was sent" message, no network call
     * mailto   – opens the visitor's e-mail client
     * external – CTA links to `url` (third-party booking system)
     * endpoint – POST to `url` (self-hosted form handler)
     */
    mode: z.enum(["demo", "mailto", "external", "endpoint"]),
    url: z.string().url().nullable(),
  }),
  /** Main navigation, in order. */
  nav: z.array(z.object({ label: z.string(), href: z.string().startsWith("/") })),
  legal: z.object({ privacyPath: z.string().startsWith("/") }),
});

export const ServicesSchema = z.array(
  z.object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string(),
    summary: z.string().max(180),
    /** Plain paragraphs. No medical claims, no guarantees. */
    body: z.array(z.string()).min(1),
    icon: z.string(),
    image: ImageRef.nullable(),
  }),
);

export const PricingSchema = z.object({
  currency: z.string().length(3),
  note: z.string(),
  categories: z.array(
    z.object({
      name: z.string(),
      items: z.array(
        z.object({
          name: z.string(),
          /** Price in whole currency units; `from: true` renders "od". */
          price: z.number().nonnegative(),
          from: z.boolean().default(false),
          note: z.string().optional(),
        }),
      ),
    }),
  ),
});

const Seo = z.object({ title: z.string().max(60), description: z.string().min(50).max(160) });

export const PagesSchema = z.object({
  home: z.object({
    seo: Seo,
    hero: z.object({
      eyebrow: z.string(),
      title: z.string(),
      lead: z.string(),
      primaryCta: z.string(),
      secondaryCta: z.string(),
      image: ImageRef,
    }),
    highlights: z.array(z.object({ title: z.string(), text: z.string(), icon: z.string() })),
    process: z.object({
      title: z.string(),
      steps: z.array(z.object({ title: z.string(), text: z.string() })),
    }),
    ctaBand: z.object({ title: z.string(), text: z.string(), cta: z.string() }),
  }),
  services: z.object({ seo: Seo, title: z.string(), lead: z.string() }),
  about: z.object({
    seo: Seo,
    title: z.string(),
    lead: z.string(),
    sections: z.array(z.object({ title: z.string(), paragraphs: z.array(z.string()) })),
    values: z.array(z.object({ title: z.string(), text: z.string(), icon: z.string() })),
    gallery: z.array(ImageRef),
    teamNote: z.string(),
  }),
  pricing: z.object({ seo: Seo, title: z.string(), lead: z.string() }),
  contact: z.object({
    seo: Seo,
    title: z.string(),
    lead: z.string(),
    form: z.object({
      title: z.string(),
      consentLabel: z.string(),
      submitLabel: z.string(),
      demoSuccess: z.string(),
    }),
  }),
  privacy: z.object({ seo: Seo, title: z.string(), paragraphs: z.array(z.string()) }),
  faq: z.array(z.object({ q: z.string(), a: z.string() })),
  demoNotice: z.string(),
});

export type Site = z.infer<typeof SiteSchema>;
export type Services = z.infer<typeof ServicesSchema>;
export type Pricing = z.infer<typeof PricingSchema>;
export type Pages = z.infer<typeof PagesSchema>;
