import { keywordPath } from "@/lib/keyword-url";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getCatalogIndex,
  isPromotableKeyword,
  isIndexableStore,
} from "@/data/catalog";
import { buildMetadata } from "@/lib/seo";
import { productPath } from "@/lib/site";
import { Breadcrumbs } from "@/components/Breadcrumbs";

/**
 * 【SEO owner ★★★】HTML Sitemap (/site-map) —— 大型电商页脚常见的全站内链目录,HTML 网站地图
 * 与 XML Sitemap Index 分工：
 *  - XML Sitemap (/sitemap.xml) 给搜索引擎提交增量与分片监控；
 *  - HTML Sitemap (/site-map) 把深层 L2 类目、关键词页、店铺、百科与导购平铺在距离首页 1–2 跳内，降低抓取深度。
 */
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  title: "HTML Sitemap – All Categories, Collections & Guides",
  description:
    "Browse the complete indexable directory of categories, search collections, verified stores, buying guides and tech wiki articles.",
  path: "/site-map",
});

export default async function HtmlSitemapPage() {
  const {
    rootCategories,
    subCategories,
    keywords,
    stores,
    products,
    blogPosts,
    wikiTerms,
  } = await getCatalogIndex();

  const indexableKeywords = keywords.filter(isPromotableKeyword);
  const indexableStores = stores.filter(isIndexableStore);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "HTML Sitemap", path: "/site-map" },
        ]}
      />
      <h1>HTML Site Directory</h1>
      <p className="muted">
        All indexable pages linked in one crawlable hub. Looking for search engine feeds? See{" "}
        <a href="/sitemap.xml">/sitemap.xml (XML Sitemap Index)</a>.
      </p>

      <div className="two-col">
        <section className="panel">
          <h2>Categories (L1 &amp; L2)</h2>
          <ul className="plain-list">
            {rootCategories.map((root) => (
              <li key={root.slug}>
                <Link href={`/c/${root.slug}`} className="list-link">
                  {root.name}
                </Link>
                <ul className="subcat-links">
                  {subCategories
                    .filter((sub) => sub.parentSlug === root.slug)
                    .map((sub) => (
                      <li key={sub.slug}>
                        <Link href={`/c/${sub.slug}`}>{sub.name}</Link>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Indexable Keyword Collections ({indexableKeywords.length})</h2>
          <ul className="chips">
            {indexableKeywords.map((kw) => (
              <li key={kw.slug}>
                <Link href={keywordPath(kw.slug)}>{kw.label}</Link>
              </li>
            ))}
          </ul>

          <h2>Verified Stores ({indexableStores.length})</h2>
          <ul className="chips">
            {indexableStores.map((store) => (
              <li key={store.slug}>
                <Link href={`/store/${store.slug}`}>{store.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>Buying Guides ({blogPosts.length})</h2>
          <ul className="plain-list">
            {blogPosts.map((post) => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`} className="list-link">
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Tech Wiki Terms ({wikiTerms.length})</h2>
          <ul className="plain-list">
            {wikiTerms.map((term) => (
              <li key={term.slug}>
                <Link href={`/wiki/${term.slug}`} className="list-link">
                  {term.term}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <h2>All Products ({products.length})</h2>
        <ul className="chips">
          {products.map((p) => (
            <li key={p.id}>
              <Link href={productPath(p)}>{p.title}</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
