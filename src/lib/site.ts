import { settings } from "../data/seo-config-db";

/**
 * 【SEO owner ★★】站点全局常量与策略门槛
 */
export const SITE_URL = (
  process.env.SITE_URL ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  "http://localhost:3000"
).replace(/\/$/, "");

/**
 * 独立 SEO 服务与交易主站的边界：
 * SEO 服务只管承接爬虫与自然流量；商品加购、实时算价、下单跳转到独立的交易主站域名。
 * 全站配置及索引门槛
 */
export const MAIN_SITE_URL = (
  process.env.MAIN_SITE_URL ?? "https://shop.alilab.example.com"
).replace(/\/$/, "");

export const SITE_NAME = "AliLab SEO Service";

export const MIN_PRODUCTS_TO_INDEX = settings.render.minProducts;
export const MIN_STORE_PRODUCTS_TO_INDEX = 2;

const shardSize = Number(process.env.SITEMAP_SHARD_SIZE ?? 5);
if (!Number.isInteger(shardSize) || shardSize < 1 || shardSize > 50_000) {
  throw new Error("SITEMAP_SHARD_SIZE must be an integer between 1 and 50000");
}
export const SITEMAP_SHARD_SIZE = shardSize;

export const REVALIDATE_SECRET = process.env.SEO_REVALIDATE_TOKEN;

export function productSlugId(product: { id: string; slug: string }) {
  return `${product.id}-${product.slug}`;
}

export function productPath(product: { id: string; slug: string }) {
  return `/p/${productSlugId(product)}`;
}

export function mainSiteProductUrl(productId: string) {
  return `${MAIN_SITE_URL}/item/${productId}.html`;
}
