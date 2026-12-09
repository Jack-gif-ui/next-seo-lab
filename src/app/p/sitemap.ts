import type { MetadataRoute } from "next";
import { getCatalogIndex } from "@/data/catalog";
import { abs } from "@/lib/seo";
import { productPath, SITEMAP_SHARD_SIZE } from "@/lib/site";

export const revalidate = 3600;

/**
 * 【SEO owner ★★★★★】商品分片子 Sitemap（含 Image Sitemap 扩展）
 * 生成路径：/p/sitemap/0.xml、/p/sitemap/1.xml ...
 * 同时利用 Next.js MetadataRoute.Sitemap 的 `images` 字段顺便输出商品主图 URL。
 */
export async function generateSitemaps() {
  const { products } = await getCatalogIndex();
  const totalShards = Math.max(1, Math.ceil(products.length / SITEMAP_SHARD_SIZE));
  return Array.from({ length: totalShards }, (_, id) => ({ id }));
}

export default async function sitemap({
  id,
}: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const shardId = Number(await id);
  const { products } = await getCatalogIndex();
  const slice = products.slice(
    shardId * SITEMAP_SHARD_SIZE,
    (shardId + 1) * SITEMAP_SHARD_SIZE,
  );

  return slice.map((p) => ({
    url: abs(productPath(p)),
    lastModified: p.updatedAt,
    changeFrequency: "weekly",
    priority: 0.6,
    images: [abs(`/img/${p.rootCategory}.svg`)],
  }));
}
