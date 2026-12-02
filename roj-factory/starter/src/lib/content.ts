/**
 * Single entry point for site content. Validates content/*.json at build time,
 * so a broken or incomplete client config fails the build instead of shipping.
 */
import siteJson from "../../content/site.json";
import servicesJson from "../../content/services.json";
import pricingJson from "../../content/pricing.json";
import pagesJson from "../../content/pages.json";
import { PagesSchema, PricingSchema, ServicesSchema, SiteSchema } from "../config/schema";

export const site = SiteSchema.parse(siteJson);
export const services = ServicesSchema.parse(servicesJson);
export const pricing = PricingSchema.parse(pricingJson);
export const pages = PagesSchema.parse(pagesJson);

/** "Početna" -> "Početna | Dental Studio Demo" */
export const pageTitle = (title: string) => site.seo.titleTemplate.replace("%s", title);
