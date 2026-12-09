import type { MetadataRoute } from "next";
import { getCatalogIndex, isPromotableKeyword } from "@/data/catalog";
import { abs } from "@/lib/seo";

export const revalidate = 3600;

/** A-Z 词库目录子 Sitemap：/directory/sitemap.xml */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { keywords } = await getCatalogIndex();
  const indexable = keywords.filter(isPromotableKeyword);
  const latest = [...indexable].map((k) => k.updatedAt).sort().at(-1);
  const letters = [
    ...new Set(indexable.map((k) => k.label.charAt(0).toLowerCase())),
  ].sort();

  return [
    {
      url: abs("/directory"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.6,
    },
    ...letters.map((letter) => ({
      url: abs(`/directory/${letter}`),
      lastModified: latest,
      changeFrequency: "daily" as const,
      priority: 0.5,
    })),
  ];
}
