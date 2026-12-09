import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/data/catalog";
import { abs } from "@/lib/seo";

export const revalidate = 86400;

/** Blog 导购子 Sitemap：/blog/sitemap.xml */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { blogPosts } = await getCatalogIndex();
  const latest = [...blogPosts].map((b) => b.updatedAt).sort().at(-1);
  return [
    {
      url: abs("/blog"),
      lastModified: latest,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...blogPosts.map((post) => ({
      url: abs(`/blog/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
