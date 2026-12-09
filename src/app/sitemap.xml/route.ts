import {
  getCatalogIndex,
  isIndexableKeyword,
  isIndexableStore,
} from "@/data/catalog";
import { abs } from "@/lib/seo";
import { SITEMAP_SHARD_SIZE } from "@/lib/site";

/**
 * 【SEO owner ★★★★★】全站 XML Sitemap Index (/sitemap.xml)
 * 自动与 seoLifecycleRules 及质量门槛联动：下线 / 308 / 404 / 410 / noindex 页面自动从子 Sitemap 剔除。
 */
export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function latestIso(dates: string[]): string {
  if (dates.length === 0) return new Date().toISOString();
  return [...dates].sort().at(-1) ?? new Date().toISOString();
}

export async function GET() {
  const { categories, keywords, stores, products, blogPosts, wikiTerms } =
    await getCatalogIndex();

  const indexableKeywords = keywords.filter(isIndexableKeyword);
  const indexableStores = stores.filter(isIndexableStore);

  const keywordShardCount = Math.max(
    1,
    Math.ceil(indexableKeywords.length / SITEMAP_SHARD_SIZE),
  );
  const productShardCount = Math.max(
    1,
    Math.ceil(products.length / SITEMAP_SHARD_SIZE),
  );

  const entries: { loc: string; lastmod: string }[] = [
    {
      loc: abs("/site-map/sitemap.xml"),
      lastmod: latestIso([
        ...categories.map((c) => c.updatedAt),
        ...products.map((p) => p.updatedAt),
      ]),
    },
    {
      loc: abs("/c/sitemap.xml"),
      lastmod: latestIso(categories.map((c) => c.updatedAt)),
    },
    {
      loc: abs("/directory/sitemap.xml"),
      lastmod: latestIso(indexableKeywords.map((k) => k.updatedAt)),
    },
    ...Array.from({ length: keywordShardCount }, (_, i) => {
      const slice = indexableKeywords.slice(
        i * SITEMAP_SHARD_SIZE,
        (i + 1) * SITEMAP_SHARD_SIZE,
      );
      return {
        loc: abs(`/w/sitemap/${i}.xml`),
        lastmod: latestIso(slice.map((k) => k.updatedAt)),
      };
    }),
    ...Array.from({ length: productShardCount }, (_, i) => {
      const slice = products.slice(
        i * SITEMAP_SHARD_SIZE,
        (i + 1) * SITEMAP_SHARD_SIZE,
      );
      return {
        loc: abs(`/p/sitemap/${i}.xml`),
        lastmod: latestIso(slice.map((p) => p.updatedAt)),
      };
    }),
    {
      loc: abs("/store/sitemap.xml"),
      lastmod: latestIso(indexableStores.map((s) => s.updatedAt)),
    },
    {
      loc: abs("/blog/sitemap.xml"),
      lastmod: latestIso(blogPosts.map((b) => b.updatedAt)),
    },
    {
      loc: abs("/wiki/sitemap.xml"),
      lastmod: latestIso(wikiTerms.map((w) => w.updatedAt)),
    },
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <sitemap>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
  </sitemap>`,
  )
  .join("\n")}
</sitemapindex>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control":
        "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
