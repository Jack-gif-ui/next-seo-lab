import { keywordPath } from "@/lib/keyword-url";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  getCatalogIndex,
  isPromotableKeyword,
  isIndexableStore,
} from "@/data/catalog";
import { seoCopyConfig, seoLinkingConfig } from "@/data/seo-config-db";
import { ProductGrid } from "@/components/ProductGrid";
import { buildMetadata } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { formatKeywordAnchor, renderTemplate } from "@/seo/engine";

/**
 * 【SEO owner ★★★】SEO 专用首页（纯权重调度枢纽）
 * - 文案从模拟配置库 seoCopyConfig.templates.home 读取
 * - 内链配额受 seoLinkingConfig.quotas 严格控制
 * - 只给在线且达标的词与店铺导流；薄词/人工 noindex/404/410 页面绝不出现在首页链接中
 */
export const revalidate = 3600;

export const metadata: Metadata = buildMetadata({
  title: renderTemplate(seoCopyConfig.templates.home.title, { siteName: SITE_NAME }),
  description: seoCopyConfig.templates.home.description,
  path: "/",
  seoMeta: { pageType: "home", lifecycle: "online" },
});

export default async function Home() {
  const {
    rootCategories,
    subCategories,
    keywords,
    stores,
    products,
    blogPosts,
    wikiTerms,
  } = await getCatalogIndex();

  const hotKeywords = keywords
    .filter(isPromotableKeyword)
    .sort((a, b) => b.monthlySearches - a.monthlySearches)
    .slice(0, seoLinkingConfig.quotas.homeMaxKeywords);

  const featuredStores = stores.filter(isIndexableStore);
  const topDeals = [...products]
    .filter((p) => p.inStock)
    .sort((a, b) => b.ordersCount - a.ordersCount)
    .slice(0, seoLinkingConfig.quotas.homeMaxProducts);

  const letters = [...new Set(
    keywords
      .filter(isPromotableKeyword)
      .map((kw) => kw.label.charAt(0).toUpperCase()),
  )].sort();

  const h1 = renderTemplate(seoCopyConfig.templates.home.h1, { siteName: SITE_NAME });

  return (
    <>
      <section className="hero">
        <h1>{h1}</h1>
        <p className="muted">{seoCopyConfig.templates.home.leadIntro}</p>
      </section>

      <section>
        <h2>Category Hubs (L1 &amp; L2)</h2>
        <ul className="cat-grid">
          {rootCategories.map((root) => {
            const children = subCategories.filter(
              (sub) => sub.parentSlug === root.slug,
            );
            return (
              <li key={root.slug} className="card">
                <Link href={`/c/${root.slug}`}>
                  <Image
                    src={`/img/${root.imageSlug}.svg`}
                    alt={root.name}
                    width={400}
                    height={300}
                    priority
                  />
                </Link>
                <div className="card-body">
                  <Link href={`/c/${root.slug}`} className="card-title">
                    {root.name}
                  </Link>
                  <p className="meta">{root.description}</p>
                  {children.length > 0 && (
                    <ul className="subcat-links">
                      {children.map((sub) => (
                        <li key={sub.slug}>
                          <Link href={`/c/${sub.slug}`}>{sub.name}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <div className="panel-head">
          <h2>High-Demand Keyword Pages</h2>
          <Link href="/directory">Browse A-Z Directory →</Link>
        </div>
        <ul className="chips">
          {hotKeywords.map((kw) => (
            <li key={kw.slug}>
              <Link href={keywordPath(kw.slug)}>
                {formatKeywordAnchor({
                  label: kw.label,
                  productCount: kw.productCount,
                  minPrice: kw.minPrice,
                  anchorStyle: "with_count",
                })}
              </Link>
            </li>
          ))}
        </ul>
        <div className="az-strip">
          <span className="meta">A-Z Keyword Index:</span>
          {letters.map((letter) => (
            <Link key={letter} href={`/directory/${letter.toLowerCase()}`}>
              {letter}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2>Canonical SEO Product Pages</h2>
        <ProductGrid items={topDeals} />
      </section>

      <section className="two-col">
        <div className="panel">
          <div className="panel-head">
            <h2>Buying Guides</h2>
            <Link href="/blog">All guides →</Link>
          </div>
          <ul className="plain-list">
            {blogPosts.map((post) => (
              <li key={post.slug}>
                <Link href={`/blog/${post.slug}`} className="list-link">
                  {post.title}
                </Link>
                <div className="meta">
                  {post.readingMinutes} min read · Updated {post.updatedAt.slice(0, 10)}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Tech Wiki &amp; Glossary</h2>
            <Link href="/wiki">All terms →</Link>
          </div>
          <ul className="plain-list">
            {wikiTerms.map((term) => (
              <li key={term.slug}>
                <Link href={`/wiki/${term.slug}`} className="list-link">
                  {term.term}
                </Link>
                <div className="meta">{term.shortDefinition}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2>Verified Seller Hubs</h2>
        <ul className="chips">
          {featuredStores.map((store) => (
            <li key={store.slug}>
              <Link href={`/store/${store.slug}`}>
                {store.name} ({store.productCount} items)
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
