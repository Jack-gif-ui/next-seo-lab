import type { MetadataRoute } from "next";
import { getCatalogIndex, isIndexableKeyword } from "@/data/catalog";
import { abs } from "@/lib/seo";
import { SITEMAP_SHARD_SIZE } from "@/lib/site";
import { keywordPath } from "@/lib/keyword-url";

export const revalidate = 3600;

/**
 * 【SEO owner ★★★★★】关键词 pSEO 分片子 Sitemap（使用 Next.js 原生 generateSitemaps）
 * 生成路径：/w/sitemap/0.xml、/w/sitemap/1.xml ...
 * 只收录达标关键词（>= MIN_PRODUCTS_TO_INDEX），薄词绝不进 sitemap。
 */
export async function generateSitemaps() {
  const { keywords } = await getCatalogIndex();
  const count = keywords.filter(isIndexableKeyword).length;
  const totalShards = Math.max(1, Math.ceil(count / SITEMAP_SHARD_SIZE));
  return Array.from({ length: totalShards }, (_, id) => ({ id }));
}

export default async function sitemap({
  id,
}: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const shardId = Number(await id);
  const { keywords } = await getCatalogIndex();
  const indexable = keywords
    .filter(isIndexableKeyword)
    .sort((a, b) => b.monthlySearches - a.monthlySearches);

  const slice = indexable.slice(
    shardId * SITEMAP_SHARD_SIZE,
    (shardId + 1) * SITEMAP_SHARD_SIZE,
  );

  return slice.map((kw) => ({
    url: abs(keywordPath(kw.slug)),
    lastModified: kw.updatedAt,
    changeFrequency: "daily",
    priority: 0.7,
  }));
}
