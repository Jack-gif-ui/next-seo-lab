import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/data/catalog";
import { abs } from "@/lib/seo";

export const revalidate = 3600;

/** 类目树子 Sitemap：/c/sitemap.xml（L1 + L2 类目） */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories } = await getCatalogIndex();
  return categories.map((c) => ({
    url: abs(`/c/${c.slug}`),
    lastModified: c.updatedAt,
    changeFrequency: "daily",
    priority: c.parentSlug ? 0.8 : 0.9,
  }));
}
