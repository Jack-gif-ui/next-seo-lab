import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/data/catalog";
import { abs } from "@/lib/seo";

export const revalidate = 86400;

/** Wiki 百科子 Sitemap：/wiki/sitemap.xml */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { wikiTerms } = await getCatalogIndex();
  const latest = [...wikiTerms].map((w) => w.updatedAt).sort().at(-1);
  return [
    {
      url: abs("/wiki"),
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...wikiTerms.map((term) => ({
      url: abs(`/wiki/${term.slug}`),
      lastModified: term.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
