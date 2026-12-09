import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/data/catalog";
import { abs } from "@/lib/seo";

export const revalidate = 3600;

/** 核心入口子 Sitemap：/site-map/sitemap.xml（包含首页与 HTML 目录页） */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalogIndex();
  const latestUpdate = [...products]
    .map((p) => p.updatedAt)
    .sort()
    .at(-1);

  return [
    {
      url: abs("/"),
      lastModified: latestUpdate,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: abs("/site-map"),
      lastModified: latestUpdate,
      changeFrequency: "daily",
      priority: 0.5,
    },
  ];
}
