import type { MetadataRoute } from "next";
import { getCatalogIndex, isIndexableStore } from "@/data/catalog";
import { abs } from "@/lib/seo";

export const revalidate = 3600;

/** 店铺子 Sitemap：/store/sitemap.xml（仅包含商品数达标的店铺） */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { stores } = await getCatalogIndex();
  return stores.filter(isIndexableStore).map((store) => ({
    url: abs(`/store/${store.slug}`),
    lastModified: store.updatedAt,
    changeFrequency: "weekly",
    priority: 0.6,
  }));
}
